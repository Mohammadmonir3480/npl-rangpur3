"use client";

import Link from "next/link";
import {
  Archive,
  Award,
  BarChart3,
  CalendarDays,
  ChevronRight,
  GitCompare,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { StandingsTable } from "@/components/StandingsTable";
import { TeamBadge } from "@/components/TeamBadge";
import { generatePlayoffFixtures } from "@/lib/tournamentEngine";

export default function TournamentDashboardPage() {
  const { data, standings } = useSeason();
  const playoffInfo = generatePlayoffFixtures(standings, data.matches, true);

  const hubLinks = [
    {
      href: "/matches",
      title: "Fixtures & Match Center",
      desc: `All ${data.season.totalMatches} matches, scorecards, charts & share cards`,
      icon: CalendarDays,
      accent: "text-[#F2C14E]",
    },
    {
      href: "/teams",
      title: "Teams & Squads",
      desc: `${data.teams.length} franchises, captains, rosters & full-name H2H`,
      icon: Users,
      accent: "text-[#4ADE80]",
    },
    {
      href: "/table",
      title: "Points Table & Playoffs",
      desc: "Advanced standings, NRR & Top-3 Playoff Bracket",
      icon: Trophy,
      accent: "text-[#D4A017]",
    },
    {
      href: "/stats",
      title: "Stats, MVP & Records",
      desc: "Orange/Purple Caps, MVP rankings & Records Wall",
      icon: BarChart3,
      accent: "text-[#38BDF8]",
    },
    {
      href: "/tournament/compare",
      title: "Team Comparison",
      desc: "Side-by-side Win %, NRR, H2H, Totals & Economy",
      icon: GitCompare,
      accent: "text-[#FFB74D]",
    },
    {
      href: "/tournament/awards",
      title: "Digital Trophy Gallery",
      desc: "Season Champions, Caps, Awards & Man of the Match archive",
      icon: Award,
      accent: "text-[#F2C14E]",
    },
    {
      href: "/archive",
      title: "Multi-Season Archive",
      desc: "Historical trophy vault, Season 4 lock & Season 5+ launcher",
      icon: Archive,
      accent: "text-[#A78BFA]",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
          {data.season.label} • Tournament Dashboard
        </p>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
          Tournament Hub
        </h2>
        <p className="text-xs text-[#FAF7F0]/65">
          Complete schedule, standings, team comparisons, trophy gallery &amp; season archives
        </p>
      </div>

      {/* Quick Navigation Hub Cards */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Tournament modules">
        {hubLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="glass-card group flex items-center justify-between gap-3 rounded-2xl p-4 transition-all hover:-translate-y-0.5 hover:border-[#D4A017]/50"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/90">
                  <Icon className={`h-5 w-5 ${item.accent}`} />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold uppercase tracking-wide text-[#FAF7F0]">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#FAF7F0]/60">
                    {item.desc}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#D4A017] transition-transform group-hover:translate-x-0.5" />
            </Link>
          );
        })}
      </section>

      {/* Standings Preview */}
      <StandingsTable
        rows={standings}
        variant="full"
        topQualifiers={data.season.topQualifiers}
      />

      {/* Head-to-Head Summary (Full Official Team Names) */}
      <section className="glass-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 px-4 py-3 sm:px-5">
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
              Head-to-Head Record (W–L)
            </h3>
            <p className="text-[11px] text-[#FAF7F0]/55">
              Full official team names • Swipe horizontally on small screens
            </p>
          </div>
          <Link
            href="/tournament/compare"
            className="text-xs font-semibold text-[#D4A017] hover:underline"
          >
            Compare Teams
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] border-collapse text-center text-xs">
            <thead>
              <tr className="border-b border-[#FAF7F0]/10 bg-[#081426]/65 font-display text-[11px] uppercase tracking-wider text-[#FAF7F0]/70">
                <th className="min-w-[180px] whitespace-nowrap py-3 pl-4 pr-3 text-left">
                  Team
                </th>
                {data.teams.map((opp) => (
                  <th key={`th2h-${opp.id}`} className="min-w-[125px] whitespace-nowrap px-2 py-3">
                    {opp.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FAF7F0]/8">
              {data.teams.map((rowTeam) => (
                <tr key={`trh2h-${rowTeam.id}`}>
                  <td className="whitespace-nowrap py-3 pl-4 pr-3 text-left font-bold text-[#FAF7F0]">
                    <div className="flex items-center gap-2">
                      <TeamBadge team={rowTeam} size="xs" />
                      <span>{rowTeam.name}</span>
                    </div>
                  </td>
                  {data.teams.map((colTeam) => {
                    if (rowTeam.id === colTeam.id) {
                      return (
                        <td key={`cell-${rowTeam.id}-${colTeam.id}`} className="py-3 text-[#FAF7F0]/25">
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
                      <td key={`cell-${rowTeam.id}-${colTeam.id}`} className="whitespace-nowrap px-2 py-3 font-display text-sm font-bold tabular-nums">
                        <span
                          className={
                            wins > losses
                              ? "text-[#4ADE80]"
                              : losses > wins
                              ? "text-[#F87171]"
                              : "text-[#FAF7F0]/60"
                          }
                        >
                          {wins}–{losses}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Auto Top-3 Playoff Bracket Preview */}
      <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4.5 w-4.5 text-[#D4A017]" />
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
              {playoffInfo.leagueComplete
                ? "Official Playoff Bracket"
                : "Projected Top-3 Playoff Bracket"}
            </h3>
          </div>
          <span className="rounded bg-[#D4A017]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#F2C14E]">
            {playoffInfo.leagueComplete ? "Locked" : "Live Projection"}
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {playoffInfo.fixtures.map((fx) => (
            <div
              key={fx.matchId}
              className={`rounded-xl border px-3.5 py-3 text-xs ${
                fx.stage === "final"
                  ? "border-[#D4A017]/50 bg-[#D4A017]/10"
                  : "border-[#FAF7F0]/10 bg-[#081426]/65"
              }`}
            >
              <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
                Match {fx.matchNumber} • {fx.leg}
              </p>
              <p className="mt-1 font-display text-sm font-bold text-[#FAF7F0]">
                {fx.team1Label} <span className="text-[#D4A017]">vs</span> {fx.team2Label}
              </p>
              <p className="mt-0.5 text-[11px] text-[#FAF7F0]/55">{fx.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
