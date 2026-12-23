"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Crown, Search, Star, X } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { TeamBadge } from "@/components/TeamBadge";
import { computeAdvancedStats } from "@/lib/statsEngine";

export default function PlayersDirectoryPage() {
  const { data } = useSeason();
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const statsBundle = useMemo(() => computeAdvancedStats(data, true), [data]);

  const enrichedPlayers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data.players ?? [])
      .filter((p) => {
        if (teamFilter !== "all" && p.teamId !== teamFilter) return false;
        const teamName =
          data.teams.find((t) => t.id === p.teamId)?.name.toLowerCase() ?? "";
        if (
          q &&
          !p.fullName.toLowerCase().includes(q) &&
          !teamName.includes(q) &&
          !p.role.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .map((p) => {
        const team = data.teams.find((t) => t.id === p.teamId);
        const bat = statsBundle.batters.find((b) => b.playerId === p.playerId);
        const bowl = statsBundle.bowlers.find((bw) => bw.playerId === p.playerId);
        const mvp = statsBundle.mvpTable.find((m) => m.playerId === p.playerId);
        return { player: p, team, bat, bowl, mvp };
      })
      .sort(
        (a, b) =>
          (b.mvp?.totalMvpPts ?? 0) - (a.mvp?.totalMvpPts ?? 0) ||
          a.player.fullName.localeCompare(b.player.fullName)
      );
  }, [data.players, data.teams, teamFilter, query, statsBundle]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
            {data.season.label} • Central Player Database
          </p>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
            Players Directory ({enrichedPlayers.length})
          </h2>
          <p className="text-xs text-[#FAF7F0]/65">
            Tap any player card to open full career Batting, Bowling, Fielding &amp; Form Log
          </p>
        </div>
        <Link
          href="/players/compare"
          id="players-open-compare"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4A017] px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#081426] hover:bg-[#F2C14E]"
        >
          Compare 2 Players
        </Link>
      </div>

      {/* Filters */}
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
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player, team, role..."
            className="w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426]/90 py-2 pl-9 pr-8 text-xs text-[#FAF7F0] placeholder:text-[#FAF7F0]/40 focus:border-[#D4A017] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#FAF7F0]/50"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Player Cards Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {enrichedPlayers.map(({ player, team, bat, bowl, mvp }) => {
          const initials = player.fullName
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

          return (
            <Link
              key={player.playerId}
              href={`/players/${player.playerId}`}
              className="glass-card group flex flex-col justify-between gap-3 rounded-2xl p-4 transition-all hover:-translate-y-0.5 hover:border-[#D4A017]/50"
            >
              <div className="flex items-center gap-3">
                <div
                  className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#FAF7F0]/20 font-display text-sm font-bold text-[#FAF7F0]"
                  style={{
                    background: team
                      ? `linear-gradient(145deg, ${team.colors.primary}, ${team.colors.secondary})`
                      : "#102542",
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
                    <span>
                      {player.jerseyNumber !== undefined
                        ? `#${player.jerseyNumber}`
                        : initials}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate font-display text-base font-bold text-[#FAF7F0] group-hover:text-[#F2C14E]">
                      {player.fullName}
                    </h3>
                    {player.isCaptain && (
                      <Crown className="h-3.5 w-3.5 shrink-0 text-[#D4A017]" />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#FAF7F0]/60">
                    <TeamBadge team={team} size="xs" />
                    <span className="truncate">{team?.name}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-[#FAF7F0]/10 pt-2.5 text-center text-xs">
                <div>
                  <p className="text-[10px] uppercase text-[#FAF7F0]/45">Runs</p>
                  <p className="font-display font-bold tabular-nums text-[#F2C14E]">
                    {bat?.runs ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[#FAF7F0]/45">Wkts</p>
                  <p className="font-display font-bold tabular-nums text-[#4ADE80]">
                    {bowl?.wickets ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[#FAF7F0]/45">MVP</p>
                  <p className="inline-flex items-center gap-0.5 font-display font-bold tabular-nums text-[#FAF7F0]">
                    <Star className="h-3 w-3 text-[#D4A017]" />
                    {mvp?.totalMvpPts ?? 0}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
