"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Crown,
  Flame,
  Hand,
  Star,
  Target,
  Trophy,
} from "lucide-react";
import { useSeason } from "./SeasonProvider";
import { TeamBadge } from "./TeamBadge";
import { buildPlayerProfile } from "@/lib/playerProfileEngine";
import { formatMatchDate, padMatchNumber } from "@/lib/format";

interface PlayerProfileViewProps {
  playerId: string;
}

export function PlayerProfileView({ playerId }: PlayerProfileViewProps) {
  const { data } = useSeason();
  const profile = useMemo(
    () => buildPlayerProfile(data, playerId),
    [data, playerId]
  );

  if (!profile) {
    return (
      <div className="glass-card mx-auto max-w-lg space-y-4 rounded-3xl p-8 text-center">
        <p className="font-display text-xl font-bold uppercase text-[#FAF7F0]">
          Player Not Found
        </p>
        <p className="text-xs text-[#FAF7F0]/65">
          No player matches ID <code className="text-[#F2C14E]">{playerId}</code>.
        </p>
        <Link
          href="/players"
          className="inline-flex items-center gap-2 rounded-xl bg-[#D4A017] px-4 py-2 font-display text-xs font-bold uppercase text-[#081426]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Players
        </Link>
      </div>
    );
  }

  const { player, team, mvpRank, mvpRow, batting, bowling, fielding, motmAwards, matchLog } =
    profile;

  const initials = player.fullName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link
          href="/players"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-1.5 text-xs font-semibold text-[#FAF7F0]/80 hover:border-[#D4A017]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Players
        </Link>
      </div>

      {/* Player Header Hero Card */}
      <section className="glass-card-elevated relative overflow-hidden rounded-3xl">
        <div
          className="h-2 w-full"
          style={{
            background: `linear-gradient(90deg, ${team.colors.primary}, ${team.colors.secondary}, #D4A017)`,
          }}
        />
        <div
          className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7"
          style={{
            background: `linear-gradient(135deg, ${team.colors.primary}22 0%, rgba(8,20,38,0.5) 60%)`,
          }}
        >
          {/* Avatar */}
          <div
            className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-2 border-[#D4A017]/60 shadow-xl sm:h-28 sm:w-28"
            style={{
              background: `linear-gradient(145deg, ${team.colors.primary}, ${team.colors.secondary})`,
            }}
          >
            {player.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={player.photoUrl}
                alt={player.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="text-center">
                <span className="block font-display text-3xl font-bold text-[#FAF7F0]">
                  {initials}
                </span>
                {player.jerseyNumber !== undefined && (
                  <span className="font-mono text-xs font-bold text-[#F2C14E]">
                    #{player.jerseyNumber}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-4xl">
                {player.fullName}
              </h2>
              {player.isCaptain && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#D4A017] px-2.5 py-1 font-display text-xs font-bold text-[#081426]">
                  <Crown className="h-3.5 w-3.5" /> CAPTAIN
                </span>
              )}
              {player.jerseyNumber !== undefined && (
                <span className="rounded-lg border border-[#FAF7F0]/20 bg-[#081426]/80 px-2 py-0.5 font-mono text-xs font-bold text-[#F2C14E]">
                  #{player.jerseyNumber}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#FAF7F0]/80">
              <TeamBadge team={team} size="sm" />
              <span className="font-bold text-[#FAF7F0]">{team.name}</span>
              <span className="text-[#FAF7F0]/30">•</span>
              <span className="rounded-md bg-[#102542] px-2 py-0.5 text-xs font-semibold text-[#D4A017]">
                {player.role}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#FAF7F0]/65">
              <span>Batting: <strong className="text-[#FAF7F0]">{player.battingStyle ?? "Not set"}</strong></span>
              <span>•</span>
              <span>Bowling: <strong className="text-[#FAF7F0]">{player.bowlingStyle ?? "Not set"}</strong></span>
              <span>•</span>
              <span className="font-mono text-[11px] text-[#FAF7F0]/45">{player.playerId}</span>
            </div>
          </div>

          {/* Current NPL MVP Rank Badge */}
          <div className="flex shrink-0 flex-row gap-3 sm:flex-col sm:items-end">
            <div className="rounded-2xl border border-[#D4A017]/50 bg-[#081426]/90 px-4 py-3 text-center">
              <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
                <Star className="h-3 w-3" /> NPL MVP Rank
              </p>
              <p className="mt-0.5 font-display text-3xl font-bold leading-none text-[#F2C14E]">
                {mvpRank ? `#${mvpRank}` : "—"}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#FAF7F0]/70">
                {mvpRow?.totalMvpPts ?? 0} Pts
              </p>
            </div>
            {motmAwards > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/15 px-3 py-1.5 text-xs font-bold">
                <Trophy className="h-4 w-4 text-[#F2C14E]" />
                <span className="bg-gradient-to-r from-[#FFD700] via-[#FF7A00] to-[#00E5FF] bg-clip-text font-extrabold text-transparent">
                  {motmAwards}× Man of the Match
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3 Career Stat Cards: Batting / Bowling / Fielding */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Batting */}
        <section className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.08em] text-[#FFB74D]">
            <Flame className="h-4 w-4" />
            Batting Statistics
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-center">
            {[
              { label: "Matches", value: batting.matches },
              { label: "Innings", value: batting.innings },
              { label: "Total Runs", value: batting.runs, accent: "text-[#F2C14E]" },
              { label: "High Score", value: `${batting.highestScore}${batting.highestNotOut ? "*" : ""}` },
              { label: "Average", value: batting.average !== null ? batting.average.toFixed(2) : "—" },
              { label: "Strike Rate", value: batting.strikeRate !== null ? batting.strikeRate.toFixed(1) : "—" },
              { label: "Fours (4s)", value: batting.fours },
              { label: "Sixes (6s)", value: batting.sixes },
              { label: "Fifties (50s)", value: batting.fifties },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-[#081426]/70 px-2 py-2.5">
                <p className="text-[10px] font-semibold uppercase text-[#FAF7F0]/50">
                  {s.label}
                </p>
                <p className={`mt-0.5 font-display text-lg font-bold tabular-nums ${s.accent ?? "text-[#FAF7F0]"}`}>
                  {s.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bowling */}
        <section className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.08em] text-[#4ADE80]">
            <Target className="h-4 w-4" />
            Bowling Statistics
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-center">
            {[
              { label: "Total Wickets", value: bowling.wickets, accent: "text-[#4ADE80]" },
              {
                label: "Best Bowling",
                value:
                  bowling.bestWickets >= 0
                    ? bowling.bestRuns !== undefined
                      ? `${bowling.bestWickets}/${bowling.bestRuns}`
                      : `${bowling.bestWickets} wkt`
                    : "—",
              },
              { label: "Economy Rate", value: bowling.economy !== null ? bowling.economy.toFixed(2) : "—" },
              { label: "Bowling Avg", value: bowling.average !== null ? bowling.average.toFixed(2) : "—" },
              { label: "Maidens", value: bowling.maidens },
              { label: "Total Overs", value: bowling.hasOversData ? bowling.oversBowled : "—" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-[#081426]/70 px-2 py-3">
                <p className="text-[10px] font-semibold uppercase text-[#FAF7F0]/50">
                  {s.label}
                </p>
                <p className={`mt-0.5 font-display text-xl font-bold tabular-nums ${s.accent ?? "text-[#FAF7F0]"}`}>
                  {s.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Fielding */}
        <section className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.08em] text-[#38BDF8]">
            <Hand className="h-4 w-4" />
            Fielding Statistics
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-center">
            {[
              { label: "Catches", value: fielding.catches },
              { label: "Run Outs", value: fielding.runOuts },
              { label: "Stumpings", value: fielding.stumpings },
              { label: "Total Dismissals", value: fielding.totalDismissals, accent: "text-[#38BDF8]" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-[#081426]/70 px-2 py-4">
                <p className="text-[10px] font-semibold uppercase text-[#FAF7F0]/50">
                  {s.label}
                </p>
                <p className={`mt-0.5 font-display text-2xl font-bold tabular-nums ${s.accent ?? "text-[#FAF7F0]"}`}>
                  {s.value}
                </p>
              </div>
            ))}
          </div>
          {mvpRow && (
            <div className="mt-3 rounded-xl border border-[#D4A017]/25 bg-[#081426]/65 px-3 py-2 text-[11px] text-[#FAF7F0]/75">
              MVP Breakdown: <strong className="text-[#F2C14E]">{mvpRow.battingPts}</strong> Bat +{" "}
              <strong className="text-[#4ADE80]">{mvpRow.bowlingPts}</strong> Bowl +{" "}
              <strong className="text-[#38BDF8]">{mvpRow.fieldingPts}</strong> Field +{" "}
              <strong className="text-[#FFB74D]">{mvpRow.motmBonus}</strong> Man of the Match ={" "}
              <strong className="text-[#FAF7F0]">{mvpRow.totalMvpPts} Pts</strong>
            </div>
          )}
        </section>
      </div>

      {/* Match-by-Match Form Log */}
      <section className="glass-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3 sm:px-5">
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
            Match-by-Match Form Log ({matchLog.length})
          </h3>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4A017]">
            Tap match for Match Center
          </span>
        </div>

        {matchLog.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-[#FAF7F0]/55">
            No individual match entries recorded yet for {player.fullName}.
          </p>
        ) : (
          <div className="divide-y divide-[#FAF7F0]/8">
            {matchLog.map((entry) => (
              <Link
                key={entry.matchId}
                href={`/matches/${entry.matchNumber}`}
                className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-[#FAF7F0]/[0.04] sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex items-center gap-3">
                  <TeamBadge team={entry.opponent} size="sm" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold uppercase text-[#FAF7F0]">
                        Match {padMatchNumber(entry.matchNumber)} vs {entry.opponent.name}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          entry.didWin
                            ? "bg-[#1E6B3A]/40 text-[#4ADE80]"
                            : "bg-[#C81D25]/30 text-[#FCA5A5]"
                        }`}
                      >
                        {entry.didWin ? "WIN" : "LOSS"}
                      </span>
                      {entry.isMotm && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#D4A017]/50 bg-[#D4A017]/15 px-1.5 py-0.5 text-[10px] font-bold">
                          <Award className="h-3 w-3 text-[#F2C14E]" />
                          <span className="bg-gradient-to-r from-[#FFD700] via-[#FF7A00] to-[#00E5FF] bg-clip-text font-extrabold text-transparent">
                            Man of the Match
                          </span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#FAF7F0]/55">
                      {formatMatchDate(entry.date)} • {entry.leg} • {entry.resultSummary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs sm:justify-end">
                  {entry.batting && (
                    <span className="rounded-lg bg-[#081426]/80 px-2.5 py-1 font-display font-bold text-[#F2C14E]">
                      Bat: {entry.batting.runs}
                      {entry.batting.notOut ? "*" : ""}
                      {entry.batting.fours > 0 ? ` (${entry.batting.fours}×4)` : ""}
                    </span>
                  )}
                  {entry.bowling && (
                    <span className="rounded-lg bg-[#081426]/80 px-2.5 py-1 font-display font-bold text-[#4ADE80]">
                      Bowl:{" "}
                      {entry.bowling.runs !== undefined
                        ? `${entry.bowling.wickets}/${entry.bowling.runs}`
                        : `${entry.bowling.wickets}w`}
                      {entry.bowling.overs ? ` (${entry.bowling.overs})` : ""}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[#D4A017]/40 bg-[#D4A017]/12 px-2.5 py-1 font-display font-bold text-[#FAF7F0]">
                    <Star className="h-3 w-3 text-[#D4A017]" />
                    +{entry.mvpPointsEarned} MVP
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
