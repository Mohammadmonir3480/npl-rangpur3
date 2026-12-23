"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Award,
  CheckCircle2,
  Play,
  RotateCcw,
  Save,
  Undo2,
} from "lucide-react";
import { useSeason } from "./SeasonProvider";
import { ballsToOvers } from "@/lib/standings";
import { getTeamById } from "@/lib/seasons";
import { padMatchNumber } from "@/lib/format";
import type { BattingEntry, BowlingEntry, Innings, Match } from "@/types/tournament";
import { TeamBadge } from "./TeamBadge";

interface BallEvent {
  type: "run" | "wicket" | "wide" | "noball" | "bye";
  runs: number;
  legal: boolean;
  striker: string;
  nonStriker: string;
  bowler: string;
  label: string;
}

interface InningsTracker {
  teamId: string;
  bowlingTeamId: string;
  events: BallEvent[];
}

function summarizeInnings(tracker: InningsTracker) {
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let extras = 0;

  const batterRuns = new Map<string, number>();
  const batterOut = new Map<string, boolean>();
  const bowlerStats = new Map<
    string,
    { runs: number; wickets: number; legalBalls: number; overRuns: number[] }
  >();

  for (const ev of tracker.events) {
    runs += ev.runs;
    if (ev.legal) legalBalls += 1;
    if (ev.type === "wide" || ev.type === "noball" || ev.type === "bye") {
      extras += ev.runs;
    }
    if (ev.type === "wicket") {
      wickets += 1;
      batterOut.set(ev.striker, true);
    }

    if (ev.striker) {
      if (!batterRuns.has(ev.striker)) batterRuns.set(ev.striker, 0);
      if (ev.type === "run") {
        batterRuns.set(ev.striker, (batterRuns.get(ev.striker) ?? 0) + ev.runs);
      }
    }

    if (ev.bowler) {
      const curr = bowlerStats.get(ev.bowler) ?? {
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        overRuns: [0],
      };
      const chargeBowler = ev.type !== "bye";
      if (chargeBowler) {
        curr.runs += ev.runs;
        curr.overRuns[curr.overRuns.length - 1] += ev.runs;
      }
      if (ev.type === "wicket") curr.wickets += 1;
      if (ev.legal) {
        curr.legalBalls += 1;
        if (curr.legalBalls % 6 === 0) {
          curr.overRuns.push(0);
        }
      }
      bowlerStats.set(ev.bowler, curr);
    }
  }

  const batting: BattingEntry[] = Array.from(batterRuns.entries()).map(
    ([name, r]) => ({
      name,
      runs: r,
      notOut: !batterOut.get(name),
    })
  );

  const bowlingByOpponent: BowlingEntry[] = Array.from(bowlerStats.entries()).map(
    ([name, s]) => {
      const fullOvers = Math.floor(s.legalBalls / 6);
      const maidens = s.overRuns
        .slice(0, fullOvers)
        .filter((or) => or === 0).length;
      return {
        name,
        overs: ballsToOvers(s.legalBalls),
        maidens,
        wickets: s.wickets,
        runs: s.runs,
      };
    }
  );

  return {
    runs,
    wickets,
    balls: legalBalls,
    overs: ballsToOvers(legalBalls),
    extras,
    allOut: wickets >= 10,
    batting,
    bowlingByOpponent,
  };
}

