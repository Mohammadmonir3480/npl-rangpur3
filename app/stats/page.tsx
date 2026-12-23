"use client";

import { useMemo, useState } from "react";
import {
  Award,
  Flame,
  Info,
  Search,
  Shield,
  Sparkles,
  Target,
  Trophy,
  X,
} from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { computeTournamentStats } from "@/lib/stats";
import { TeamBadge } from "@/components/TeamBadge";
import { padMatchNumber } from "@/lib/format";

type LeaderboardTab = "batting" | "bowling" | "motm";

export default function StatsPage() {
  const { data, t, lang } = useSeason();
  const [activeTab, setActiveTab] = useState<LeaderboardTab>("batting");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const stats = useMemo(() => computeTournamentStats(data), [data]);

  const orangeCap = stats.topBatters[0];
  const purpleCap = stats.topBowlers[0];

  const normSearch = searchQuery.trim().toLowerCase();

  const filteredBatters = useMemo(
    () =>
      stats.topBatters.filter((b) => {
        if (teamFilter !== "all" && b.team.id !== teamFilter) return false;
        if (
          normSearch &&
          !b.name.toLowerCase().includes(normSearch) &&
          !b.team.name.toLowerCase().includes(normSearch)
        ) {
          return false;
        }
        return true;
      }),
    [stats.topBatters, teamFilter, normSearch]
  );

  const filteredBowlers = useMemo(
    () =>
      stats.topBowlers.filter((bw) => {
        if (teamFilter !== "all" && bw.team.id !== teamFilter) return false;
        if (
          normSearch &&
          !bw.name.toLowerCase().includes(normSearch) &&
          !bw.team.name.toLowerCase().includes(normSearch)
        ) {
          return false;
        }
        return true;
      }),
    [stats.topBowlers, teamFilter, normSearch]
  );

  const filteredMotm = useMemo(
    () =>
      stats.motmLeaders.filter((m) => {
        if (teamFilter !== "all" && m.team.id !== teamFilter) return false;
        if (
          normSearch &&
          !m.player.toLowerCase().includes(normSearch) &&
          !m.team.name.toLowerCase().includes(normSearch)
        ) {
          return false;
        }
        return true;
      }),
    [stats.motmLeaders, teamFilter, normSearch]
  );

  const leaderTabs: { id: LeaderboardTab; label: string; count: number; icon: typeof Flame }[] = [
    {
      id: "batting",
      label: "All Batters — Total Runs",
      count: stats.topBatters.length,
      icon: Flame,
    },
    {
      id: "bowling",
      label: "All Bowlers — Total Wickets",
      count: stats.topBowlers.length,
      icon: Target,
    },
    {
      id: "motm",
      label: "Man of the Match",
      count: stats.motmLeaders.length,
      icon: Award,
    },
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
        <p className="text-xs text-[#FAF7F0]/65">
          Every player&apos;s cumulative Total Runs &amp; Total Wickets across all completed matches
        </p>
      </div>

      {/* Orange Cap & Purple Cap Spotlight Cards */}
      {(orangeCap || purpleCap) && (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {orangeCap && (
            <div className="glass-card-elevated relative overflow-hidden rounded-2xl border-[#F57C00]/45 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F57C00]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#FFB74D]">
                    <Flame className="h-3.5 w-3.5" />
                    Orange Cap • Top Scorer
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    <TeamBadge team={orangeCap.team} size="md" />
                    <div className="min-w-0">
                      <p className="font-display text-xl font-extrabold leading-tight text-[#FAF7F0]">
                        {orangeCap.name}
                      </p>
                      <p className="text-[11px] leading-snug text-[#FAF7F0]/65">
                        {orangeCap.team.name}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display text-4xl font-bold leading-none tabular-nums text-[#F2C14E]">
                    {orangeCap.runs}
                  </p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/60">
                    Runs • {orangeCap.innings} inn
                  </p>
                  <p className="text-[10px] text-[#FAF7F0]/50">
                    HS {orangeCap.highestScore}
                    {orangeCap.highestNotOut ? "*" : ""}
                  </p>
                </div>
              </div>
            </div>
          )}

          {purpleCap && (
            <div className="glass-card-elevated relative overflow-hidden rounded-2xl border-[#4ADE80]/35 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#1E6B3A]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#4ADE80]">
                    <Target className="h-3.5 w-3.5" />
                    Purple Cap • Top Wicket Taker
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    <TeamBadge team={purpleCap.team} size="md" />
                    <div className="min-w-0">
                      <p className="font-display text-xl font-extrabold leading-tight text-[#FAF7F0]">
                        {purpleCap.name}
                      </p>
                      <p className="text-[11px] leading-snug text-[#FAF7F0]/65">
                        {purpleCap.team.name}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display text-4xl font-bold leading-none tabular-nums text-[#4ADE80]">
                    {purpleCap.wickets}
                  </p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/60">
                    Wkts • {purpleCap.innings} inn
                  </p>
                  <p className="text-[10px] text-[#FAF7F0]/50">
                    Best{" "}
                    {purpleCap.bestRuns !== undefined
                      ? `${purpleCap.bestWickets}/${purpleCap.bestRuns}`
                      : purpleCap.bestWickets}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Category Tabs */}
      <div
        className="glass-card grid grid-cols-1 gap-1.5 rounded-2xl p-1.5 sm:grid-cols-3"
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
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-center transition-all ${
                active
                  ? "bg-[#D4A017] text-[#081426] shadow-md"
                  : "text-[#FAF7F0]/75 hover:bg-[#FAF7F0]/5 hover:text-[#FAF7F0]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="font-display text-xs font-bold uppercase tracking-[0.06em]">
                {tab.label}
              </span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  active
                    ? "bg-[#081426]/20 text-[#081426]"
                    : "bg-[#FAF7F0]/10 text-[#FAF7F0]/70"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Team Filter Chips + Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                {team.name.replace("Nourish ", "")}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FAF7F0]/45" />
          <input
            type="text"
            id="stats-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search player or team..."
            className="w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426]/90 py-2 pl-9 pr-8 text-xs text-[#FAF7F0] placeholder:text-[#FAF7F0]/40 focus:border-[#D4A017] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#FAF7F0]/50 hover:text-[#FAF7F0]"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Complete Player Stats Table */}
      <section className="glass-card overflow-hidden rounded-2xl">
        {activeTab === "batting" && (
          <div>
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#F57C00]" />
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.09em] text-[#FAF7F0]">
                  All Batters — Total Runs ({filteredBatters.length})
                </h3>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/55">
                Swipe table on mobile
              </span>
            </div>

            {filteredBatters.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#FAF7F0]/10 bg-[#081426]/50 font-display text-[11px] uppercase tracking-[0.08em] text-[#FAF7F0]/60">
                      <th className="w-10 py-2.5 pl-4 text-center">#</th>
                      <th className="py-2.5 pr-3">Player</th>
                      <th className="py-2.5 pr-3">Team</th>
                      <th className="py-2.5 text-center">Inn</th>
                      <th className="py-2.5 text-center">NO</th>
                      <th className="py-2.5 text-center">4s</th>
                      <th className="py-2.5 text-center">HS</th>
                      <th className="py-2.5 pr-5 text-right text-[#F2C14E]">
                        Total Runs
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FAF7F0]/8 text-sm">
                    {filteredBatters.map((batter, idx) => {
                      const isLeader =
                        idx === 0 && teamFilter === "all" && !normSearch;
                      return (
                        <tr
                          key={batter.key}
                          className={
                            isLeader
                              ? "bg-[#D4A017]/10"
                              : "hover:bg-[#FAF7F0]/[0.03]"
                          }
                        >
                          <td className="py-3 pl-4 text-center">
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded font-display text-xs font-bold tabular-nums ${
                                isLeader
                                  ? "bg-[#D4A017] text-[#081426]"
                                  : "bg-[#FAF7F0]/10 text-[#FAF7F0]/75"
                              }`}
                            >
                              {idx + 1}
                            </span>
                          </td>
                          <td className="whitespace-nowrap py-3 pr-3 font-bold text-[#FAF7F0]">
                            <div className="flex items-center gap-2">
                              <TeamBadge team={batter.team} size="xs" />
                              <span>{batter.name}</span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap py-3 pr-3 text-xs text-[#FAF7F0]/70">
                            {batter.team.name}
                          </td>
                          <td className="py-3 text-center font-display text-xs tabular-nums text-[#FAF7F0]/80">
                            {batter.innings}
                          </td>
                          <td className="py-3 text-center font-display text-xs tabular-nums text-[#FAF7F0]/70">
                            {batter.notOuts}
                          </td>
                          <td className="py-3 text-center font-display text-xs tabular-nums text-[#FAF7F0]/80">
                            {batter.fours}
                          </td>
                          <td className="py-3 text-center font-display text-xs font-semibold tabular-nums text-[#FAF7F0]">
                            {batter.highestScore}
                            {batter.highestNotOut ? "*" : ""}
                          </td>
                          <td className="py-3 pr-5 text-right font-display text-lg font-bold tabular-nums text-[#F2C14E]">
                            {batter.runs}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-4 py-6 text-center text-xs text-[#FAF7F0]/55">
                No matching batting entries found.
              </p>
            )}
          </div>
        )}

        {activeTab === "bowling" && (
          <div>
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-[#4ADE80]" />
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.09em] text-[#FAF7F0]">
                  All Bowlers — Total Wickets ({filteredBowlers.length})
                </h3>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/55">
                Swipe table on mobile
              </span>
            </div>

            {filteredBowlers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#FAF7F0]/10 bg-[#081426]/50 font-display text-[11px] uppercase tracking-[0.08em] text-[#FAF7F0]/60">
                      <th className="w-10 py-2.5 pl-4 text-center">#</th>
                      <th className="py-2.5 pr-3">Player</th>
                      <th className="py-2.5 pr-3">Team</th>
                      <th className="py-2.5 text-center">Inn</th>
                      <th className="py-2.5 text-center">Overs</th>
                      <th className="py-2.5 text-center">M</th>
                      <th className="py-2.5 text-center">Runs</th>
                      <th className="py-2.5 text-center">Econ</th>
                      <th className="py-2.5 text-center">Best</th>
                      <th className="py-2.5 pr-5 text-right text-[#4ADE80]">
                        Total Wkts
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FAF7F0]/8 text-sm">
                    {filteredBowlers.map((bowler, idx) => {
                      const isLeader =
                        idx === 0 && teamFilter === "all" && !normSearch;
                      return (
                        <tr
                          key={bowler.key}
                          className={
                            isLeader
                              ? "bg-[#1E6B3A]/18"
                              : "hover:bg-[#FAF7F0]/[0.03]"
                          }
                        >
                          <td className="py-3 pl-4 text-center">
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded font-display text-xs font-bold tabular-nums ${
                                isLeader
                                  ? "bg-[#D4A017] text-[#081426]"
                                  : "bg-[#FAF7F0]/10 text-[#FAF7F0]/75"
                              }`}
                            >
                              {idx + 1}
                            </span>
                          </td>
                          <td className="whitespace-nowrap py-3 pr-3 font-bold text-[#FAF7F0]">
                            <div className="flex items-center gap-2">
                              <TeamBadge team={bowler.team} size="xs" />
                              <span>{bowler.name}</span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap py-3 pr-3 text-xs text-[#FAF7F0]/70">
                            {bowler.team.name}
                          </td>
                          <td className="py-3 text-center font-display text-xs tabular-nums text-[#FAF7F0]/80">
                            {bowler.innings}
                          </td>
                          <td className="py-3 text-center font-display text-xs tabular-nums text-[#FAF7F0]/75">
                            {bowler.hasOversData ? bowler.oversBowled : "—"}
                          </td>
                          <td className="py-3 text-center font-display text-xs tabular-nums text-[#FAF7F0]/75">
                            {bowler.maidens}
                          </td>
                          <td className="py-3 text-center font-display text-xs tabular-nums text-[#FAF7F0]/75">
                            {bowler.hasRunsData ? bowler.runsConceded : "—"}
                          </td>
                          <td className="py-3 text-center font-display text-xs tabular-nums text-[#FAF7F0]/75">
                            {bowler.economy !== null
                              ? bowler.economy.toFixed(2)
                              : "—"}
                          </td>
                          <td className="py-3 text-center font-display text-xs font-semibold tabular-nums text-[#FAF7F0]">
                            {bowler.bestRuns !== undefined
                              ? `${bowler.bestWickets}/${bowler.bestRuns}`
                              : `${bowler.bestWickets} wkt`}
                          </td>
                          <td className="py-3 pr-5 text-right font-display text-lg font-bold tabular-nums text-[#4ADE80]">
                            {bowler.wickets}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-4 py-6 text-center text-xs text-[#FAF7F0]/55">
                No matching bowling entries found.
              </p>
            )}
          </div>
        )}

        {activeTab === "motm" && (
          <div>
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#F2C14E]" />
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.09em] text-[#FAF7F0]">
                  Man of the Match Winners
                </h3>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/55">
                {t.stats.awards}
              </span>
            </div>

            {filteredMotm.length > 0 ? (
              <div className="divide-y divide-[#FAF7F0]/8">
                {filteredMotm.map((leader, idx) => {
                  const isLeader =
                    idx === 0 && teamFilter === "all" && !normSearch;
                  return (
                    <div
                      key={leader.key}
                      className={`flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 ${
                        isLeader
                          ? "bg-[#D4A017]/10"
                          : "hover:bg-[#FAF7F0]/[0.03]"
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
                          <p className="truncate text-sm">
                            <span className="bg-gradient-to-r from-[#FFD700] via-[#FF7A00] to-[#00E5FF] bg-clip-text font-extrabold text-transparent drop-shadow-[0_1px_5px_rgba(255,180,0,0.22)]">
                              {leader.player}
                            </span>
                            <span className="ml-2 text-[11px] font-medium text-[#FAF7F0]/60">
                              {leader.team.name}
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
                No Man of the Match winners match your filter.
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
                {records.highestIndividual.player} ({records.highestIndividual.team.name})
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
                {records.bestBowling.player} ({records.bestBowling.team.name})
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
                {records.highestTotal.team.name} ({records.highestTotal.overs} ov)
              </p>
              <p className="text-[11px] text-[#FAF7F0]/55">
                vs {records.highestTotal.opponent.name} • Match {padMatchNumber(records.highestTotal.matchNumber)}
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
                {records.lowestTotal.team.name} ({records.lowestTotal.overs} ov)
              </p>
              <p className="text-[11px] text-[#FAF7F0]/55">
                vs {records.lowestTotal.opponent.name} • Match {padMatchNumber(records.lowestTotal.matchNumber)}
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
