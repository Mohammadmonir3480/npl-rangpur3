"use client";

import { useMemo, useState } from "react";
import { Award, Flame, Info, Shield, Sparkles, Target, Trophy } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { computeTournamentStats } from "@/lib/stats";
import { TeamBadge } from "@/components/TeamBadge";
import { padMatchNumber } from "@/lib/format";

type LeaderboardTab = "batting" | "bowling" | "motm";

export default function StatsPage() {
  const { data, t, lang } = useSeason();
  const [activeTab, setActiveTab] = useState<LeaderboardTab>("batting");
  const [teamFilter, setTeamFilter] = useState<string>("all");

  const stats = useMemo(() => computeTournamentStats(data), [data]);

  const filteredBatters = useMemo(
    () =>
      teamFilter === "all"
        ? stats.topBatters
        : stats.topBatters.filter((b) => b.team.id === teamFilter),
    [stats.topBatters, teamFilter]
  );

  const filteredBowlers = useMemo(
    () =>
      teamFilter === "all"
        ? stats.topBowlers
        : stats.topBowlers.filter((b) => b.team.id === teamFilter),
    [stats.topBowlers, teamFilter]
  );

  const filteredMotm = useMemo(
    () =>
      teamFilter === "all"
        ? stats.motmLeaders
        : stats.motmLeaders.filter((m) => m.team.id === teamFilter),
    [stats.motmLeaders, teamFilter]
  );

  const leaderTabs: { id: LeaderboardTab; label: string; icon: typeof Flame }[] = [
    { id: "batting", label: t.stats.orangeCap, icon: Flame },
    { id: "bowling", label: t.stats.purpleCap, icon: Target },
    { id: "motm", label: t.stats.motm, icon: Award },
  ];

  const { records } = stats;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
          {data.season.label} • {t.stats.eyebrow}
        </p>
        <h2
          className={`font-bold uppercase tracking-wide text-[#FAF7F0] ${
            lang === "bn"
              ? "font-bn text-2xl sm:text-3xl"
              : "font-display text-2xl sm:text-3xl"
          }`}
        >
          {t.stats.title}
        </h2>
        <p className="text-xs text-[#FAF7F0]/65">{t.stats.subtitle}</p>
      </div>

      {/* Category Tabs */}
      <div
        className="glass-card grid grid-cols-3 gap-1.5 rounded-2xl p-1.5"
        role="tablist"
        aria-label="Leaderboard categories"
      >
        {leaderTabs.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              id={`stats-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-center transition-all sm:flex-row sm:gap-2 ${
                active
                  ? "bg-[#D4A017] text-[#081426] shadow-md"
                  : "text-[#FAF7F0]/70 hover:bg-[#FAF7F0]/5 hover:text-[#FAF7F0]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span
                className={`text-[11px] font-bold uppercase tracking-[0.05em] sm:text-xs ${
                  lang === "bn" ? "font-bn tracking-normal" : "font-display"
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Team Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setTeamFilter("all")}
          className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
            teamFilter === "all"
              ? "border-[#D4A017] bg-[#D4A017]/20 text-[#F2C14E]"
              : "border-[#FAF7F0]/15 bg-[#081426]/65 text-[#FAF7F0]/70 hover:text-[#FAF7F0]"
          }`}
        >
          {t.stats.allTeams}
        </button>
        {data.teams.map((team) => {
          const active = teamFilter === team.id;
          return (
            <button
              key={team.id}
              type="button"
              onClick={() => setTeamFilter(team.id)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
                active
                  ? "border-[#D4A017] bg-[#D4A017]/20 text-[#F2C14E]"
                  : "border-[#FAF7F0]/15 bg-[#081426]/65 text-[#FAF7F0]/70 hover:text-[#FAF7F0]"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: team.colors.primary }}
              />
              {team.shortName}
            </button>
          );
        })}
      </div>

      {/* Active Leaderboard Table */}
      <section className="glass-card overflow-hidden rounded-2xl">
        {activeTab === "batting" && (
          <div>
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/60 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#F57C00]" />
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.09em] text-[#FAF7F0]">
                  {t.stats.orangeCap}
                </h3>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/55">
                Inn • HS • {t.stats.runs}
              </span>
            </div>

            {filteredBatters.length > 0 ? (
              <div className="divide-y divide-[#FAF7F0]/8">
                {filteredBatters.map((batter, idx) => {
                  const isLeader = idx === 0 && teamFilter === "all";
                  return (
                    <div
                      key={batter.key}
                      className={`grid grid-cols-[32px_1fr_42px_58px_56px] items-center gap-2 px-4 py-3 sm:px-5 ${
                        isLeader ? "bg-[#D4A017]/10" : "hover:bg-[#FAF7F0]/[0.03]"
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded font-display text-xs font-bold tabular-nums ${
                          isLeader
                            ? "bg-[#D4A017] text-[#081426]"
                            : "bg-[#FAF7F0]/10 text-[#FAF7F0]/75"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="flex min-w-0 items-center gap-2.5">
                        <TeamBadge team={batter.team} size="xs" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#FAF7F0]">
                            {batter.name}
                          </p>
                          <p className="truncate text-[11px] text-[#FAF7F0]/55">
                            {batter.team.shortName}
                            {batter.fifties > 0 ? ` • ${batter.fifties}× 50` : ""}
                            {batter.notOuts > 0 ? ` • ${batter.notOuts} NO` : ""}
                          </p>
                        </div>
                      </div>
                      <span className="text-right font-display text-xs tabular-nums text-[#FAF7F0]/65">
                        {batter.innings}
                      </span>
                      <span className="text-right font-display text-xs font-semibold tabular-nums text-[#FAF7F0]/80">
                        {batter.highestScore}
                        {batter.highestNotOut ? "*" : ""}
                      </span>
                      <span className="text-right font-display text-lg font-bold tabular-nums text-[#F2C14E]">
                        {batter.runs}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="px-4 py-6 text-center text-xs text-[#FAF7F0]/55">
                No batting entries recorded yet for this selection.
              </p>
            )}
          </div>
        )}

        {activeTab === "bowling" && (
          <div>
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/60 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-[#4ADE80]" />
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.09em] text-[#FAF7F0]">
                  {t.stats.purpleCap}
                </h3>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/55">
                M • Best • {t.stats.wickets}
              </span>
            </div>

            {filteredBowlers.length > 0 ? (
              <div className="divide-y divide-[#FAF7F0]/8">
                {filteredBowlers.map((bowler, idx) => {
                  const isLeader = idx === 0 && teamFilter === "all";
                  return (
                    <div
                      key={bowler.key}
                      className={`grid grid-cols-[32px_1fr_42px_62px_56px] items-center gap-2 px-4 py-3 sm:px-5 ${
                        isLeader ? "bg-[#1E6B3A]/18" : "hover:bg-[#FAF7F0]/[0.03]"
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded font-display text-xs font-bold tabular-nums ${
                          isLeader
                            ? "bg-[#D4A017] text-[#081426]"
                            : "bg-[#FAF7F0]/10 text-[#FAF7F0]/75"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="flex min-w-0 items-center gap-2.5">
                        <TeamBadge team={bowler.team} size="xs" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#FAF7F0]">
                            {bowler.name}
                          </p>
                          <p className="truncate text-[11px] text-[#FAF7F0]/55">
                            {bowler.team.shortName} • {bowler.innings} inn
                            {bowler.hasRunsData ? ` • ${bowler.runsConceded} runs` : ""}
                          </p>
                        </div>
                      </div>
                      <span className="text-right font-display text-xs tabular-nums text-[#FAF7F0]/65">
                        {bowler.maidens}M
                      </span>
                      <span className="text-right font-display text-xs font-semibold tabular-nums text-[#FAF7F0]/80">
                        {bowler.bestRuns !== undefined
                          ? `${bowler.bestWickets}/${bowler.bestRuns}`
                          : `${bowler.bestWickets} wkt`}
                      </span>
                      <span className="text-right font-display text-lg font-bold tabular-nums text-[#4ADE80]">
                        {bowler.wickets}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="px-4 py-6 text-center text-xs text-[#FAF7F0]/55">
                No bowling entries recorded yet for this selection.
              </p>
            )}
          </div>
        )}

        {activeTab === "motm" && (
          <div>
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/60 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#F2C14E]" />
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.09em] text-[#FAF7F0]">
                  {t.stats.motm}
                </h3>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/55">
                {t.stats.awards}
              </span>
            </div>

            {filteredMotm.length > 0 ? (
              <div className="divide-y divide-[#FAF7F0]/8">
                {filteredMotm.map((leader, idx) => {
                  const isLeader = idx === 0 && teamFilter === "all";
                  return (
                    <div
                      key={leader.key}
                      className={`flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 ${
                        isLeader ? "bg-[#D4A017]/10" : "hover:bg-[#FAF7F0]/[0.03]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded font-display text-xs font-bold tabular-nums ${
                            isLeader
                              ? "bg-[#D4A017] text-[#081426]"
                              : "bg-[#FAF7F0]/10 text-[#FAF7F0]/75"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <TeamBadge team={leader.team} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#FAF7F0]">
                            {leader.player}
                            <span className="ml-2 text-[11px] font-medium text-[#FAF7F0]/55">
                              {leader.team.shortName}
                            </span>
                          </p>
                          <p className="truncate text-[11px] text-[#FAF7F0]/65">
                            {leader.performances.join(" • ")}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#D4A017]/40 bg-[#D4A017]/15 px-2.5 py-1">
                        <Trophy className="h-3.5 w-3.5 text-[#F2C14E]" />
                        <span className="font-display text-base font-bold tabular-nums text-[#F2C14E]">
                          {leader.awards}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="px-4 py-6 text-center text-xs text-[#FAF7F0]/55">
                No MOTM awards recorded yet for this selection.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Tournament Records Grid */}
      <section className="space-y-3" aria-label="Tournament records">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#D4A017]" />
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
            {t.stats.records}
          </h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {records.highestIndividual && (
            <div className="glass-card rounded-2xl p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#D4A017]">
                Highest Individual Score
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#F2C14E]">
                {records.highestIndividual.runs}
                {records.highestIndividual.notOut ? "*" : ""}
              </p>
              <p className="text-xs font-semibold text-[#FAF7F0]">
                {records.highestIndividual.player} ({records.highestIndividual.team.shortName})
              </p>
              <p className="text-[11px] text-[#FAF7F0]/55">
                Match {padMatchNumber(records.highestIndividual.matchNumber)}
              </p>
            </div>
          )}

          {records.bestBowling && (
            <div className="glass-card rounded-2xl p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#4ADE80]">
                Best Bowling Figures
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#4ADE80]">
                {records.bestBowling.runs !== undefined
                  ? `${records.bestBowling.wickets}/${records.bestBowling.runs}`
                  : `${records.bestBowling.wickets} wkts`}
              </p>
              <p className="text-xs font-semibold text-[#FAF7F0]">
                {records.bestBowling.player} ({records.bestBowling.team.shortName})
                {records.bestBowling.overs ? ` • ${records.bestBowling.overs} ov` : ""}
              </p>
              <p className="text-[11px] text-[#FAF7F0]/55">
                Match {padMatchNumber(records.bestBowling.matchNumber)}
              </p>
            </div>
          )}

          {records.highestTotal && (
            <div className="glass-card rounded-2xl p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#D4A017]">
                Highest Team Total
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#FAF7F0]">
                {records.highestTotal.score}
              </p>
              <p className="text-xs font-semibold text-[#FAF7F0]">
                {records.highestTotal.team.name.replace("Nourish ", "")} ({records.highestTotal.overs} ov)
              </p>
              <p className="text-[11px] text-[#FAF7F0]/55">
                vs {records.highestTotal.opponent.shortName} • Match {padMatchNumber(records.highestTotal.matchNumber)}
              </p>
            </div>
          )}

          {records.biggestRunWin && (
            <div className="glass-card rounded-2xl p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#D4A017]">
                Biggest Victory (Runs)
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#FAF7F0]">
                {records.biggestRunWin.margin} Runs
              </p>
              <p className="text-xs font-semibold text-[#FAF7F0]">
                {records.biggestRunWin.team.name}
              </p>
              <p className="text-[11px] text-[#FAF7F0]/55">
                Match {padMatchNumber(records.biggestRunWin.matchNumber)}
              </p>
            </div>
          )}

          {records.lowestTotal && (
            <div className="glass-card rounded-2xl p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#F87171]">
                Lowest Team Total
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#FAF7F0]">
                {records.lowestTotal.score}
              </p>
              <p className="text-xs font-semibold text-[#FAF7F0]">
                {records.lowestTotal.team.name.replace("Nourish ", "")} ({records.lowestTotal.overs} ov)
              </p>
              <p className="text-[11px] text-[#FAF7F0]/55">
                vs {records.lowestTotal.opponent.shortName} • Match {padMatchNumber(records.lowestTotal.matchNumber)}
              </p>
            </div>
          )}

          <div className="glass-card flex flex-col justify-between rounded-2xl p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#D4A017]">
              <Shield className="h-3.5 w-3.5" />
              Season Rule
            </div>
            <p className="mt-1 font-display text-lg font-bold text-[#FAF7F0]">
              {data.season.oversPerInnings} Overs / Innings
            </p>
            <p className="text-[11px] text-[#FAF7F0]/60">
              {data.teams.length} Teams • Top {data.season.topQualifiers} Playoff Zone
            </p>
          </div>
        </div>
      </section>

      <div className="glass-card flex items-start gap-2.5 rounded-2xl p-3.5 text-xs text-[#FAF7F0]/65">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A017]" />
        <p>{t.stats.partialNote}</p>
      </div>
    </div>
  );
}