export function LiveScorer() {
  const { data, updateMatch, t } = useSeason();
  const maxBalls = data.season.ballsPerInnings;

  const scorableMatches = useMemo(
    () => data.matches.filter((m) => m.team1Id && m.team2Id),
    [data.matches]
  );

  const defaultMatch =
    scorableMatches.find((m) => m.status === "upcoming") ?? scorableMatches[0];

  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    defaultMatch?.id ?? ""
  );
  const [phase, setPhase] = useState<"setup" | "inn1" | "inn2" | "saved">("setup");
  const [batFirstId, setBatFirstId] = useState<string>(
    defaultMatch?.team1Id ?? ""
  );

  const [inn1, setInn1] = useState<InningsTracker | null>(null);
  const [inn2, setInn2] = useState<InningsTracker | null>(null);

  const [striker, setStriker] = useState<string>("");
  const [nonStriker, setNonStriker] = useState<string>("");
  const [bowler, setBowler] = useState<string>("");
  const [motmPlayer, setMotmPlayer] = useState<string>("");
  const [motmNote, setMotmNote] = useState<string>("");
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const selectedMatch = scorableMatches.find((m) => m.id === selectedMatchId);
  const team1 = selectedMatch ? getTeamById(data, selectedMatch.team1Id) : undefined;
  const team2 = selectedMatch ? getTeamById(data, selectedMatch.team2Id) : undefined;

  const activeTracker = phase === "inn1" ? inn1 : phase === "inn2" ? inn2 : null;
  const battingTeam = activeTracker
    ? getTeamById(data, activeTracker.teamId)
    : undefined;
  const bowlingTeam = activeTracker
    ? getTeamById(data, activeTracker.bowlingTeamId)
    : undefined;

  const inn1Summary = inn1 ? summarizeInnings(inn1) : null;
  const inn2Summary = inn2 ? summarizeInnings(inn2) : null;
  const activeSummary = phase === "inn1" ? inn1Summary : inn2Summary;

  const handleSelectMatch = (matchId: string) => {
    setSelectedMatchId(matchId);
    const m = scorableMatches.find((x) => x.id === matchId);
    if (m?.team1Id) setBatFirstId(m.team1Id);
    setPhase("setup");
    setInn1(null);
    setInn2(null);
    setSavedMessage(null);
  };

  const startInnings = (targetPhase: "inn1" | "inn2", batId: string, bowlId: string) => {
    const bt = getTeamById(data, batId);
    const bw = getTeamById(data, bowlId);
    setStriker(bt?.squad[0]?.name ?? "Batter 1");
    setNonStriker(bt?.squad[1]?.name ?? "Batter 2");
    setBowler(bw?.squad[0]?.name ?? "Bowler 1");
    const tracker: InningsTracker = { teamId: batId, bowlingTeamId: bowlId, events: [] };
    if (targetPhase === "inn1") {
      setInn1(tracker);
      setInn2(null);
      setPhase("inn1");
    } else {
      setInn2(tracker);
      setPhase("inn2");
    }
    setSavedMessage(null);
  };

  const recordEvent = (
    type: BallEvent["type"],
    runs: number,
    legal: boolean,
    label: string
  ) => {
    if (!activeTracker || !activeSummary) return;
    if (activeSummary.balls >= maxBalls || activeSummary.wickets >= 10) return;

    const event: BallEvent = { type, runs, legal, striker, nonStriker, bowler, label };
    const nextTracker: InningsTracker = {
      ...activeTracker,
      events: [...activeTracker.events, event],
    };

    if (phase === "inn1") setInn1(nextTracker);
    if (phase === "inn2") setInn2(nextTracker);

    const newBalls = activeSummary.balls + (legal ? 1 : 0);

    // Swap strike on odd bat/bye runs
    const shouldSwapRun = (type === "run" || type === "bye") && runs % 2 === 1;
    const shouldSwapOver = legal && newBalls % 6 === 0 && newBalls < maxBalls;
    if (shouldSwapRun !== shouldSwapOver) {
      const tmp = striker;
      setStriker(nonStriker);
      setNonStriker(tmp);
    }

    // Prompt next batter name if wicket fell
    if (type === "wicket" && battingTeam) {
      const alreadyUsed = new Set(
        nextTracker.events.flatMap((e) => [e.striker, e.nonStriker])
      );
      const nextBatter = battingTeam.squad.find((p) => !alreadyUsed.has(p.name));
      if (nextBatter) setStriker(nextBatter.name);
    }
  };

  const undoLastBall = () => {
    if (!activeTracker || activeTracker.events.length === 0) return;
    const prev = activeTracker.events[activeTracker.events.length - 1];
    const nextTracker: InningsTracker = {
      ...activeTracker,
      events: activeTracker.events.slice(0, -1),
    };
    if (phase === "inn1") setInn1(nextTracker);
    if (phase === "inn2") setInn2(nextTracker);
    setStriker(prev.striker);
    setNonStriker(prev.nonStriker);
    setBowler(prev.bowler);
  };

  const handleSaveMatch = () => {
    if (!selectedMatch || !inn1 || !inn2 || !inn1Summary || !inn2Summary) return;

    const tBat1 = getTeamById(data, inn1.teamId);
    const tBat2 = getTeamById(data, inn2.teamId);

    const builtInn1: Innings = {
      teamId: inn1.teamId,
      runs: inn1Summary.runs,
      wickets: inn1Summary.wickets,
      overs: inn1Summary.overs,
      balls: inn1Summary.balls,
      allOut: inn1Summary.allOut,
      extras: inn1Summary.extras,
      batting: inn1Summary.batting,
      bowlingByOpponent: inn1Summary.bowlingByOpponent,
    };

    const builtInn2: Innings = {
      teamId: inn2.teamId,
      runs: inn2Summary.runs,
      wickets: inn2Summary.wickets,
      overs: inn2Summary.overs,
      balls: inn2Summary.balls,
      allOut: inn2Summary.allOut,
      extras: inn2Summary.extras,
      batting: inn2Summary.batting,
      bowlingByOpponent: inn2Summary.bowlingByOpponent,
    };

    let winnerId: string | undefined;
    let tie = false;
    let resultSummary = "Match Tied";

    if (inn1Summary.runs > inn2Summary.runs) {
      winnerId = inn1.teamId;
      const diff = inn1Summary.runs - inn2Summary.runs;
      resultSummary = `${tBat1?.name.replace("Nourish ", "") ?? "Team 1"} won by ${diff} run${diff === 1 ? "" : "s"}`;
    } else if (inn2Summary.runs > inn1Summary.runs) {
      winnerId = inn2.teamId;
      const wktsLeft = Math.max(1, 10 - inn2Summary.wickets);
      resultSummary = `${tBat2?.name.replace("Nourish ", "") ?? "Team 2"} won by ${wktsLeft} wicket${wktsLeft === 1 ? "" : "s"}`;
    } else {
      tie = true;
    }

    let motm: Match["motm"] = undefined;
    if (motmPlayer.trim()) {
      const mTeamId = team1?.squad.some((p) => p.name === motmPlayer)
        ? team1.id
        : team2?.squad.some((p) => p.name === motmPlayer)
        ? team2.id
        : winnerId ?? inn1.teamId;
      motm = {
        player: motmPlayer.trim(),
        teamId: mTeamId,
        performance: motmNote.trim() || "Match-winning performance",
      };
    }

    const updatedMatch: Match = {
      ...selectedMatch,
      status: "completed",
      winnerId,
      tie,
      resultSummary,
      motm,
      innings: [builtInn1, builtInn2],
    };

    updateMatch(updatedMatch);
    setPhase("saved");
    setSavedMessage(t.admin.savedToast);
  };

  const target = inn1Summary ? inn1Summary.runs + 1 : 0;
  const runsNeeded =
    phase === "inn2" && inn2Summary ? Math.max(0, target - inn2Summary.runs) : 0;
  const ballsLeft =
    phase === "inn2" && inn2Summary ? Math.max(0, maxBalls - inn2Summary.balls) : 0;
  const crr =
    activeSummary && activeSummary.balls > 0
      ? (activeSummary.runs / (activeSummary.balls / 6)).toFixed(2)
      : "0.00";
  const rrr =
    phase === "inn2" && ballsLeft > 0
      ? (runsNeeded / (ballsLeft / 6)).toFixed(2)
      : "0.00";

  const isTargetReached =
    phase === "inn2" && inn2Summary && inn2Summary.runs >= target;
  const isInningsDone =
    activeSummary &&
    (activeSummary.balls >= maxBalls || activeSummary.wickets >= 10 || isTargetReached);

  const allSquadPlayers = [
    ...(team1?.squad.map((p) => ({ name: p.name, team: team1.shortName })) ?? []),
    ...(team2?.squad.map((p) => ({ name: p.name, team: team2.shortName })) ?? []),
  ];

  return (
    <div className="space-y-4">
      {/* Match Selector */}
      <div className="glass-card rounded-2xl p-4">
        <label
          htmlFor="scorer-match-select"
          className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#D4A017]"
        >
          Select Match to Score
        </label>
        <select
          id="scorer-match-select"
          value={selectedMatchId}
          onChange={(e) => handleSelectMatch(e.target.value)}
          className="w-full cursor-pointer rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2.5 text-sm font-semibold text-[#FAF7F0] focus:border-[#D4A017] focus:outline-none"
        >
          {scorableMatches.map((m) => {
            const tA = getTeamById(data, m.team1Id);
            const tB = getTeamById(data, m.team2Id);
            return (
              <option key={m.id} value={m.id} className="bg-[#081426]">
                Match {padMatchNumber(m.matchNumber)} ({m.status === "completed" ? "Final" : "Upcoming"}): {tA?.shortName} vs {tB?.shortName}
              </option>
            );
          })}
        </select>
      </div>

      {/* SETUP PHASE */}
      {phase === "setup" && selectedMatch && team1 && team2 && (
        <div className="glass-card-elevated space-y-5 rounded-2xl p-5">
          <div className="flex items-center justify-center gap-4">
            <TeamBadge team={team1} size="lg" />
            <span className="font-display text-lg font-bold tracking-[0.2em] text-[#D4A017]">
              VS
            </span>
            <TeamBadge team={team2} size="lg" />
          </div>

          <div className="space-y-2">
            <p className="text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF7F0]/70">
              Which team bats first?
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {[team1, team2].map((tm) => {
                const selected = batFirstId === tm.id;
                return (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => setBatFirstId(tm.id)}
                    className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-3 py-3 text-sm font-bold transition-all ${
                      selected
                        ? "border-[#D4A017] bg-[#D4A017]/20 text-[#F2C14E]"
                        : "border-[#FAF7F0]/12 bg-[#081426]/65 text-[#FAF7F0]/75 hover:border-[#FAF7F0]/30"
                    }`}
                  >
                    <span>{tm.name.replace("Nourish ", "")}</span>
                    <span className="text-[11px] font-medium opacity-75">
                      {tm.shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            id="start-live-scoring-btn"
            onClick={() => {
              const bowlId = batFirstId === team1.id ? team2.id : team1.id;
              startInnings("inn1", batFirstId, bowlId);
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-[#081426] shadow-md transition-colors hover:bg-[#F2C14E]"
          >
            <Play className="h-4 w-4 fill-current" />
            Start 1st Innings
          </button>
        </div>
      )}

      {/* LIVE SCORING PHASE */}
      {(phase === "inn1" || phase === "inn2") &&
        activeTracker &&
        activeSummary &&
        battingTeam &&
        bowlingTeam && (
          <div className="space-y-4">
            {/* Live Scoreboard */}
            <div className="glass-card-elevated overflow-hidden rounded-2xl">
              <div className="h-[2px] w-full broadcast-gold-rule" />
              <div className="space-y-3 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <TeamBadge team={battingTeam} size="md" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
                        {phase === "inn1" ? "1st Innings" : "2nd Innings Chase"}
                      </p>
                      <h3 className="font-display text-lg font-bold uppercase text-[#FAF7F0]">
                        {battingTeam.name}
                      </h3>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-4xl font-bold leading-none tabular-nums text-[#F2C14E]">
                      {activeSummary.runs}/{activeSummary.wickets}
                    </p>
                    <p className="mt-1 font-display text-xs tabular-nums text-[#FAF7F0]/70">
                      ({activeSummary.overs} / {data.season.oversPerInnings}.0 ov) • CRR {crr}
                    </p>
                  </div>
                </div>

                {phase === "inn2" && inn1Summary && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4A017]/30 bg-[#081426]/80 px-3.5 py-2 text-xs font-semibold">
                    <span className="text-[#FAF7F0]/80">
                      Target: <strong className="text-[#F2C14E]">{target}</strong>
                    </span>
                    <span className="text-[#4ADE80]">
                      {isTargetReached
                        ? "Target Achieved!"
                        : `Need ${runsNeeded} off ${ballsLeft} balls (RRR ${rrr})`}
                    </span>
                  </div>
                )}

                {/* Recent Balls */}
                <div className="flex items-center gap-1.5 overflow-x-auto pt-1 no-scrollbar">
                  <span className="mr-1 shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/50">
                    Recent:
                  </span>
                  {activeTracker.events.slice(-12).map((ev, i) => (
                    <span
                      key={`ball-${i}`}
                      className={`inline-flex h-7 min-w-[28px] shrink-0 items-center justify-center rounded-full px-1.5 font-display text-xs font-bold ${
                        ev.type === "wicket"
                          ? "bg-[#C81D25] text-[#FAF7F0]"
                          : ev.label === "4" || ev.label === "6"
                          ? "bg-[#D4A017] text-[#081426]"
                          : ev.type === "wide" || ev.type === "noball"
                          ? "border border-[#D4A017]/40 bg-[#102542] text-[#F2C14E]"
                          : "bg-[#FAF7F0]/12 text-[#FAF7F0]"
                      }`}
                    >
                      {ev.label}
                    </span>
                  ))}
                  {activeTracker.events.length === 0 && (
                    <span className="text-[11px] text-[#FAF7F0]/45">
                      Tap runs below to start scoring
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Active Players Picker */}
            <div className="glass-card grid gap-2.5 rounded-2xl p-3.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
                  Striker *
                </label>
                <select
                  value={striker}
                  onChange={(e) => setStriker(e.target.value)}
                  className="w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-1.5 text-xs font-semibold text-[#FAF7F0]"
                >
                  {battingTeam.squad.map((p) => (
                    <option key={p.name} value={p.name} className="bg-[#081426]">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/60">
                  Non-Striker
                </label>
                <select
                  value={nonStriker}
                  onChange={(e) => setNonStriker(e.target.value)}
                  className="w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-1.5 text-xs font-semibold text-[#FAF7F0]"
                >
                  {battingTeam.squad.map((p) => (
                    <option key={p.name} value={p.name} className="bg-[#081426]">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]">
                  Bowler
                </label>
                <select
                  value={bowler}
                  onChange={(e) => setBowler(e.target.value)}
                  className="w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-1.5 text-xs font-semibold text-[#FAF7F0]"
                >
                  {bowlingTeam.squad.map((p) => (
                    <option key={p.name} value={p.name} className="bg-[#081426]">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Scoring Keypad */}
            <div className="glass-card space-y-2.5 rounded-2xl p-4">
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: "0", runs: 0 },
                  { label: "1", runs: 1 },
                  { label: "2", runs: 2 },
                  { label: "3", runs: 3 },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    disabled={Boolean(isInningsDone)}
                    onClick={() => recordEvent("run", btn.runs, true, btn.label)}
                    className="h-13 cursor-pointer rounded-xl border border-[#FAF7F0]/15 bg-[#102542]/90 font-display text-xl font-bold text-[#FAF7F0] transition-transform active:scale-95 hover:border-[#D4A017]/60 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={Boolean(isInningsDone)}
                  onClick={() => recordEvent("run", 4, true, "4")}
                  className="h-13 cursor-pointer rounded-xl border border-[#D4A017]/60 bg-[#D4A017]/20 font-display text-xl font-bold text-[#F2C14E] transition-transform active:scale-95 hover:bg-[#D4A017]/30 disabled:opacity-40"
                >
                  4 FOUR
                </button>
                <button
                  type="button"
                  disabled={Boolean(isInningsDone)}
                  onClick={() => recordEvent("run", 6, true, "6")}
                  className="h-13 cursor-pointer rounded-xl border border-[#1E6B3A] bg-[#1E6B3A]/45 font-display text-xl font-bold text-[#FAF7F0] transition-transform active:scale-95 hover:bg-[#1E6B3A]/70 disabled:opacity-40"
                >
                  6 SIX
                </button>
                <button
                  type="button"
                  disabled={Boolean(isInningsDone)}
                  onClick={() => recordEvent("wicket", 0, true, "W")}
                  className="h-13 cursor-pointer rounded-xl border border-[#C81D25] bg-[#C81D25]/80 font-display text-xl font-bold text-[#FAF7F0] transition-transform active:scale-95 hover:bg-[#C81D25] disabled:opacity-40"
                >
                  WICKET
                </button>
              </div>

              <div className="grid grid-cols-5 gap-2">
                <button
                  type="button"
                  disabled={Boolean(isInningsDone)}
                  onClick={() => recordEvent("wide", 1, false, "WD")}
                  className="h-11 cursor-pointer rounded-xl border border-[#FAF7F0]/15 bg-[#081426] font-display text-xs font-bold text-[#F2C14E] hover:border-[#D4A017]/50 disabled:opacity-40"
                >
                  WD +1
                </button>
                <button
                  type="button"
                  disabled={Boolean(isInningsDone)}
                  onClick={() => recordEvent("noball", 1, false, "NB")}
                  className="h-11 cursor-pointer rounded-xl border border-[#FAF7F0]/15 bg-[#081426] font-display text-xs font-bold text-[#F2C14E] hover:border-[#D4A017]/50 disabled:opacity-40"
                >
                  NB +1
                </button>
                <button
                  type="button"
                  disabled={Boolean(isInningsDone)}
                  onClick={() => recordEvent("bye", 1, true, "B1")}
                  className="h-11 cursor-pointer rounded-xl border border-[#FAF7F0]/15 bg-[#081426] font-display text-xs font-bold text-[#FAF7F0]/85 hover:border-[#FAF7F0]/35 disabled:opacity-40"
                >
                  BYE +1
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const tmp = striker;
                    setStriker(nonStriker);
                    setNonStriker(tmp);
                  }}
                  className="inline-flex h-11 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#FAF7F0]/15 bg-[#081426] font-display text-[11px] font-bold text-[#FAF7F0]/85 hover:border-[#FAF7F0]/35"
                  title="Swap Striker"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Swap</span>
                </button>
                <button
                  type="button"
                  onClick={undoLastBall}
                  disabled={activeTracker.events.length === 0}
                  className="inline-flex h-11 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#FAF7F0]/15 bg-[#081426] font-display text-[11px] font-bold text-[#FAF7F0]/85 hover:border-[#C81D25]/60 disabled:opacity-35"
                  title="Undo Last Ball"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Undo</span>
                </button>
              </div>
            </div>

            {/* Innings Transitions & Save */}
            {phase === "inn1" ? (
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    startInnings("inn2", bowlingTeam.id, battingTeam.id)
                  }
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.08em] text-[#081426] hover:bg-[#F2C14E]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  End 1st &amp; Start 2nd Innings
                </button>
                <button
                  type="button"
                  onClick={() => setPhase("setup")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-4 py-3 font-display text-xs font-bold uppercase text-[#FAF7F0]/75"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            ) : (
              <div className="glass-card space-y-3 rounded-2xl p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017]">
                  <Award className="h-4 w-4" />
                  Man of the Match (Optional)
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <select
                    value={motmPlayer}
                    onChange={(e) => setMotmPlayer(e.target.value)}
                    className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs font-semibold text-[#FAF7F0]"
                  >
                    <option value="">Select Man of the Match...</option>
                    {allSquadPlayers.map((p, idx) => (
                      <option key={`${p.team}-${p.name}-${idx}`} value={p.name} className="bg-[#081426]">
                        {p.name} ({p.team})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="e.g. 34* & 2/11 in 3.0 ov"
                    value={motmNote}
                    onChange={(e) => setMotmNote(e.target.value)}
                    className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0] placeholder:text-[#FAF7F0]/40"
                  />
                </div>
                <button
                  type="button"
                  id="save-live-match-btn"
                  onClick={handleSaveMatch}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1E6B3A] px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0] shadow-md transition-colors hover:bg-[#248247]"
                >
                  <Save className="h-4 w-4" />
                  {t.admin.saveResult}
                </button>
              </div>
            )}
          </div>
        )}

      {/* SAVED BANNER */}
      {phase === "saved" && savedMessage && (
        <div className="glass-card-elevated flex flex-col items-center gap-3 rounded-2xl p-6 text-center">
          <CheckCircle2 className="h-10 w-10 text-[#4ADE80]" />
          <p className="font-display text-lg font-bold uppercase tracking-wide text-[#FAF7F0]">
            {savedMessage}
          </p>
          <p className="text-xs text-[#FAF7F0]/65">
            Home, Matches, Points Table (NRR), and Stats Leaderboards are now updated automatically.
          </p>
          <button
            type="button"
            onClick={() => setPhase("setup")}
            className="cursor-pointer rounded-xl bg-[#D4A017] px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#081426]"
          >
            Score Another Match
          </button>
        </div>
      )}
    </div>
  );
}
