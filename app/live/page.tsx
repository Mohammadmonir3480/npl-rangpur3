"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Award, Radio, SlidersHorizontal, Users } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { TeamBadge } from "@/components/TeamBadge";
import { CountdownTimer } from "@/components/CountdownTimer";
import {
  DualPartnershipChart,
  ManhattanChart,
  WagonWheelChart,
  WormChart,
  buildOverSeries,
} from "@/components/CricketCharts";
import { getTeamById } from "@/lib/seasons";
import { resolvePlayerName } from "@/lib/playerRegistry";
import { replayInnings } from "@/lib/liveScoringEngine";
import { selectFeaturedMatch } from "@/lib/tournamentEngine";
import { formatMatchDate, formatMatchTime, padMatchNumber } from "@/lib/format";

export default function LiveDashboardPage() {
  const { data, activeLiveMatch } = useSeason();
  const players = useMemo(() => data.players ?? [], [data.players]);
  const maxOvers = data.season.oversPerInnings;

  const inn1State = useMemo(
    () =>
      activeLiveMatch
        ? replayInnings(activeLiveMatch.inn1, players, maxOvers)
        : null,
    [activeLiveMatch, players, maxOvers]
  );

  const inn2State = useMemo(
    () =>
      activeLiveMatch?.inn2 && inn1State
        ? replayInnings(
            activeLiveMatch.inn2,
            players,
            maxOvers,
            inn1State.runs + 1
          )
        : null,
    [activeLiveMatch, inn1State, players, maxOvers]
  );

  const currentState =
    activeLiveMatch?.currentInnings === 2 ? inn2State : inn1State;

  const nextMatch = selectFeaturedMatch(data.matches);
  const latestDone = [...data.matches]
    .filter((m) => m.status === "completed")
    .sort((a, b) => b.matchNumber - a.matchNumber)[0];

  // NO LIVE MATCH -> Broadcast Standby View
  if (!activeLiveMatch || !currentState) {
    const t1 = nextMatch ? getTeamById(data, nextMatch.team1Id) : undefined;
    const t2 = nextMatch ? getTeamById(data, nextMatch.team2Id) : undefined;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
              {data.season.label} • Broadcast Center
            </p>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
              Live Cricket Dashboard
            </h2>
            <p className="text-xs text-[#FAF7F0]/65">
              Real-time ball-by-ball scoreboard, CRR/RRR, Manhattan, Worm, Wagon Wheel &amp; commentary
            </p>
          </div>
          <Link
            href="/admin/live-scorer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#D4A017] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#081426] hover:bg-[#F2C14E]"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Launch Live Scorer
          </Link>
        </div>

        <section className="glass-card-elevated space-y-5 rounded-3xl p-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FAF7F0]/15 bg-[#081426]/80 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FAF7F0]/75">
            <Radio className="h-3.5 w-3.5 text-[#D4A017]" />
            No Match Currently Live
          </div>

          {nextMatch && (
            <>
              <div className="flex items-center justify-center gap-6 py-1">
                <div className="flex flex-col items-center gap-2">
                  <TeamBadge team={t1} size="xl" />
                  <p className="font-display text-sm font-bold uppercase text-[#FAF7F0]">
                    {t1?.name ?? nextMatch.team1Label}
                  </p>
                </div>
                <span className="font-display text-xl font-bold tracking-[0.2em] text-[#D4A017]">
                  VS
                </span>
                <div className="flex flex-col items-center gap-2">
                  <TeamBadge team={t2} size="xl" />
                  <p className="font-display text-sm font-bold uppercase text-[#FAF7F0]">
                    {t2?.name ?? nextMatch.team2Label}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#FAF7F0]/70">
                Match {padMatchNumber(nextMatch.matchNumber)} • {formatMatchDate(nextMatch.date)} • {formatMatchTime(nextMatch.time)} (BST)
              </p>

              <div className="mx-auto max-w-md">
                <CountdownTimer
                  targetIso={nextMatch.isoDateTime}
                  date={nextMatch.date}
                  time={nextMatch.time}
                  status={nextMatch.status}
                />
              </div>
            </>
          )}
        </section>

        {latestDone && (
          <section className="glass-card rounded-2xl p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4ADE80]">
              Latest Final Result • Match {padMatchNumber(latestDone.matchNumber)}
            </p>
            <p className="mt-1 font-display text-lg font-bold text-[#FAF7F0]">
              {latestDone.resultSummary}
            </p>
            {latestDone.motm && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <Award className="h-4 w-4 text-[#D4A017]" />
                <span className="font-semibold text-[#D4A017]">Man of the Match:</span>
                <span className="bg-gradient-to-r from-[#FFD700] via-[#FF7A00] to-[#00E5FF] bg-clip-text font-extrabold text-transparent">
                  {resolvePlayerName(
                    players,
                    latestDone.motm.playerId,
                    latestDone.motm.player
                  )}
                </span>
                <span className="text-[#FAF7F0]/65">({latestDone.motm.performance})</span>
              </div>
            )}
          </section>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <ManhattanChart inn1Series={[]} inn2Series={[]} maxOvers={maxOvers} />
          <WagonWheelChart events={[]} title="Live Wagon Wheel Preview" />
        </div>
      </div>
    );
  }

  // ACTIVE LIVE BROADCAST VIEW
  const batTeam = getTeamById(data, currentState.teamId);
  const bowlTeam = getTeamById(data, currentState.bowlingTeamId);
  const inn1Team = inn1State ? getTeamById(data, inn1State.teamId) : undefined;
  const inn2Team = inn2State ? getTeamById(data, inn2State.teamId) : undefined;
  const inn1Series = buildOverSeries(inn1State?.events, maxOvers);
  const inn2Series = buildOverSeries(inn2State?.events, maxOvers);

  const striker = currentState.batters.find(
    (b) => b.playerId === currentState.currentStrikerId
  );
  const nonStriker = currentState.batters.find(
    (b) => b.playerId === currentState.currentNonStrikerId
  );
  const currentBowler = currentState.bowlers.find(
    (b) => b.playerId === currentState.currentBowlerId
  );

  const crr =
    currentState.legalBalls > 0
      ? (currentState.runs / (currentState.legalBalls / 6)).toFixed(2)
      : "0.00";
  const target = inn1State ? inn1State.runs + 1 : 0;
  const runsNeeded =
    activeLiveMatch.currentInnings === 2
      ? Math.max(0, target - currentState.runs)
      : 0;
  const ballsLeft = Math.max(0, maxOvers * 6 - currentState.legalBalls);
  const rrr =
    activeLiveMatch.currentInnings === 2 && ballsLeft > 0
      ? (runsNeeded / (ballsLeft / 6)).toFixed(2)
      : "0.00";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF4D57] opacity-80" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-[#C81D25]" />
          </span>
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#FF6B72]">
              LIVE NOW • Match {padMatchNumber(activeLiveMatch.matchNumber)}
            </p>
            <h2 className="font-display text-xl font-bold uppercase text-[#FAF7F0] sm:text-2xl">
              {batTeam?.name} vs {bowlTeam?.name}
            </h2>
          </div>
        </div>
        <Link
          href="/admin/live-scorer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/15 px-3 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-[#F2C14E]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Scorer Console
        </Link>
      </div>

      {/* Main Broadcast Scoreboard */}
      <section className="glass-card-elevated overflow-hidden rounded-3xl">
        <div className="h-[2px] w-full broadcast-gold-rule" />
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <TeamBadge team={batTeam} size="xl" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#D4A017]">
                  Innings {activeLiveMatch.currentInnings} Batting
                </p>
                <p className="font-display text-2xl font-bold uppercase text-[#FAF7F0]">
                  {batTeam?.name}
                </p>
                <p className="text-xs text-[#FAF7F0]/60">
                  Extras: {currentState.extras} (W:{currentState.wides} NB:{currentState.noBalls} B:{currentState.byes} LB:{currentState.legByes})
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="font-display text-5xl font-bold leading-none tabular-nums text-[#F2C14E] sm:text-6xl">
                {currentState.runs}/{currentState.wickets}
              </p>
              <p className="mt-1 font-display text-sm tabular-nums text-[#FAF7F0]/80">
                {currentState.overs} / {maxOvers}.0 Overs
              </p>
            </div>
          </div>

          {/* CRR / RRR / Target Equation */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/80 px-3 py-2 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/55">CRR</p>
              <p className="font-display text-lg font-bold tabular-nums text-[#FAF7F0]">{crr}</p>
            </div>
            {activeLiveMatch.currentInnings === 2 ? (
              <>
                <div className="rounded-xl border border-[#D4A017]/30 bg-[#081426]/80 px-3 py-2 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">Target</p>
                  <p className="font-display text-lg font-bold tabular-nums text-[#F2C14E]">{target}</p>
                </div>
                <div className="rounded-xl border border-[#4ADE80]/30 bg-[#1E6B3A]/15 px-3 py-2 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]">Need</p>
                  <p className="font-display text-sm font-bold tabular-nums text-[#FAF7F0]">
                    {runsNeeded} off {ballsLeft}b
                  </p>
                </div>
                <div className="rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/80 px-3 py-2 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/55">RRR</p>
                  <p className="font-display text-lg font-bold tabular-nums text-[#FAF7F0]">{rrr}</p>
                </div>
              </>
            ) : (
              <div className="col-span-1 flex items-center justify-center rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/80 px-3 py-2 text-center sm:col-span-3">
                <p className="text-xs font-semibold text-[#FAF7F0]/75">
                  1st Innings in progress • Projected {maxOvers} ov total:{" "}
                  <strong className="text-[#F2C14E]">
                    {currentState.legalBalls > 0
                      ? Math.round((currentState.runs / currentState.legalBalls) * maxOvers * 6)
                      : 0}
                  </strong>
                </p>
              </div>
            )}
          </div>

          {/* Current Over Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="shrink-0 font-display text-xs font-bold uppercase tracking-wider text-[#D4A017]">
              This Over ({currentState.currentOverNumber + 1}):
            </span>
            {currentState.currentOverEvents.map((ev) => (
              <span
                key={ev.id}
                className={`inline-flex h-8 min-w-[32px] shrink-0 items-center justify-center rounded-full px-2 font-display text-xs font-bold ${
                  ev.type === "wicket"
                    ? "bg-[#C81D25] text-[#FAF7F0]"
                    : ev.batRuns === 4 || ev.batRuns === 6
                    ? "bg-[#D4A017] text-[#081426]"
                    : ev.type === "wide" || ev.type === "noball"
                    ? "border border-[#D4A017]/50 bg-[#102542] text-[#F2C14E]"
                    : "bg-[#FAF7F0]/15 text-[#FAF7F0]"
                }`}
              >
                {ev.ballChip}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Active Batters, Partnership & Bowler */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="glass-card rounded-2xl p-4 space-y-3">
          <h3 className="font-display text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017]">
            At The Crease
          </h3>
          {[striker, nonStriker].map((b, i) => (
            <div
              key={`live-b-${i}-${b?.playerId ?? i}`}
              className="flex items-center justify-between rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/70 px-3.5 py-2.5"
            >
              <div>
                <p className="font-bold text-sm text-[#FAF7F0]">
                  {b?.name ?? "—"}
                  {i === 0 ? <span className="ml-1 text-[#F2C14E]">*</span> : null}
                </p>
                <p className="text-[11px] text-[#FAF7F0]/55">
                  4s: {b?.fours ?? 0} • 6s: {b?.sixes ?? 0} • SR: {b?.strikeRate ?? 0}
                </p>
              </div>
              <p className="font-display text-2xl font-bold tabular-nums text-[#F2C14E]">
                {b?.runs ?? 0}
                <span className="ml-1 text-xs font-normal text-[#FAF7F0]/65">
                  ({b?.balls ?? 0})
                </span>
              </p>
            </div>
          ))}
          {currentState.activePartnership && (
            <div className="flex items-center justify-between rounded-xl bg-[#102542]/60 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#FAF7F0]/75">
                <Users className="h-3.5 w-3.5 text-[#D4A017]" />
                Partnership (Wkt #{currentState.activePartnership.wicketNumber})
              </span>
              <span className="font-display font-bold text-[#FAF7F0]">
                {currentState.activePartnership.runs} ({currentState.activePartnership.balls} balls)
              </span>
            </div>
          )}
        </section>

        <section className="glass-card rounded-2xl p-4 space-y-3">
          <h3 className="font-display text-xs font-bold uppercase tracking-[0.1em] text-[#4ADE80]">
            Current Bowler
          </h3>
          <div className="flex items-center justify-between rounded-xl border border-[#4ADE80]/30 bg-[#1E6B3A]/15 px-4 py-3">
            <div>
              <p className="font-bold text-sm text-[#FAF7F0]">
                {currentBowler?.name ??
                  resolvePlayerName(players, currentState.currentBowlerId)}
              </p>
              <p className="text-[11px] text-[#FAF7F0]/65">
                Overs: {currentBowler?.overs ?? "0.0"} • M: {currentBowler?.maidens ?? 0} • Econ: {currentBowler?.economy.toFixed(2) ?? "0.00"}
              </p>
            </div>
            <p className="font-display text-2xl font-bold tabular-nums text-[#4ADE80]">
              {currentBowler ? `${currentBowler.wickets}/${currentBowler.runs}` : "0/0"}
            </p>
          </div>

          <h4 className="pt-1 font-display text-[11px] font-bold uppercase tracking-[0.1em] text-[#D4A017]">
            Live Commentary
          </h4>
          <div className="max-h-52 space-y-2 overflow-y-auto pr-1 text-xs">
            {currentState.commentaryFeed.slice(0, 15).map((ev) => (
              <div
                key={`live-comm-${ev.id}`}
                className="rounded-lg border border-[#FAF7F0]/8 bg-[#081426]/65 px-3 py-2 text-[#FAF7F0]/85"
              >
                {ev.commentary}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Live Analytics Charts */}
      <section className="space-y-4" aria-label="Live Cricket Analytics">
        <div className="grid gap-4 lg:grid-cols-2">
          <ManhattanChart
            inn1Series={inn1Series}
            inn2Series={inn2Series}
            team1={inn1Team}
            team2={inn2Team}
            maxOvers={maxOvers}
          />
          <WormChart
            inn1Series={inn1Series}
            inn2Series={inn2Series}
            team1={inn1Team}
            team2={inn2Team}
            maxOvers={maxOvers}
          />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <DualPartnershipChart
            partnerships={currentState.partnerships}
            events={currentState.events}
            players={players}
            teamName={batTeam?.name}
          />
          <WagonWheelChart events={currentState.events} />
        </div>
      </section>
    </div>
  );
}
