"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Info,
  ListChecks,
  MapPin,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { useSeason } from "./SeasonProvider";
import { TeamBadge } from "./TeamBadge";
import { PlayerLink } from "./PlayerLink";
import { ShareMatchCard } from "./ShareMatchCard";
import { CountdownTimer } from "./CountdownTimer";
import {
  DualPartnershipChart,
  ManhattanChart,
  WagonWheelChart,
  WormChart,
  buildOverSeries,
} from "./CricketCharts";
import { getTeamById } from "@/lib/seasons";
import {
  findPlayerIdInTeam,
  getPlayerById,
  getPlayersForTeam,
  resolvePlayerName,
} from "@/lib/playerRegistry";
import { formatMatchDate, formatMatchTime, padMatchNumber } from "@/lib/format";
import { validateScorecard } from "@/lib/tournamentEngine";
import { buildBallChip, replayInnings } from "@/lib/liveScoringEngine";
import type {
  BallEventRecord,
  FallOfWicket,
  PartnershipRecord,
} from "@/types/cricket";
import type { Innings, Match, Team, TournamentData } from "@/types/tournament";

type CenterTab = "scorecard" | "overs" | "analytics" | "partnerships" | "timeline" | "highlights";
type TimelineFilter = "all" | "boundaries" | "wickets" | "key";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBengaliNumber(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function buildBengaliResult(match: Match, data: TournamentData): string | null {
  if (match.tie) return "ম্যাচ টাই হয়েছে";
  if (match.noResult) return "ম্যাচ ফলাফলহীন";
  if (!match.resultSummary) return null;

  const winner = getTeamById(data, match.winnerId);
  const runsMatch = match.resultSummary.match(/won by\s+(\d+)\s+runs?/i);
  if (runsMatch && winner) {
    return `${winner.name} ${toBengaliNumber(runsMatch[1])} রানে জয়ী`;
  }
  const wktsMatch = match.resultSummary.match(/won by\s+(\d+)\s+wickets?/i);
  if (wktsMatch && winner) {
    return `${winner.name} ${toBengaliNumber(wktsMatch[1])} উইকেটে জয়ী`;
  }
  return null;
}

function getInitials(name: string): string {
  const parts = name
    .replace(/\([^)]*\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "PL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function parseOversToBalls(overs?: string): number {
  if (!overs || !/^\d+(\.\d+)?$/.test(overs.trim())) return 0;
  const [ov, b] = overs.trim().split(".");
  return Number(ov) * 6 + (b ? Number(b) : 0);
}

function computeEconomy(runs?: number, overs?: string, existing?: number): number | null {
  if (existing !== undefined && Number.isFinite(existing)) return existing;
  if (runs === undefined) return null;
  const balls = parseOversToBalls(overs);
  if (balls <= 0) return null;
  return runs / (balls / 6);
}

interface TimelineEntry {
  id: string;
  category: "boundary" | "wicket" | "key" | "ball";
  tag: string;
  title: string;
  detail?: string;
  playerId?: string;
  teamId?: string;
  playerName?: string;
  accent: "gold" | "green" | "red" | "blue" | "slate";
}

function chipColorClass(ev: BallEventRecord): string {
  if (ev.type === "wicket") return "border-[#C81D25] bg-[#C81D25]/35 text-[#FCA5A5]";
  if (ev.batRuns === 6) return "border-[#A855F7] bg-[#A855F7]/30 text-[#E9D5FF]";
  if (ev.batRuns === 4) return "border-[#D4A017] bg-[#D4A017]/30 text-[#F2C14E]";
  if (ev.type === "wide" || ev.type === "noball")
    return "border-[#38BDF8]/60 bg-[#38BDF8]/20 text-[#7DD3FC]";
  if (ev.totalRuns === 0) return "border-[#FAF7F0]/15 bg-[#081426] text-[#FAF7F0]/55";
  return "border-[#1E6B3A]/60 bg-[#1E6B3A]/25 text-[#86EFAC]";
}

interface OverSummaryRow {
  overNumber: number;
  bowlerId?: string;
  bowlerName: string;
  runs: number;
  wickets: number;
  events: BallEventRecord[];
}

function buildOverSummaries(
  events: BallEventRecord[],
  players: NonNullable<TournamentData["players"]>
): OverSummaryRow[] {
  const map = new Map<number, OverSummaryRow>();
  let legalCounter = 0;

  for (const ev of events) {
    const overNum = ev.overNumber ?? Math.floor(legalCounter / 6) + 1;
    if (!map.has(overNum)) {
      map.set(overNum, {
        overNumber: overNum,
        bowlerId: ev.bowlerId,
        bowlerName: resolvePlayerName(players, ev.bowlerId, "Bowler"),
        runs: 0,
        wickets: 0,
        events: [],
      });
    }
    const row = map.get(overNum)!;
    row.runs += ev.totalRuns;
    if (ev.type === "wicket") row.wickets += 1;
    row.events.push(ev);
    if (ev.legal) legalCounter += 1;
  }

  return Array.from(map.values()).sort((a, b) => a.overNumber - b.overNumber);
}

function buildFowFromEvents(
  events: BallEventRecord[],
  players: NonNullable<TournamentData["players"]>
): FallOfWicket[] {
  const fow: FallOfWicket[] = [];
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  for (const ev of events) {
    runs += ev.totalRuns;
    if (ev.legal) legalBalls += 1;
    if (ev.type === "wicket") {
      wickets += 1;
      const outId = ev.outBatterId ?? ev.strikerId;
      fow.push({
        wicketNumber: wickets,
        score: runs,
        overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
        batterId: outId,
        batterName: resolvePlayerName(players, outId, "Batter"),
      });
    }
  }
  return fow;
}

function buildFactualTimeline(
  match: Match,
  data: TournamentData,
  eventsByInnings: (BallEventRecord[] | undefined)[]
): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  const players = data.players ?? [];

  // Check if real ball-by-ball commentary exists
  const hasBallLogs = eventsByInnings.some((ev) => ev && ev.length > 0);
  if (hasBallLogs) {
    eventsByInnings.forEach((evList, idx) => {
      if (!evList || evList.length === 0) return;
      const inn = match.innings?.[idx];
      const t = inn ? getTeamById(data, inn.teamId) : undefined;
      entries.push({
        id: `inn-start-${idx}`,
        category: "key",
        tag: `INN ${idx + 1}`,
        title: `${t?.name ?? "Innings"} — ${inn ? `${inn.runs}/${inn.wickets} (${inn.overs} ov)` : "In progress"}`,
        accent: "blue",
      });
      evList.forEach((ev) => {
        const isBoundary = ev.batRuns === 4 || ev.batRuns === 6;
        const isWicket = ev.type === "wicket";
        const chip = ev.ballChip ?? buildBallChip(ev);
        entries.push({
          id: ev.id,
          category: isWicket ? "wicket" : isBoundary ? "boundary" : "ball",
          tag: ev.overLabel ? `${ev.overLabel} • ${chip}` : chip,
          title: ev.commentary ?? `${chip} (${ev.totalRuns} run${ev.totalRuns === 1 ? "" : "s"})`,
          detail: ev.shotZone ? `Shot zone: ${ev.shotZone}` : undefined,
          playerId: isWicket ? ev.outBatterId ?? ev.strikerId : ev.strikerId,
          teamId: inn?.teamId,
          accent: isWicket
            ? "red"
            : ev.batRuns === 6
            ? "blue"
            : isBoundary
            ? "gold"
            : "slate",
        });
      });
    });
    return entries;
  }

  // Strictly factual key-moment timeline for historical Matches 1–9 (zero fabricated balls)
  if (match.innings && match.innings.length > 0) {
    match.innings.forEach((inn, idx) => {
      const batTeam = getTeamById(data, inn.teamId);
      const bowlTeam =
        match.team1Id === inn.teamId
          ? getTeamById(data, match.team2Id)
          : getTeamById(data, match.team1Id);

      entries.push({
        id: `hist-inn-${idx}`,
        category: "key",
        tag: `INNINGS ${idx + 1}`,
        title: `${batTeam?.name ?? inn.teamId} posted ${inn.runs}/${inn.wickets} in ${inn.overs} overs`,
        detail: [
          inn.allOut ? `All out (full ${data.season.oversPerInnings}.0 ov NRR rule applied)` : null,
          inn.extras !== undefined ? `Extras: ${inn.extras}` : null,
        ]
          .filter(Boolean)
          .join(" • ") || undefined,
        accent: "blue",
      });

      // Notable batting efforts (boundaries, 20+, or top scorer)
      const sortedBat = [...inn.batting].sort((a, b) => b.runs - a.runs);
      const topBat = sortedBat[0];
      if (topBat && topBat.runs >= 10) {
        const isBoundaryHighlight = (topBat.fours ?? 0) >= 2 || (topBat.sixes ?? 0) >= 1;
        entries.push({
          id: `hist-bat-${idx}-${topBat.name}`,
          category: isBoundaryHighlight ? "boundary" : "key",
          tag: topBat.runs >= 50 ? "HALF CENTURY" : isBoundaryHighlight ? "BOUNDARY BLITZ" : "TOP KNOCK",
          title: `${resolvePlayerName(players, topBat.playerId, topBat.name)} scored ${topBat.runs}${topBat.notOut ? "*" : ""}`,
          detail: [
            topBat.fours ? `${topBat.fours}×4` : null,
            topBat.sixes ? `${topBat.sixes}×6` : null,
            topBat.ones ? `${topBat.ones}×1` : null,
            topBat.notes ?? null,
          ]
            .filter(Boolean)
            .join(", ") || undefined,
          playerId: topBat.playerId,
          teamId: inn.teamId,
          playerName: topBat.name,
          accent: "gold",
        });
      }

      // Notable bowling spells (2+ wickets)
      inn.bowlingByOpponent
        .filter((bw) => bw.wickets >= 2)
        .sort((a, b) => b.wickets - a.wickets || (a.runs ?? 999) - (b.runs ?? 999))
        .forEach((bw, bwIdx) => {
          const fig = bw.runs !== undefined ? `${bw.wickets}/${bw.runs}` : `${bw.wickets} wkts`;
          entries.push({
            id: `hist-bowl-${idx}-${bwIdx}-${bw.name}`,
            category: "wicket",
            tag: "WICKETS",
            title: `${resolvePlayerName(players, bw.playerId, bw.name)} took ${fig}${bw.overs ? ` in ${bw.overs} ov` : ""}`,
            detail: `${bowlTeam?.name ?? "Bowling side"}${bw.maidens ? ` • ${bw.maidens} maiden${bw.maidens > 1 ? "s" : ""}` : ""}`,
            playerId: bw.playerId,
            teamId: bowlTeam?.id,
            playerName: bw.name,
            accent: "red",
          });
        });
    });
  }

  if (match.resultSummary) {
    entries.push({
      id: "hist-result",
      category: "key",
      tag: "FINAL RESULT",
      title: match.resultSummary,
      detail: buildBengaliResult(match, data) ?? undefined,
      accent: "green",
    });
  }

  if (match.motm) {
    entries.push({
      id: "hist-motm",
      category: "key",
      tag: "Man of the Match",
      title: resolvePlayerName(players, match.motm.playerId, match.motm.player),
      detail: match.motm.performance,
      playerId: match.motm.playerId,
      teamId: match.motm.teamId,
      playerName: match.motm.player,
      accent: "gold",
    });
  }

  if (match.notes) {
    entries.push({
      id: "hist-notes",
      category: "key",
      tag: "SCORER NOTE",
      title: match.notes,
      accent: "slate",
    });
  }

  return entries;
}

export function MatchCenterView({ matchNumber }: { matchNumber: number }) {
  const { data } = useSeason();
  const [activeTab, setActiveTab] = useState<CenterTab>("scorecard");
  const [inningsIdx, setInningsIdx] = useState(0);
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>("all");

  const match = useMemo(
    () => data.matches.find((m) => m.matchNumber === matchNumber),
    [data.matches, matchNumber]
  );

  const players = useMemo(() => data.players ?? [], [data.players]);

  // If this match is actively running in Live Scorer, replay live state for fresh FOW/overs/partnerships
  const liveState = match ? data.liveMatches?.[match.id] : undefined;
  const replayedLive = useMemo(() => {
    if (!liveState) return null;
    const i1 = replayInnings(liveState.inn1, players, data.season.oversPerInnings);
    const i2 = liveState.inn2
      ? replayInnings(
          liveState.inn2,
          players,
          data.season.oversPerInnings,
          liveState.target ?? i1.runs + 1
        )
      : null;
    return { i1, i2 };
  }, [liveState, players, data.season.oversPerInnings]);

  const sortedMatchNumbers = useMemo(
    () => [...data.matches].map((m) => m.matchNumber).sort((a, b) => a - b),
    [data.matches]
  );

  const validation = useMemo(() => {
    if (!match?.innings || match.innings.length === 0) return null;
    return validateScorecard(match.innings, data.season.oversPerInnings);
  }, [match, data.season.oversPerInnings]);

  if (!match) {
    return (
      <div className="glass-card rounded-3xl p-8 text-center">
        <p className="font-display text-xl font-bold uppercase text-[#FAF7F0]">
          Match Not Found
        </p>
        <p className="mt-2 text-xs text-[#FAF7F0]/65">
          Match #{matchNumber} does not exist in {data.season.label}.
        </p>
        <Link
          href="/matches"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#D4A017] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#081426]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Matches
        </Link>
      </div>
    );
  }

  const team1 = getTeamById(data, match.team1Id);
  const team2 = getTeamById(data, match.team2Id);
  const motmTeam = match.motm ? getTeamById(data, match.motm.teamId) : undefined;
  const motmPlayer = match.motm
    ? getPlayerById(players, match.motm.playerId) ??
      getPlayerById(players, findPlayerIdInTeam(players, match.motm.teamId, match.motm.player))
    : undefined;
  const motmName = match.motm
    ? resolvePlayerName(players, match.motm.playerId, match.motm.player)
    : "";

  const isCompleted = match.status === "completed";
  const isLive = match.status === "live" || liveState?.status === "live";
  const bnResult = buildBengaliResult(match, data);

  const inningsList: Innings[] = match.innings ?? [];
  const safeInningsIdx = inningsIdx < inningsList.length ? inningsIdx : 0;
  const activeInnings = inningsList[safeInningsIdx];

  const getTeamScoreDisplay = (team?: Team) => {
    if (!team) return undefined;
    if (replayedLive) {
      if (replayedLive.i1.teamId === team.id) {
        return {
          runs: replayedLive.i1.runs,
          wickets: replayedLive.i1.wickets,
          overs: replayedLive.i1.overs,
          allOut: replayedLive.i1.allOut,
        };
      }
      if (replayedLive.i2 && replayedLive.i2.teamId === team.id) {
        return {
          runs: replayedLive.i2.runs,
          wickets: replayedLive.i2.wickets,
          overs: replayedLive.i2.overs,
          allOut: replayedLive.i2.allOut,
        };
      }
    }
    return inningsList.find((i) => i.teamId === team.id);
  };

  const score1 = getTeamScoreDisplay(team1);
  const score2 = getTeamScoreDisplay(team2);

  const activeBattingTeam = activeInnings
    ? getTeamById(data, activeInnings.teamId)
    : undefined;
  const activeBowlingTeam =
    activeInnings && activeBattingTeam
      ? activeBattingTeam.id === team1?.id
        ? team2
        : team1
      : undefined;

  // Derive Did Not Bat list from Central Player Database
  const didNotBatPlayers = (() => {
    if (!activeInnings || !activeBattingTeam) return [];
    const roster = getPlayersForTeam(players, activeBattingTeam.id);
    const battedIds = new Set<string>();
    for (const b of activeInnings.batting) {
      if (b.playerId) battedIds.add(b.playerId);
      const found = findPlayerIdInTeam(players, activeBattingTeam.id, b.name);
      if (found) battedIds.add(found);
    }
    return roster.filter((p) => !battedIds.has(p.playerId));
  })();

  const activeEvents: BallEventRecord[] =
    (safeInningsIdx === 0 ? replayedLive?.i1.events : replayedLive?.i2?.events) ??
    activeInnings?.events ??
    [];

  const activePartnerships: PartnershipRecord[] =
    (safeInningsIdx === 0
      ? replayedLive?.i1.partnerships
      : replayedLive?.i2?.partnerships) ??
    activeInnings?.partnerships ??
    [];

  const activeFow: FallOfWicket[] =
    (safeInningsIdx === 0
      ? replayedLive?.i1.fallOfWickets
      : replayedLive?.i2?.fallOfWickets) ??
    (activeEvents.length > 0 ? buildFowFromEvents(activeEvents, players) : []);

  const overSummaries = buildOverSummaries(activeEvents, players);

  const eventsByInnings: (BallEventRecord[] | undefined)[] = [
    replayedLive?.i1.events ?? inningsList[0]?.events,
    replayedLive?.i2?.events ?? inningsList[1]?.events,
  ];
  const timelineEntries = buildFactualTimeline(match, data, eventsByInnings);
  const hasBallLogs = eventsByInnings.some((ev) => ev && ev.length > 0);
  const filteredTimeline = timelineEntries.filter((item) => {
    if (timelineFilter === "all") return true;
    if (timelineFilter === "boundaries") return item.category === "boundary";
    if (timelineFilter === "wickets") return item.category === "wicket";
    if (timelineFilter === "key") return item.category === "key";
    return true;
  });

  const currentIdx = sortedMatchNumbers.indexOf(match.matchNumber);
  const prevMatchNum = currentIdx > 0 ? sortedMatchNumbers[currentIdx - 1] : null;
  const nextMatchNum =
    currentIdx >= 0 && currentIdx < sortedMatchNumbers.length - 1
      ? sortedMatchNumbers[currentIdx + 1]
      : null;

  const tabs: { id: CenterTab; label: string; icon: typeof ListChecks }[] = [
    { id: "scorecard", label: "Scorecard", icon: ListChecks },
    { id: "overs", label: "Overs & FOW", icon: Activity },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "partnerships", label: "Partnerships", icon: Users },
    { id: "timeline", label: "Timeline", icon: Flame },
    { id: "highlights", label: "Highlights", icon: Sparkles },
  ];

  const maxPartnershipRuns = Math.max(
    1,
    ...activePartnerships.map((p) => p.runs)
  );

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb & Prev/Next Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/matches"
          id="match-center-back"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#FAF7F0]/15 bg-[#081426]/80 px-3 py-2 text-xs font-semibold text-[#FAF7F0]/80 transition-colors hover:border-[#D4A017]/60 hover:text-[#F2C14E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Matches
        </Link>

        <div className="flex items-center gap-1.5">
          {prevMatchNum !== null && (
            <Link
              href={`/matches/${prevMatchNum}`}
              className="inline-flex items-center gap-0.5 rounded-lg border border-[#FAF7F0]/15 bg-[#081426]/75 px-2.5 py-1.5 font-display text-[11px] font-bold uppercase text-[#FAF7F0]/75 hover:border-[#D4A017]/50 hover:text-[#F2C14E]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              M{padMatchNumber(prevMatchNum)}
            </Link>
          )}
          {nextMatchNum !== null && (
            <Link
              href={`/matches/${nextMatchNum}`}
              className="inline-flex items-center gap-0.5 rounded-lg border border-[#FAF7F0]/15 bg-[#081426]/75 px-2.5 py-1.5 font-display text-[11px] font-bold uppercase text-[#FAF7F0]/75 hover:border-[#D4A017]/50 hover:text-[#F2C14E]"
            >
              M{padMatchNumber(nextMatchNum)}
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* SECTION 1: MATCH SUMMARY & RESULT HEADER */}
      <section
        className="glass-card-elevated relative overflow-hidden rounded-3xl"
        aria-label="Match Summary and Result"
      >
        <div className="h-[2px] w-full broadcast-gold-rule" />
        <div className="space-y-5 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em]">
              <span className="font-display text-[#F2C14E]">
                Match {padMatchNumber(match.matchNumber)}
              </span>
              <span className="text-[#FAF7F0]/30">•</span>
              <span className="text-[#FAF7F0]/75">{match.leg}</span>
              {isCompleted ? (
                <span className="rounded bg-[#1E6B3A]/35 px-2 py-0.5 text-[10px] text-[#4ADE80]">
                  Final
                </span>
              ) : isLive ? (
                <span className="inline-flex items-center gap-1 rounded bg-[#C81D25] px-2 py-0.5 text-[10px] text-[#FAF7F0]">
                  <Radio className="h-3 w-3" />
                  LIVE
                </span>
              ) : (
                <span className="rounded bg-[#D4A017]/20 px-2 py-0.5 text-[10px] text-[#F2C14E]">
                  {match.stage === "final" ? "Grand Final" : match.stage === "playoff" ? "Playoff" : "Upcoming"}
                </span>
              )}
            </div>

            {match.highlightTag && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#D4A017]/40 bg-[#D4A017]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F2C14E]">
                <Flame className="h-3 w-3" />
                {match.highlightTag}
              </span>
            )}
          </div>

          {/* Teams & Scores Strip */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
            {/* Team 1 */}
            <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-end sm:text-right">
              <div className="order-2 min-w-0 sm:order-1">
                <p
                  className={`font-display text-base font-bold uppercase leading-tight sm:text-2xl ${
                    match.winnerId === team1?.id ? "text-[#F2C14E]" : "text-[#FAF7F0]"
                  }`}
                >
                  {team1?.name ?? match.team1Label ?? "TBD"}
                </p>
                {score1 ? (
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#FAF7F0] sm:text-3xl">
                    {score1.runs}/{score1.wickets}{" "}
                    <span className="text-xs font-medium text-[#FAF7F0]/60 sm:text-sm">
                      ({score1.overs} ov)
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-[#FAF7F0]/55">
                    {team1 ? `C: ${team1.captain}` : "To Be Decided"}
                  </p>
                )}
                {score1?.allOut && (
                  <p className="text-[10px] font-semibold text-[#D4A017]">
                    All out • {data.season.oversPerInnings}.0 ov NRR rule
                  </p>
                )}
              </div>
              <TeamBadge team={team1} size="xl" className="order-1 sm:order-2" />
            </div>

            <div className="flex flex-col items-center">
              <span className="font-display text-sm font-bold tracking-[0.18em] text-[#D4A017]">
                VS
              </span>
              <span className="mt-1 rounded bg-[#081426]/80 px-2 py-0.5 text-[10px] font-semibold text-[#FAF7F0]/60">
                {data.season.oversPerInnings} OV
              </span>
            </div>

            {/* Team 2 */}
            <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-start sm:text-left">
              <TeamBadge team={team2} size="xl" />
              <div className="min-w-0">
                <p
                  className={`font-display text-base font-bold uppercase leading-tight sm:text-2xl ${
                    match.winnerId === team2?.id ? "text-[#F2C14E]" : "text-[#FAF7F0]"
                  }`}
                >
                  {team2?.name ?? match.team2Label ?? "TBD"}
                </p>
                {score2 ? (
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#FAF7F0] sm:text-3xl">
                    {score2.runs}/{score2.wickets}{" "}
                    <span className="text-xs font-medium text-[#FAF7F0]/60 sm:text-sm">
                      ({score2.overs} ov)
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-[#FAF7F0]/55">
                    {team2 ? `C: ${team2.captain}` : "To Be Decided"}
                  </p>
                )}
                {score2?.allOut && (
                  <p className="text-[10px] font-semibold text-[#D4A017]">
                    All out • {data.season.oversPerInnings}.0 ov NRR rule
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Result Banner (EN + BN) */}
          {match.resultSummary ? (
            <div className="rounded-2xl border border-[#1E6B3A]/55 bg-[#1E6B3A]/20 px-4 py-3 text-center">
              <p className="font-display text-sm font-bold uppercase tracking-[0.06em] text-[#4ADE80] sm:text-base">
                {match.resultSummary}
              </p>
              {bnResult && (
                <p className="mt-0.5 font-bn text-sm font-semibold text-[#FAF7F0]/90">
                  {bnResult}
                </p>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-md text-center">
              <CountdownTimer
                targetIso={match.isoDateTime}
                date={match.date}
                time={match.time}
                status={isLive ? "live" : match.status}
              />
            </div>
          )}

          {/* Match Meta + Share Match Card CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#FAF7F0]/10 pt-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#FAF7F0]/75">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-[#D4A017]" />
                {formatMatchDate(match.date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#D4A017]" />
                {formatMatchTime(match.time)} (BST)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#D4A017]" />
                {match.venue}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isLive && (
                <Link
                  href="/live"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C81D25] px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0]"
                >
                  <Radio className="h-3.5 w-3.5" />
                  Live Feed
                </Link>
              )}
              <ShareMatchCard match={match} data={data} />
            </div>
          </div>
        </div>
      </section>

      {/* Sub-Tabs Navigation */}
      <div
        className="glass-card flex gap-1 overflow-x-auto rounded-2xl p-1.5 no-scrollbar"
        role="tablist"
        aria-label="Match Center sections"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              id={`match-center-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-[0.06em] transition-all sm:flex-1 ${
                active
                  ? "bg-[#D4A017] text-[#081426] shadow-md"
                  : "text-[#FAF7F0]/75 hover:text-[#FAF7F0]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 8: Man of the Match Spotlight (shown prominently on Scorecard & Highlights tabs) */}
      {match.motm && (activeTab === "scorecard" || activeTab === "highlights") && (
        <section
          className="glass-card-elevated relative overflow-hidden rounded-2xl border border-[#D4A017]/50 p-4 sm:p-5"
          aria-label="Man of the Match Spotlight"
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#D4A017]/15 blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {/* Avatar / Photo */}
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#D4A017] bg-[#081426] shadow-lg">
                {motmPlayer?.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={motmPlayer.photoUrl}
                    alt={motmName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-display text-lg font-extrabold text-[#F2C14E]">
                    {getInitials(motmName)}
                  </span>
                )}
                <span className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-tl-lg bg-[#D4A017] text-[#081426]">
                  <Award className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
                  Man of the Match
                </p>
                <p className="font-display text-xl font-extrabold leading-tight sm:text-2xl">
                  <PlayerLink
                    playerId={match.motm.playerId}
                    teamId={match.motm.teamId}
                    fallbackName={match.motm.player}
                    gradient
                  />
                </p>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-[#FAF7F0]/75">
                  <TeamBadge team={motmTeam} size="xs" />
                  <span>{motmTeam?.name ?? match.motm.teamId}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#D4A017]/35 bg-[#081426]/80 px-3.5 py-2 text-left sm:text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/55">
                Performance Highlight
              </p>
              <p className="mt-0.5 font-display text-sm font-bold text-[#F2C14E]">
                {match.motm.performance}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Innings Switcher for Scorecard, Overs & FOW, Partnerships */}
      {inningsList.length > 0 &&
        (activeTab === "scorecard" ||
          activeTab === "overs" ||
          activeTab === "partnerships") && (
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#081426]/90 p-1.5">
            {inningsList.map((inn, idx) => {
              const t = getTeamById(data, inn.teamId);
              const active = idx === safeInningsIdx;
              return (
                <button
                  key={`${inn.teamId}-${idx}`}
                  type="button"
                  id={`match-innings-tab-${idx + 1}`}
                  onClick={() => setInningsIdx(idx)}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 font-display text-xs font-bold uppercase tracking-[0.06em] transition-colors sm:text-sm ${
                    active
                      ? "bg-[#D4A017] text-[#081426]"
                      : "text-[#FAF7F0]/70 hover:text-[#FAF7F0]"
                  }`}
                >
                  <TeamBadge team={t} size="xs" />
                  <span className="truncate">
                    {t?.name.replace("Nourish ", "") ?? inn.teamId}{" "}
                    <span className="tabular-nums">
                      {inn.runs}/{inn.wickets}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

      {/* TAB: SCORECARD (SECTIONS 2 & 3 + COMPACT AUDIT NOTICE) */}
      {activeTab === "scorecard" && (
        <div className="space-y-4">
          {!activeInnings ? (
            <div className="glass-card rounded-2xl p-6 text-center text-xs text-[#FAF7F0]/65">
              Full scorecards will appear here automatically once this match begins or is completed.
            </div>
          ) : (
            <>
              {/* SECTION 2: FULL BATTING SCORECARD */}
              <section className="glass-card overflow-hidden rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <TeamBadge team={activeBattingTeam} size="xs" />
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017] sm:text-sm">
                      {activeBattingTeam?.name ?? "Batting"} — Batting
                    </h3>
                  </div>
                  <span className="font-display text-sm font-bold tabular-nums text-[#FAF7F0]">
                    {activeInnings.runs}/{activeInnings.wickets} ({activeInnings.overs} ov)
                  </span>
                </div>

                {activeInnings.batting.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#FAF7F0]/8 bg-[#081426]/40 font-display text-[10px] uppercase tracking-[0.1em] text-[#FAF7F0]/55">
                          <th className="py-2.5 pl-4 pr-2">Batter</th>
                          <th className="w-12 py-2.5 text-right">R</th>
                          <th className="w-11 py-2.5 text-right">B</th>
                          <th className="w-10 py-2.5 text-right">4s</th>
                          <th className="w-10 py-2.5 text-right">6s</th>
                          <th className="w-14 py-2.5 pr-4 text-right">SR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#FAF7F0]/6">
                        {activeInnings.batting.map((b, i) => {
                          const sr =
                            b.balls && b.balls > 0
                              ? ((b.runs / b.balls) * 100).toFixed(1)
                              : "—";
                          return (
                            <tr
                              key={`${b.name}-${i}`}
                              className="hover:bg-[#FAF7F0]/[0.03]"
                            >
                              <td className="py-2.5 pl-4 pr-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <PlayerLink
                                    playerId={b.playerId}
                                    teamId={activeInnings.teamId}
                                    fallbackName={b.name}
                                    className="font-semibold text-sm text-[#FAF7F0]"
                                  />
                                  {b.notOut && (
                                    <span className="rounded bg-[#D4A017]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#F2C14E]">
                                      NOT OUT
                                    </span>
                                  )}
                                </div>
                                {(b.dismissal || b.ones !== undefined || b.notes) && (
                                  <p className="text-[11px] text-[#FAF7F0]/55">
                                    {[
                                      b.dismissal && b.dismissal !== "Not Out"
                                        ? b.dismissal
                                        : null,
                                      b.ones !== undefined ? `${b.ones}×1` : null,
                                      b.notes ?? null,
                                    ]
                                      .filter(Boolean)
                                      .join(" • ")}
                                  </p>
                                )}
                              </td>
                              <td className="py-2.5 text-right font-display text-base font-bold tabular-nums text-[#F2C14E]">
                                {b.runs}
                                {b.notOut ? "*" : ""}
                              </td>
                              <td className="py-2.5 text-right font-display tabular-nums text-[#FAF7F0]/75">
                                {b.balls ?? "—"}
                              </td>
                              <td className="py-2.5 text-right font-display tabular-nums text-[#FAF7F0]/75">
                                {b.fours ?? "—"}
                              </td>
                              <td className="py-2.5 text-right font-display tabular-nums text-[#FAF7F0]/75">
                                {b.sixes ?? "—"}
                              </td>
                              <td className="py-2.5 pr-4 text-right font-display tabular-nums text-[#FAF7F0]/70">
                                {sr}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    {activeInnings.extras !== undefined && (
                      <div className="flex items-center justify-between border-t border-[#FAF7F0]/8 bg-[#102542]/25 px-4 py-2 text-xs text-[#FAF7F0]/75">
                        <span>Extras</span>
                        <span className="font-display text-sm font-bold tabular-nums text-[#FAF7F0]">
                          {activeInnings.extras}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-[#FAF7F0]/10 bg-[#102542]/45 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FAF7F0]">
                      <span>
                        Total ({activeInnings.wickets} wkts, {activeInnings.overs} ov)
                      </span>
                      <span className="font-display text-base font-bold tabular-nums text-[#F2C14E]">
                        {activeInnings.runs}
                      </span>
                    </div>

                    {/* Did Not Bat List */}
                    {didNotBatPlayers.length > 0 && (
                      <div className="border-t border-[#FAF7F0]/10 bg-[#081426]/45 px-4 py-3 text-xs">
                        <span className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#D4A017]">
                          Did Not Bat:{" "}
                        </span>
                        <span className="text-[#FAF7F0]/75">
                          {didNotBatPlayers.map((p, idx) => (
                            <span key={p.playerId}>
                              <PlayerLink
                                playerId={p.playerId}
                                teamId={p.teamId}
                                fallbackName={p.fullName}
                                className="font-medium text-[#FAF7F0]/85"
                              />
                              {idx < didNotBatPlayers.length - 1 ? ", " : ""}
                            </span>
                          ))}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="px-4 py-5 text-center text-xs text-[#FAF7F0]/55">
                    Individual batting entries were not archived for this match. Verified innings total ({activeInnings.runs}/{activeInnings.wickets} in {activeInnings.overs} ov) is applied to standings &amp; NRR.
                  </div>
                )}
              </section>

              {/* SECTION 3: FULL BOWLING SCORECARD */}
              <section className="glass-card overflow-hidden rounded-2xl">
                <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <TeamBadge team={activeBowlingTeam} size="xs" />
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017] sm:text-sm">
                      {activeBowlingTeam?.name ?? "Opposition"} — Bowling
                    </h3>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/55">
                    O • M • R • W • ECON
                  </span>
                </div>

                {activeInnings.bowlingByOpponent.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#FAF7F0]/8 bg-[#081426]/40 font-display text-[10px] uppercase tracking-[0.1em] text-[#FAF7F0]/55">
                          <th className="py-2.5 pl-4 pr-2">Bowler</th>
                          <th className="w-12 py-2.5 text-right">O</th>
                          <th className="w-10 py-2.5 text-right">M</th>
                          <th className="w-12 py-2.5 text-right">R</th>
                          <th className="w-12 py-2.5 text-right">W</th>
                          <th className="w-16 py-2.5 pr-4 text-right">Econ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#FAF7F0]/6">
                        {activeInnings.bowlingByOpponent.map((bw, i) => {
                          const econ = computeEconomy(bw.runs, bw.overs, bw.economy);
                          return (
                            <tr
                              key={`${bw.name}-${i}`}
                              className="hover:bg-[#FAF7F0]/[0.03]"
                            >
                              <td className="py-2.5 pl-4 pr-2">
                                <PlayerLink
                                  playerId={bw.playerId}
                                  teamId={activeBowlingTeam?.id}
                                  fallbackName={bw.name}
                                  className="font-semibold text-sm text-[#FAF7F0]"
                                />
                              </td>
                              <td className="py-2.5 text-right font-display tabular-nums text-[#FAF7F0]/75">
                                {bw.overs ?? "—"}
                              </td>
                              <td className="py-2.5 text-right font-display tabular-nums text-[#FAF7F0]/75">
                                {bw.maidens ?? 0}
                              </td>
                              <td className="py-2.5 text-right font-display tabular-nums text-[#FAF7F0]/75">
                                {bw.runs ?? "—"}
                              </td>
                              <td className="py-2.5 text-right font-display text-base font-bold tabular-nums text-[#4ADE80]">
                                {bw.wickets}
                              </td>
                              <td className="py-2.5 pr-4 text-right font-display tabular-nums text-[#F2C14E]">
                                {econ !== null ? econ.toFixed(2) : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="px-4 py-5 text-center text-xs text-[#FAF7F0]/55">
                    Individual bowling figures were not archived for this match.
                  </div>
                )}
              </section>

              {/* Inline Audit / Partial Note */}
              {validation && validation.warnings.length > 0 && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#F57C00]/40 bg-[#F57C00]/10 p-3.5 text-xs text-[#FFE0B2]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB74D]" />
                  <div className="space-y-1">
                    {validation.warnings.map((w, i) => (
                      <p key={i}>{w.message}</p>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB: OVERS & FOW (SECTIONS 4 & 5) */}
      {activeTab === "overs" && (
        <div className="space-y-4">
          {/* SECTION 4: FALL OF WICKETS */}
          <section className="glass-card overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017] sm:text-sm">
                Fall of Wickets — {activeBattingTeam?.name ?? "Innings"}
              </h3>
              <span className="text-[11px] font-semibold text-[#FAF7F0]/60">
                {activeInnings ? `${activeInnings.wickets} Wickets` : "—"}
              </span>
            </div>

            {activeFow.length > 0 ? (
              <div className="flex flex-wrap gap-2 p-4">
                {activeFow.map((fow) => (
                  <div
                    key={`${fow.wicketNumber}-${fow.score}`}
                    className="flex items-center gap-2 rounded-xl border border-[#C81D25]/35 bg-[#C81D25]/12 px-3 py-2 text-xs"
                  >
                    <span className="font-display text-sm font-bold tabular-nums text-[#FCA5A5]">
                      {fow.wicketNumber}-{fow.score}
                    </span>
                    <span className="text-[#FAF7F0]/45">({fow.overs})</span>
                    <PlayerLink
                      playerId={fow.batterId}
                      teamId={activeInnings?.teamId}
                      fallbackName={fow.batterName}
                      className="font-semibold text-[#FAF7F0]"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3 p-4">
                <p className="text-xs text-[#FAF7F0]/65">
                  Exact ball-by-ball Fall of Wickets timestamps were not archived in the historical sheet for Match {padMatchNumber(match.matchNumber)}. Recorded dismissed batters are listed below:
                </p>
                {activeInnings &&
                activeInnings.batting.filter((b) => !b.notOut && b.dismissal !== "Not Out").length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {activeInnings.batting
                      .filter((b) => !b.notOut && b.dismissal !== "Not Out")
                      .map((b, i) => (
                        <div
                          key={`${b.name}-d-${i}`}
                          className="rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/70 px-3 py-1.5 text-xs"
                        >
                          <PlayerLink
                            playerId={b.playerId}
                            teamId={activeInnings.teamId}
                            fallbackName={b.name}
                            className="font-semibold text-[#FAF7F0]"
                          />
                          <span className="ml-1.5 text-[#FAF7F0]/55">
                            {b.runs} {b.dismissal ? `(${b.dismissal})` : ""}
                          </span>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#FAF7F0]/45">
                    Live matches scored in /admin/live-scorer record exact FOW progression automatically.
                  </p>
                )}
              </div>
            )}
          </section>

          {/* SECTION 5: OVER-BY-OVER SUMMARY */}
          <section className="glass-card overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017] sm:text-sm">
                Over-by-Over Summary
              </h3>
              <span className="text-[11px] font-semibold text-[#FAF7F0]/60">
                {activeInnings?.overs ?? "—"} Overs
              </span>
            </div>

            {overSummaries.length > 0 ? (
              <div className="divide-y divide-[#FAF7F0]/8">
                {overSummaries.map((ov) => (
                  <div
                    key={ov.overNumber}
                    className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4A017]/20 font-display text-sm font-bold text-[#F2C14E]">
                        {ov.overNumber}
                      </span>
                      <div>
                        <PlayerLink
                          playerId={ov.bowlerId}
                          teamId={activeBowlingTeam?.id}
                          fallbackName={ov.bowlerName}
                          className="text-sm font-bold text-[#FAF7F0]"
                        />
                        <p className="text-[11px] text-[#FAF7F0]/60">
                          {ov.runs} run{ov.runs === 1 ? "" : "s"} • {ov.wickets} wkt{ov.wickets === 1 ? "" : "s"}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ov.events.map((ev) => (
                        <span
                          key={ev.id}
                          title={ev.commentary}
                          className={`inline-flex min-w-[30px] items-center justify-center rounded-lg border px-1.5 py-1 font-display text-[11px] font-bold ${chipColorClass(ev)}`}
                        >
                          {ev.ballChip ?? buildBallChip(ev)}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3 p-4">
                <p className="text-xs text-[#FAF7F0]/65">
                  Ball-by-ball over chips are not archived for historical Match {padMatchNumber(match.matchNumber)} (future matches scored via <strong>Pro Live Scorer</strong> populate every ball chip automatically). Verified bowling spell summaries:
                </p>
                {activeInnings && activeInnings.bowlingByOpponent.length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {activeInnings.bowlingByOpponent.map((bw, idx) => (
                      <div
                        key={`spell-${bw.name}-${idx}`}
                        className="flex items-center justify-between rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/65 px-3 py-2.5 text-xs"
                      >
                        <div>
                          <PlayerLink
                            playerId={bw.playerId}
                            teamId={activeBowlingTeam?.id}
                            fallbackName={bw.name}
                            className="font-bold text-[#FAF7F0]"
                          />
                          <p className="text-[11px] text-[#FAF7F0]/55">
                            {bw.overs ? `${bw.overs} ov` : "Spell recorded"} • {bw.maidens ?? 0}M
                          </p>
                        </div>
                        <span className="font-display text-sm font-bold text-[#4ADE80]">
                          {bw.runs !== undefined ? `${bw.wickets}/${bw.runs}` : `${bw.wickets}W`}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#FAF7F0]/45">No spell data recorded.</p>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB: INTERACTIVE ANALYTICS (MANHATTAN, WORM, WAGON WHEEL) */}
      {activeTab === "analytics" && (() => {
        const inn1Series = buildOverSeries(eventsByInnings[0], data.season.oversPerInnings);
        const inn2Series = buildOverSeries(eventsByInnings[1], data.season.oversPerInnings);
        const combinedEvents = [
          ...(eventsByInnings[0] ?? []),
          ...(eventsByInnings[1] ?? []),
        ];
        const inn1Team = inningsList[0] ? getTeamById(data, inningsList[0].teamId) : team1;
        const inn2Team = inningsList[1] ? getTeamById(data, inningsList[1].teamId) : team2;
        return (
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <ManhattanChart
                inn1Series={inn1Series}
                inn2Series={inn2Series}
                team1={inn1Team}
                team2={inn2Team}
                maxOvers={data.season.oversPerInnings}
              />
              <WormChart
                inn1Series={inn1Series}
                inn2Series={inn2Series}
                team1={inn1Team}
                team2={inn2Team}
                maxOvers={data.season.oversPerInnings}
              />
            </div>
            <WagonWheelChart
              events={combinedEvents}
              title={`Wagon Wheel — Match ${padMatchNumber(match.matchNumber)}`}
            />
          </div>
        );
      })()}

      {/* TAB: PARTNERSHIPS (SECTION 6) */}
      {activeTab === "partnerships" && (
        <div className="space-y-4">
          <DualPartnershipChart
            partnerships={activePartnerships}
            events={activeEvents}
            players={players}
            teamName={activeBattingTeam?.name}
          />
          <section className="glass-card overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017] sm:text-sm">
                Partnership Statistics — {activeBattingTeam?.name ?? "Innings"}
              </h3>
              <span className="text-[11px] font-semibold text-[#FAF7F0]/60">
                {activePartnerships.length > 0
                  ? `${activePartnerships.length} Partnerships`
                  : "Historical Match"}
              </span>
            </div>

            {activePartnerships.length > 0 ? (
              <div className="divide-y divide-[#FAF7F0]/8 p-4">
              {activePartnerships.map((p, idx) => {
                const pct = Math.max(8, Math.round((p.runs / maxPartnershipRuns) * 100));
                return (
                  <div key={`${p.wicketNumber}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#D4A017]/20 px-1.5 py-0.5 font-display text-[10px] font-bold text-[#F2C14E]">
                          W{p.wicketNumber}
                        </span>
                        <PlayerLink
                          playerId={p.batter1Id}
                          teamId={activeInnings?.teamId}
                          className="truncate font-semibold text-[#FAF7F0]"
                        />
                        <span className="text-[#FAF7F0]/40">&amp;</span>
                        <PlayerLink
                          playerId={p.batter2Id}
                          teamId={activeInnings?.teamId}
                          className="truncate font-semibold text-[#FAF7F0]"
                        />
                      </div>
                      <span className="shrink-0 font-display text-sm font-bold tabular-nums text-[#F2C14E]">
                        {p.runs}{" "}
                        <span className="text-[11px] font-normal text-[#FAF7F0]/60">
                          ({p.balls}b)
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#081426]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#D4A017] via-[#F57C00] to-[#4ADE80]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3 p-5 text-center">
              <Users className="mx-auto h-7 w-7 text-[#D4A017]/70" />
              <p className="text-xs font-semibold text-[#FAF7F0]">
                Ball-by-Ball Partnerships Not Archived
              </p>
              <p className="mx-auto max-w-md text-xs text-[#FAF7F0]/60">
                Historical Match {padMatchNumber(match.matchNumber)} did not include ball-order logs, so NPL preserves factual data without fabricating partnerships. Matches scored with the <strong>Pro Live Scorer</strong> generate visual partnership bars automatically.
              </p>
            </div>
          )}
        </section>
        </div>
      )}

      {/* TAB: TIMELINE / BALL-BY-BALL COMMENTARY (SECTION 7) */}
      {activeTab === "timeline" && (
        <section className="glass-card overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3">
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017] sm:text-sm">
                {hasBallLogs ? "Ball-by-Ball Commentary" : "Match Key Moments Timeline"}
              </h3>
              <p className="text-[11px] text-[#FAF7F0]/55">
                {hasBallLogs
                  ? "Recorded live delivery-by-delivery"
                  : "Strictly factual summary from verified Match Sheet"}
              </p>
            </div>

            <div className="flex gap-1 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "boundaries", label: "Fours/Sixes" },
                  { id: "wickets", label: "Wickets" },
                  { id: "key", label: "Key Moments" },
                ] as { id: TimelineFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTimelineFilter(f.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                    timelineFilter === f.id
                      ? "bg-[#D4A017] text-[#081426]"
                      : "bg-[#FAF7F0]/8 text-[#FAF7F0]/70 hover:text-[#FAF7F0]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#FAF7F0]/8 p-4">
            {filteredTimeline.length > 0 ? (
              filteredTimeline.map((item) => {
                const badgeClass =
                  item.accent === "gold"
                    ? "bg-[#D4A017]/20 text-[#F2C14E] border-[#D4A017]/40"
                    : item.accent === "red"
                    ? "bg-[#C81D25]/25 text-[#FCA5A5] border-[#C81D25]/45"
                    : item.accent === "green"
                    ? "bg-[#1E6B3A]/30 text-[#4ADE80] border-[#1E6B3A]/55"
                    : item.accent === "blue"
                    ? "bg-[#38BDF8]/18 text-[#7DD3FC] border-[#38BDF8]/40"
                    : "bg-[#FAF7F0]/10 text-[#FAF7F0]/70 border-[#FAF7F0]/15";
                return (
                  <div key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span
                      className={`mt-0.5 shrink-0 rounded-md border px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider ${badgeClass}`}
                    >
                      {item.tag}
                    </span>
                    <div className="min-w-0 flex-1">
                      {item.tag === "Man of the Match" ? (
                        <p className="font-display text-base font-extrabold">
                          <PlayerLink
                            playerId={item.playerId}
                            teamId={item.teamId}
                            fallbackName={item.playerName ?? item.title}
                            gradient
                          />
                        </p>
                      ) : (
                        <p className="text-xs font-semibold text-[#FAF7F0] sm:text-sm">
                          {item.title}
                        </p>
                      )}
                      {item.detail && (
                        <p className="mt-0.5 text-[11px] text-[#FAF7F0]/60">{item.detail}</p>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="py-6 text-center text-xs text-[#FAF7F0]/55">
                No entries match this filter for Match {padMatchNumber(match.matchNumber)}.
              </p>
            )}
          </div>
        </section>
      )}

      {/* TAB: HIGHLIGHTS & AUDIT NOTES (SECTIONS 9 & 10) */}
      {activeTab === "highlights" && (
        <div className="space-y-4">
          <section className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#D4A017]" />
              <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
                Match Highlights &amp; Audit Notes
              </h3>
            </div>

            {match.highlightTag && (
              <div className="rounded-xl border border-[#D4A017]/35 bg-[#D4A017]/10 px-4 py-3 text-xs font-semibold text-[#F2C14E]">
                Turning Point Tag: {match.highlightTag}
              </div>
            )}

            {match.notes ? (
              <div className="flex items-start gap-2.5 rounded-xl bg-[#081426]/70 px-4 py-3 text-xs leading-relaxed text-[#FAF7F0]/85">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A017]" />
                <span>{match.notes}</span>
              </div>
            ) : (
              <p className="text-xs text-[#FAF7F0]/60">
                No extra scorer notes recorded for Match {padMatchNumber(match.matchNumber)}.
              </p>
            )}

            {/* Official Scorecard Audit Status */}
            {validation && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs ${
                  validation.warnings.length > 0
                    ? "border-[#F57C00]/45 bg-[#F57C00]/10 text-[#FFE0B2]"
                    : "border-[#1E6B3A]/50 bg-[#1E6B3A]/15 text-[#86EFAC]"
                }`}
              >
                <div className="flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-wider">
                  {validation.warnings.length > 0 ? (
                    <>
                      <AlertTriangle className="h-4 w-4 text-[#FFB74D]" />
                      <span>Scorecard Audit Notice ({validation.warnings.length})</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4 text-[#4ADE80]" />
                      <span>Scorecard Audit Passed — Verified Totals</span>
                    </>
                  )}
                </div>
                {validation.warnings.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[11px]">
                    {validation.warnings.map((w, i) => (
                      <li key={i}>{w.message}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#FAF7F0]/10 pt-4">
              <div>
                <p className="text-xs font-semibold text-[#FAF7F0]">
                  Share Official Broadcast Card
                </p>
                <p className="text-[11px] text-[#FAF7F0]/55">
                  Exports a crisp 1080×1080 Royal Navy &amp; Gold PNG ready for WhatsApp &amp; Facebook
                </p>
              </div>
              <ShareMatchCard
                match={match}
                data={data}
                buttonId="share-match-card-highlights"
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
