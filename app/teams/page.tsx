"use client";

import Image from "next/image";
import Link from "next/link";
import { Crown, ShieldCheck, Users } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { TeamBadge } from "@/components/TeamBadge";
import { getPlayersForTeam } from "@/lib/playerRegistry";

export default function TeamsPage() {
  const { data, standings } = useSeason();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
            {data.season.label} • {data.teams.length} Franchises • {(data.players ?? []).length} Players
          </p>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
            Teams &amp; Squads
          </h2>
          <p className="text-xs text-[#FAF7F0]/65">
            Nourish Poultry &amp; Hatchery Ltd. Rangpur-3 • Tap any player for career profile
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/players"
            className="rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/15 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F2C14E] hover:bg-[#D4A017] hover:text-[#081426]"
          >
            All Players
          </Link>
          <Image
            src="/images/nourish-logo.png"
            alt="Nourish — People Place Planet"
            width={144}
            height={41}
            className="h-9 w-auto object-contain opacity-95"
          />
        </div>
      </div>

      {/* Team Cards Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {data.teams.map((team) => {
          const standing = standings.find((s) => s.team.id === team.id);
          const teamRoster = getPlayersForTeam(data.players, team.id);
          const captainPlayer = teamRoster.find((p) => p.isCaptain);

          return (
            <article
              key={team.id}
              id={`team-card-${team.id}`}
              className="glass-card relative overflow-hidden rounded-2xl"
            >
              {/* Team official primary/secondary gradient top stripe */}
              <div
                className="h-1.5 w-full"
                style={{
                  background: `linear-gradient(90deg, ${team.colors.primary} 0%, ${team.colors.secondary} 100%)`,
                }}
              />

              {/* Subtle color tint behind header */}
              <div
                className="border-b border-[#FAF7F0]/10 p-5"
                style={{
                  background: `linear-gradient(135deg, ${team.colors.primary}26 0%, rgba(8,20,38,0.45) 65%)`,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <TeamBadge team={team} size="xl" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl font-bold uppercase tracking-wide text-[#FAF7F0]">
                          {team.name}
                        </h3>
                        {standing?.qualified && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded bg-[#D4A017] px-1.5 py-0.5 font-display text-[10px] font-bold text-[#081426]"
                            title="Qualified for Playoffs"
                          >
                            <ShieldCheck className="h-3 w-3" />Q
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#FAF7F0]/75">
                        {captainPlayer ? (
                          <Link
                            href={`/players/${captainPlayer.playerId}`}
                            className="inline-flex items-center gap-1 font-semibold text-[#F2C14E] hover:underline"
                          >
                            <Crown className="h-3.5 w-3.5" />
                            {captainPlayer.fullName}
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#F2C14E]">
                            <Crown className="h-3.5 w-3.5" />
                            {team.captain}
                          </span>
                        )}
                        <span className="font-bn text-[#FAF7F0]/65">
                          ({team.captainBn})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mini Rank & Pts pill */}
                  {standing && (
                    <div className="shrink-0 rounded-xl border border-[#FAF7F0]/12 bg-[#081426]/80 px-2.5 py-1.5 text-center">
                      <p className="font-display text-sm font-bold leading-none tabular-nums text-[#F2C14E]">
                        #{standing.rank} • {standing.points}P
                      </p>
                      <p className="mt-0.5 text-[10px] tabular-nums text-[#FAF7F0]/60">
                        {standing.won}W-{standing.lost}L
                      </p>
                    </div>
                  )}
                </div>

                {/* Color swatches + squad count */}
                <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#FAF7F0]/60">
                  <div className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#D4A017]" />
                    <span>{teamRoster.length} Players Registered</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] uppercase">{team.shortName}</span>
                    <span
                      className="h-3 w-3 rounded-full border border-[#FAF7F0]/30"
                      style={{ backgroundColor: team.colors.primary }}
                      title={`Primary: ${team.colors.primary}`}
                    />
                    <span
                      className="h-3 w-3 rounded-full border border-[#FAF7F0]/30"
                      style={{ backgroundColor: team.colors.secondary }}
                      title={`Secondary: ${team.colors.secondary}`}
                    />
                  </div>
                </div>
              </div>

              {/* Squad Roster Grid (Central Player DB) */}
              <div className="p-4 sm:p-5">
                <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FAF7F0]/50">
                  Official Squad Roster
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {teamRoster.map((player, index) => (
                    <Link
                      key={player.playerId}
                      href={`/players/${player.playerId}`}
                      title={`View ${player.fullName} career profile • ${player.role}`}
                      className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs transition-colors sm:px-3 ${
                        player.isCaptain
                          ? "border-[#D4A017]/40 bg-[#D4A017]/10 font-bold text-[#FAF7F0] hover:border-[#D4A017]"
                          : "border-[#FAF7F0]/8 bg-[#081426]/55 font-medium text-[#FAF7F0]/85 hover:border-[#D4A017]/45 hover:bg-[#081426]/90"
                      }`}
                    >
                      <span className="w-5 shrink-0 font-display text-[11px] font-semibold tabular-nums text-[#FAF7F0]/45">
                        {player.jerseyNumber !== undefined
                          ? String(player.jerseyNumber).padStart(2, "0")
                          : String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{player.fullName}</span>
                      {player.isCaptain && (
                        <span
                          className="shrink-0 rounded bg-[#D4A017] px-1.5 py-0.5 font-display text-[9px] font-bold leading-none text-[#081426]"
                          title="Captain"
                        >
                          C
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Head-to-Head Matrix — Full Team Names */}
      <section className="glass-card overflow-hidden rounded-2xl" aria-label="Head-to-head records">
        <div className="border-b border-[#FAF7F0]/10 px-4 py-3 sm:px-5">
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
            Head-to-Head Record (W–L)
          </h3>
          <p className="text-[11px] text-[#FAF7F0]/55">
            Row team vs column opponent across completed league matches • Swipe horizontally on small screens
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] border-collapse text-center text-xs">
            <thead>
              <tr className="border-b border-[#FAF7F0]/10 bg-[#081426]/65 font-display text-[11px] uppercase tracking-wider text-[#FAF7F0]/70">
                <th className="min-w-[180px] whitespace-nowrap py-3 pl-4 pr-3 text-left">
                  Team
                </th>
                {data.teams.map((opp) => (
                  <th
                    key={`h2h-col-${opp.id}`}
                    className="min-w-[120px] whitespace-nowrap px-2 py-3"
                  >
                    {opp.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FAF7F0]/8">
              {data.teams.map((rowTeam) => (
                <tr key={`h2h-row-${rowTeam.id}`} className="hover:bg-[#FAF7F0]/[0.03]">
                  <td className="whitespace-nowrap py-3 pl-4 pr-3 text-left font-bold text-[#FAF7F0]">
                    <div className="flex items-center gap-2">
                      <TeamBadge team={rowTeam} size="xs" />
                      <span>{rowTeam.name}</span>
                    </div>
                  </td>
                  {data.teams.map((colTeam) => {
                    if (rowTeam.id === colTeam.id) {
                      return (
                        <td
                          key={`h2h-${rowTeam.id}-${colTeam.id}`}
                          className="py-3 text-[#FAF7F0]/25"
                        >
                          —
                        </td>
                      );
                    }
                    const meetings = data.matches.filter(
                      (m) =>
                        m.status === "completed" &&
                        ((m.team1Id === rowTeam.id && m.team2Id === colTeam.id) ||
                          (m.team1Id === colTeam.id && m.team2Id === rowTeam.id))
                    );
                    const wins = meetings.filter((m) => m.winnerId === rowTeam.id).length;
                    const losses = meetings.filter((m) => m.winnerId === colTeam.id).length;
                    return (
                      <td
                        key={`h2h-${rowTeam.id}-${colTeam.id}`}
                        className="whitespace-nowrap px-2 py-3 font-display text-sm font-bold tabular-nums"
                      >
                        {meetings.length > 0 ? (
                          <span
                            className={
                              wins > losses
                                ? "text-[#4ADE80]"
                                : losses > wins
                                ? "text-[#F87171]"
                                : "text-[#F2C14E]"
                            }
                          >
                            {wins}–{losses}
                          </span>
                        ) : (
                          <span className="text-[#FAF7F0]/35">0–0</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Official Season 4 Poster & Championship Trophy Showcase */}
      <section className="glass-card-elevated overflow-hidden rounded-2xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
              Official Tournament Media
            </p>
            <h3 className="font-display text-lg font-bold uppercase tracking-wide text-[#FAF7F0]">
              NPL Season 4 (2026) — Poster &amp; Trophy
            </h3>
          </div>
          <span className="text-[11px] font-medium text-[#FAF7F0]/60">
            15–31 December 2026 • Nourish Rangpur-3 Farm Ground
          </span>
        </div>

        <div className="grid items-center gap-5 md:grid-cols-[1fr_1.1fr]">
          <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-[#D4A017]/35 shadow-xl">
            <Image
              src="/images/npl-poster.jpg"
              alt="Nourish Premier League 2026 Season 4 Official Poster"
              width={600}
              height={800}
              className="h-auto w-full object-cover"
            />
          </div>

          <div className="flex flex-col items-center gap-4 text-center">
            <div className="relative flex h-64 w-56 items-center justify-center sm:h-72 sm:w-64">
              <div
                className="pointer-events-none absolute inset-0 rounded-full opacity-40 blur-2xl"
                style={{
                  background: "radial-gradient(circle, #D4A017 0%, transparent 68%)",
                }}
              />
              <Image
                src="/images/npl-trophy.png"
                alt="Official Nourish Premier League Championship Trophy"
                width={260}
                height={345}
                className="relative h-full w-auto object-contain drop-shadow-[0_14px_30px_rgba(212,160,23,0.35)]"
              />
            </div>

            <div className="space-y-2">
              <p className="font-display text-base font-bold uppercase tracking-[0.12em] text-[#F2C14E]">
                Four Teams • One Trophy • One Champion
              </p>
              <p className="max-w-sm text-xs text-[#FAF7F0]/70">
                Organized by Nourish Poultry &amp; Hatchery Ltd., Rangpur-3 —{" "}
                <span className="font-semibold text-[#FAF7F0]">Play. Bond. Celebrate.</span>
              </p>
              <div className="pt-2">
                <Image
                  src="/images/nourish-logo.png"
                  alt="Nourish — People Place Planet"
                  width={180}
                  height={51}
                  className="mx-auto h-10 w-auto object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
