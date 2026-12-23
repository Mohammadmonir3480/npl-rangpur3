"use client";

import { useMemo, useState } from "react";
import {
  Award,
  Flame,
  Hand,
  Info,
  Search,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { computeAdvancedStats } from "@/lib/statsEngine";
import { TeamBadge } from "@/components/TeamBadge";
import { PlayerLink } from "@/components/PlayerLink";
import { padMatchNumber } from "@/lib/format";

type StatsTab = "mvp" | "batting" | "bowling" | "fielding" | "motm";

export default function StatsPage() {
  const { data, activeLiveMatch, t, lang } = useSeason();
  const [activeTab, setActiveTab] = useState<StatsTab>("mvp");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [includeLive, setIncludeLive] = useState<boolean>(false);

  const bundle = useMemo(
    () => computeAdvancedStats(data, includeLive),
    [data, includeLive]
  );

  const { awards, records, weights } = bundle;
  const q = searchQuery.trim().toLowerCase();

  const matchFilter = (teamId: string, name: string, teamName: string) => {
    if (teamFilter !== "all" && teamId !== teamFilter) return false;
    if (q && !name.toLowerCase().includes(q) && !teamName.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  };

  const filteredMvp = bundle.mvpTable.filter((r) =>
    matchFilter(r.team.id, r.name, r.team.name)
  );
  const filteredBatters = bundle.batters.filter((b) =>
    matchFilter(b.team.id, b.name, b.team.name)
  );
  const filteredBowlers = bundle.bowlers.filter((bw) =>
    matchFilter(bw.team.id, bw.name, bw.team.name)
  );
  const filteredFielders = bundle.fielders.filter((f) =>
    matchFilter(f.team.id, f.name, f.team.name)
  );
  const filteredMotm = bundle.motmLeaders.filter((m) =>
    matchFilter(m.team.id, m.player, m.team.name)
  );

  const tabs: { id: StatsTab; label: string; count: number; icon: typeof Trophy }[] = [
    { id: "mvp", label: "NPL MVP", count: bundle.mvpTable.length, icon: Star },
    { id: "batting", label: "Batters", count: bundle.batters.length, icon: Flame },
    { id: "bowling", label: "Bowlers", count: bundle.bowlers.length, icon: Target },
    { id: "fielding", label: "Fielding", count: bundle.fielders.length, icon: Hand },
    { id: "motm", label: "Man of the Match", count: bundle.motmLeaders.length, icon: Award },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
            {data.season.label} • Sprint 2 Analytics
          </p>
          <h2
            className={`font-bold uppercase tracking-wide text-[#FAF7F0] ${
              lang === "bn"
                ? "font-bn text-2xl sm:text-3xl"
                : "font-display text-2xl sm:text-3xl"
            }`}
          >
            {t.stats.title} &amp; MVP
          </h2>
          <p className="text-xs text-[#FAF7F0]/65">
            Formula: {weights.runPts}/run + {weights.wicketPts}/wkt + {weights.fieldingPts}/catch-RO-stumping + {weights.motmBonus}/Man of the Match
          </p>
        </div>

        {activeLiveMatch && (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#C81D25]/50 bg-[#C81D25]/15 px-3 py-1.5 text-[11px] font-bold text-[#FAF7F0]">
            <input
              type="checkbox"
              checked={includeLive}
              onChange={(e) => setIncludeLive(e.target.checked)}
              className="accent-[#D4A017]"
            />
            Include Live Match
          </label>
        )}
      </div>

      {/* 5 Award Spotlights */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-label="Tournament Awards">
        {awards.playerOfTournament && (
          <div className="glass-card-elevated rounded-2xl border-[#D4A017]/60 p-3.5 sm:col-span-2 lg:col-span-1">
            <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#F2C14E]">
              <Trophy className="h-3.5 w-3.5" /> Player of Tournament
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              <TeamBadge team={awards.playerOfTournament.team} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-display text-base">
                  <PlayerLink
                    playerId={awards.playerOfTournament.playerId}
                    teamId={awards.playerOfTournament.team.id}
                    fallbackName={awards.playerOfTournament.name}
                    gradient
                  />
                </p>
                <p className="text-[11px] font-bold text-[#F2C14E]">
                  {awards.playerOfTournament.totalMvpPts} MVP Pts
                </p>
              </div>
            </div>
          </div>
        )}

        {awards.orangeCap && (
          <div className="glass-card rounded-2xl border-[#F57C00]/45 p-3.5">
            <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#FFB74D]">
              <Flame className="h-3.5 w-3.5" /> Orange Cap
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              <TeamBadge team={awards.orangeCap.team} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold text-[#FAF7F0]">
                  <PlayerLink
                    playerId={awards.orangeCap.playerId}
                    teamId={awards.orangeCap.team.id}
                    fallbackName={awards.orangeCap.name}
                  />
                </p>
                <p className="text-[11px] font-bold text-[#FFB74D]">
                  {awards.orangeCap.runs} Runs
                </p>
              </div>
            </div>
          </div>
        )}

        {awards.purpleCap && (
          <div className="glass-card rounded-2xl border-[#4ADE80]/40 p-3.5">
            <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]">
              <Target className="h-3.5 w-3.5" /> Purple Cap
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              <TeamBadge team={awards.purpleCap.team} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold text-[#FAF7F0]">
                  <PlayerLink
                    playerId={awards.purpleCap.playerId}
                    teamId={awards.purpleCap.team.id}
                    fallbackName={awards.purpleCap.name}
                  />
                </p>
                <p className="text-[11px] font-bold text-[#4ADE80]">
                  {awards.purpleCap.wickets} Wickets
                </p>
              </div>
            </div>
          </div>
        )}

        {awards.bestAllRounder && (
          <div className="glass-card rounded-2xl border-[#38BDF8]/35 p-3.5">
            <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
              <Zap className="h-3.5 w-3.5" /> Best All-Rounder
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              <TeamBadge team={awards.bestAllRounder.team} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold text-[#FAF7F0]">
                  <PlayerLink
                    playerId={awards.bestAllRounder.playerId}
                    teamId={awards.bestAllRounder.team.id}
                    fallbackName={awards.bestAllRounder.name}
                  />
                </p>
                <p className="text-[11px] font-bold text-[#38BDF8]">
                  {awards.bestAllRounder.runs}R • {awards.bestAllRounder.wickets}W
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="glass-card rounded-2xl border-[#FAF7F0]/15 p-3.5">
          <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
            <Hand className="h-3.5 w-3.5" /> Best Fielder
          </p>
          {awards.bestFielder ? (
            <div className="mt-2 flex items-center gap-2.5">
              <TeamBadge team={awards.bestFielder.team} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold text-[#FAF7F0]">
                  <PlayerLink
                    playerId={awards.bestFielder.playerId}
                    teamId={awards.bestFielder.team.id}
                    fallbackName={awards.bestFielder.name}
                  />
                </p>
                <p className="text-[11px] font-bold text-[#D4A017]">
                  {awards.bestFielder.totalDismissals} Dismissals
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-[#FAF7F0]/55">
              Tracked live via Pro Scorer
            </p>
          )}
        </div>
      </section>

      {/* Tabs */}
      <div className="glass-card flex gap-1 overflow-x-auto rounded-2xl p-1.5 no-scrollbar">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              id={`stats-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 font-display text-xs font-bold uppercase tracking-[0.06em] transition-all sm:flex-1 ${
                active
                  ? "bg-[#D4A017] text-[#081426] shadow-md"
                  : "text-[#FAF7F0]/75 hover:text-[#FAF7F0]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">{tab.label}</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${
                  active ? "bg-[#081426]/20" : "bg-[#FAF7F0]/10"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Team Filter & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setTeamFilter("all")}
            className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 font-display text-xs font-bold uppercase ${
              teamFilter === "all"
                ? "border-[#D4A017] bg-[#D4A017]/20 text-[#F2C14E]"
                : "border-[#FAF7F0]/15 bg-[#081426]/65 text-[#FAF7F0]/70"
            }`}
          >
            All Teams
          </button>
          {data.teams.map((tm) => (
            <button
              key={tm.id}
              type="button"
              onClick={() => setTeamFilter(tm.id)}
              className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 font-display text-xs font-bold uppercase ${
                teamFilter === tm.id
                  ? "border-[#D4A017] bg-[#D4A017]/20 text-[#F2C14E]"
                  : "border-[#FAF7F0]/15 bg-[#081426]/65 text-[#FAF7F0]/70"
              }`}
            >
              {tm.name.replace("Nourish ", "")}
            </button>
          ))}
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
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#FAF7F0]/50"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Leaderboard Table */}
      <section className="glass-card overflow-hidden rounded-2xl">
        {activeTab === "mvp" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#FAF7F0]/10 bg-[#081426]/65 font-display text-[11px] uppercase tracking-wider text-[#FAF7F0]/60">
                  <th className="w-10 py-3 pl-4 text-center">#</th>
                  <th className="py-3 pr-3">Player</th>
                  <th className="py-3 pr-3">Team</th>
                  <th className="py-3 text-center">Batting Pts</th>
                  <th className="py-3 text-center">Bowling Pts</th>
                  <th className="py-3 text-center">Fielding Pts</th>
                  <th className="py-3 text-center">Man of the Match Bonus</th>
                  <th className="py-3 pr-5 text-right text-[#F2C14E]">Total MVP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FAF7F0]/8">
                {filteredMvp.map((row, idx) => (
                  <tr key={row.playerId} className={idx === 0 && !q && teamFilter === "all" ? "bg-[#D4A017]/10" : "hover:bg-[#FAF7F0]/[0.03]"}>
                    <td className="py-3 pl-4 text-center font-display font-bold text-[#F2C14E]">{row.rank}</td>
                    <td className="whitespace-nowrap py-3 pr-3 font-bold text-sm text-[#FAF7F0]">
                      <div className="flex items-center gap-2">
                        <TeamBadge team={row.team} size="xs" />
                        <PlayerLink
                          playerId={row.playerId}
                          teamId={row.team.id}
                          fallbackName={row.name}
                        />
                      </div>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-3 text-[#FAF7F0]/70">{row.team.name}</td>
                    <td className="py-3 text-center font-display tabular-nums text-[#FAF7F0]/85">{row.battingPts}</td>
                    <td className="py-3 text-center font-display tabular-nums text-[#4ADE80]">{row.bowlingPts}</td>
                    <td className="py-3 text-center font-display tabular-nums text-[#38BDF8]">{row.fieldingPts}</td>
                    <td className="py-3 text-center font-display tabular-nums text-[#FFB74D]">{row.motmBonus}</td>
                    <td className="py-3 pr-5 text-right font-display text-lg font-bold tabular-nums text-[#F2C14E]">{row.totalMvpPts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "batting" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#FAF7F0]/10 bg-[#081426]/65 font-display text-[11px] uppercase tracking-wider text-[#FAF7F0]/60">
                  <th className="w-10 py-3 pl-4 text-center">#</th>
                  <th className="py-3 pr-3">Player</th>
                  <th className="py-3 text-center">M</th>
                  <th className="py-3 text-center">Inn</th>
                  <th className="py-3 text-center">NO</th>
                  <th className="py-3 text-center text-[#F2C14E]">Runs</th>
                  <th className="py-3 text-center">HS</th>
                  <th className="py-3 text-center">Avg</th>
                  <th className="py-3 text-center">SR</th>
                  <th className="py-3 text-center">4s</th>
                  <th className="py-3 text-center">6s</th>
                  <th className="py-3 pr-5 text-center">50s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FAF7F0]/8">
                {filteredBatters.map((b, idx) => (
                  <tr key={b.playerId} className={idx === 0 && !q && teamFilter === "all" ? "bg-[#F57C00]/10" : "hover:bg-[#FAF7F0]/[0.03]"}>
                    <td className="py-3 pl-4 text-center font-display font-bold">{idx + 1}</td>
                    <td className="whitespace-nowrap py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <TeamBadge team={b.team} size="xs" />
                        <div>
                          <p className="font-bold text-sm text-[#FAF7F0]">
                            <PlayerLink
                              playerId={b.playerId}
                              teamId={b.team.id}
                              fallbackName={b.name}
                            />
                          </p>
                          <p className="text-[10px] text-[#FAF7F0]/55">{b.team.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-center font-display tabular-nums">{b.matches}</td>
                    <td className="py-3 text-center font-display tabular-nums">{b.innings}</td>
                    <td className="py-3 text-center font-display tabular-nums">{b.notOuts}</td>
                    <td className="py-3 text-center font-display text-base font-bold tabular-nums text-[#F2C14E]">{b.runs}</td>
                    <td className="py-3 text-center font-display font-semibold tabular-nums">{b.highestScore}{b.highestNotOut ? "*" : ""}</td>
                    <td className="py-3 text-center font-display tabular-nums">{b.average !== null ? b.average.toFixed(2) : "—"}</td>
                    <td className="py-3 text-center font-display tabular-nums">{b.strikeRate !== null ? b.strikeRate.toFixed(1) : "—"}</td>
                    <td className="py-3 text-center font-display tabular-nums">{b.fours}</td>
                    <td className="py-3 text-center font-display tabular-nums">{b.sixes}</td>
                    <td className="py-3 pr-5 text-center font-display tabular-nums">{b.fifties}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "bowling" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#FAF7F0]/10 bg-[#081426]/65 font-display text-[11px] uppercase tracking-wider text-[#FAF7F0]/60">
                  <th className="w-10 py-3 pl-4 text-center">#</th>
                  <th className="py-3 pr-3">Player</th>
                  <th className="py-3 text-center">M</th>
                  <th className="py-3 text-center">Inn</th>
                  <th className="py-3 text-center">Overs</th>
                  <th className="py-3 text-center">M</th>
                  <th className="py-3 text-center">Runs</th>
                  <th className="py-3 text-center text-[#4ADE80]">Wkts</th>
                  <th className="py-3 text-center">Best</th>
                  <th className="py-3 text-center">Econ</th>
                  <th className="py-3 pr-5 text-center">Avg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FAF7F0]/8">
                {filteredBowlers.map((bw, idx) => (
                  <tr key={bw.playerId} className={idx === 0 && !q && teamFilter === "all" ? "bg-[#1E6B3A]/18" : "hover:bg-[#FAF7F0]/[0.03]"}>
                    <td className="py-3 pl-4 text-center font-display font-bold">{idx + 1}</td>
                    <td className="whitespace-nowrap py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <TeamBadge team={bw.team} size="xs" />
                        <div>
                          <p className="font-bold text-sm text-[#FAF7F0]">
                            <PlayerLink
                              playerId={bw.playerId}
                              teamId={bw.team.id}
                              fallbackName={bw.name}
                            />
                          </p>
                          <p className="text-[10px] text-[#FAF7F0]/55">{bw.team.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-center font-display tabular-nums">{bw.matches}</td>
                    <td className="py-3 text-center font-display tabular-nums">{bw.innings}</td>
                    <td className="py-3 text-center font-display tabular-nums">{bw.hasOversData ? bw.oversBowled : "—"}</td>
                    <td className="py-3 text-center font-display tabular-nums">{bw.maidens}</td>
                    <td className="py-3 text-center font-display tabular-nums">{bw.hasRunsData ? bw.runsConceded : "—"}</td>
                    <td className="py-3 text-center font-display text-base font-bold tabular-nums text-[#4ADE80]">{bw.wickets}</td>
                    <td className="py-3 text-center font-display font-semibold tabular-nums">
                      {bw.bestRuns !== undefined ? `${bw.bestWickets}/${bw.bestRuns}` : `${bw.bestWickets} wkt`}
                    </td>
                    <td className="py-3 text-center font-display tabular-nums">{bw.economy !== null ? bw.economy.toFixed(2) : "—"}</td>
                    <td className="py-3 pr-5 text-center font-display tabular-nums">{bw.average !== null ? bw.average.toFixed(2) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "fielding" && (
          <div className="p-4">
            {filteredFielders.length > 0 ? (
              <div className="divide-y divide-[#FAF7F0]/8">
                {filteredFielders.map((f, idx) => (
                  <div key={f.playerId} className="flex items-center justify-between py-2.5 text-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 font-display text-xs font-bold text-[#D4A017]">{idx + 1}</span>
                      <TeamBadge team={f.team} size="xs" />
                      <div>
                        <p className="font-bold text-[#FAF7F0]">
                          <PlayerLink
                            playerId={f.playerId}
                            teamId={f.team.id}
                            fallbackName={f.name}
                          />
                        </p>
                        <p className="text-[11px] text-[#FAF7F0]/55">
                          C: {f.catches} • RO: {f.runOuts} • ST: {f.stumpings}
                        </p>
                      </div>
                    </div>
                    <span className="font-display text-lg font-bold text-[#38BDF8]">{f.totalDismissals}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-[#FAF7F0]/55">
                Fielding catches, run-outs, and stumpings record automatically when scored via the Pro Live Scorer (/admin/live-scorer).
              </p>
            )}
          </div>
        )}

        {activeTab === "motm" && (
          <div className="divide-y divide-[#FAF7F0]/8">
            {filteredMotm.map((leader, idx) => (
              <div key={leader.playerId} className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#D4A017]/20 font-display text-xs font-bold text-[#F2C14E]">
                    {idx + 1}
                  </span>
                  <TeamBadge team={leader.team} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm">
                      <PlayerLink
                        playerId={leader.playerId}
                        teamId={leader.team.id}
                        fallbackName={leader.player}
                        gradient
                      />
                      <span className="ml-2 text-[11px] text-[#FAF7F0]/60">{leader.team.name}</span>
                    </p>
                    <p className="truncate text-[11px] text-[#FAF7F0]/65">
                      {leader.performances.join(" • ")}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#D4A017]/40 bg-[#D4A017]/15 px-2.5 py-1">
                  <Trophy className="h-3.5 w-3.5 text-[#F2C14E]" />
                  <span className="font-display text-base font-bold text-[#F2C14E]">{leader.awards}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tournament Records Wall */}
      <section className="space-y-3" aria-label="Tournament Records Wall">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#D4A017]" />
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
            Tournament Records Wall
          </h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="glass-card rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">Most Fours</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#F2C14E]">
              {records.mostFours ? `${records.mostFours.fours} Fours` : "—"}
            </p>
            <p className="text-xs text-[#FAF7F0]/75">
              {records.mostFours ? (
                <>
                  <PlayerLink
                    teamId={records.mostFours.team.id}
                    fallbackName={records.mostFours.player}
                    className="font-semibold text-[#FAF7F0]"
                  />{" "}
                  ({records.mostFours.team.name})
                </>
              ) : (
                "Pending live entries"
              )}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFB74D]">Most Sixes</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#FFB74D]">
              {records.mostSixes ? `${records.mostSixes.sixes} Sixes` : "0 Recorded"}
            </p>
            <p className="text-xs text-[#FAF7F0]/75">
              {records.mostSixes ? (
                <>
                  <PlayerLink
                    teamId={records.mostSixes.team.id}
                    fallbackName={records.mostSixes.player}
                    className="font-semibold text-[#FAF7F0]"
                  />{" "}
                  ({records.mostSixes.team.name})
                </>
              ) : (
                "Auto-tracked in Live Scorer"
              )}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">Fastest 50</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#FAF7F0]">
              {records.fastest50
                ? records.fastest50.balls !== undefined
                  ? `${records.fastest50.balls} Balls`
                  : `${records.fastest50.runs}*`
                : "—"}
            </p>
            <p className="text-xs text-[#FAF7F0]/75">
              {records.fastest50 ? (
                <>
                  <PlayerLink
                    teamId={records.fastest50.team.id}
                    fallbackName={records.fastest50.player}
                    className="font-semibold text-[#FAF7F0]"
                  />{" "}
                  ({records.fastest50.team.name}) • M{padMatchNumber(records.fastest50.matchNumber)}
                </>
              ) : (
                "No 50+ yet"
              )}
            </p>
            {records.fastest50 && (
              <p className="text-[10px] text-[#FAF7F0]/50">{records.fastest50.note}</p>
            )}
          </div>

          <div className="glass-card rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]">Best Bowling Figures</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#4ADE80]">
              {records.bestBowling
                ? records.bestBowling.runs !== undefined
                  ? `${records.bestBowling.wickets}/${records.bestBowling.runs}`
                  : `${records.bestBowling.wickets} wkts`
                : "—"}
            </p>
            <p className="text-xs text-[#FAF7F0]/75">
              {records.bestBowling ? (
                <>
                  <PlayerLink
                    teamId={records.bestBowling.team.id}
                    fallbackName={records.bestBowling.player}
                    className="font-semibold text-[#FAF7F0]"
                  />{" "}
                  ({records.bestBowling.team.name}) • M{padMatchNumber(records.bestBowling.matchNumber)}
                </>
              ) : (
                "—"
              )}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">Highest Partnership</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#38BDF8]">
              {records.highestPartnership ? `${records.highestPartnership.runs} Runs` : "Live Tracked"}
            </p>
            <p className="text-xs text-[#FAF7F0]/75">
              {records.highestPartnership ? (
                <>
                  <PlayerLink
                    teamId={records.highestPartnership.team.id}
                    fallbackName={records.highestPartnership.batter1}
                    className="font-semibold text-[#FAF7F0]"
                  />{" "}
                  &amp;{" "}
                  <PlayerLink
                    teamId={records.highestPartnership.team.id}
                    fallbackName={records.highestPartnership.batter2}
                    className="font-semibold text-[#FAF7F0]"
                  />{" "}
                  ({records.highestPartnership.team.name})
                </>
              ) : (
                "Auto-tracked in Pro Live Scorer"
              )}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">Most Consecutive Wins</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#F2C14E]">
              {records.mostConsecutiveWins ? `${records.mostConsecutiveWins.streak} Wins` : "—"}
            </p>
            <p className="text-xs text-[#FAF7F0]/75">
              {records.mostConsecutiveWins ? records.mostConsecutiveWins.team.name : "—"}
            </p>
          </div>
        </div>
      </section>

      <div className="glass-card flex items-start gap-2.5 rounded-2xl p-3.5 text-xs text-[#FAF7F0]/65">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A017]" />
        <p>
          All leaderboards, MVP rankings, and awards are calculated dynamically via permanent <code className="text-[#F2C14E]">playerId</code> from the Central Player Database. Economy rates reflect spells with recorded overs; Super Admins can tune MVP point weights under <strong>/admin → Backup</strong>.
        </p>
      </div>
    </div>
  );
}
