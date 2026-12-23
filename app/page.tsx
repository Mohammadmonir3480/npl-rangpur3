"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Award,
  BarChart3,
  CalendarDays,
  ChevronRight,
  Clock,
  Flame,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { getTeamById } from "@/lib/seasons";
import { formatMatchDate, formatMatchTime, padMatchNumber } from "@/lib/format";
import { TeamBadge } from "@/components/TeamBadge";
import { PlayerLink } from "@/components/PlayerLink";
import { CountdownTimer } from "@/components/CountdownTimer";
import { StandingsTable } from "@/components/StandingsTable";
import { ScorecardModal } from "@/components/ScorecardModal";
import { ShareButton } from "@/components/ShareButton";
import { buildStandingsShareText } from "@/lib/share";
import { selectFeaturedMatch } from "@/lib/tournamentEngine";
import type { Match } from "@/types/tournament";

export default function HomePage() {
  const { data, standings, activeLiveMatch, t } = useSeason();
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const shareText = buildStandingsShareText(data, standings);

  const completedMatches = data.matches
    .filter((m) => m.status === "completed")
    .sort((a, b) => b.matchNumber - a.matchNumber);

  const nextMatch = selectFeaturedMatch(data.matches);
  const latestResult = completedMatches[0];

  const nextTeam1 = nextMatch ? getTeamById(data, nextMatch.team1Id) : undefined;
  const nextTeam2 = nextMatch ? getTeamById(data, nextMatch.team2Id) : undefined;

  const latestTeam1 = latestResult ? getTeamById(data, latestResult.team1Id) : undefined;
  const latestTeam2 = latestResult ? getTeamById(data, latestResult.team2Id) : undefined;
  const latestInn1 = latestResult?.innings?.find((i) => i.teamId === latestTeam1?.id);
  const latestInn2 = latestResult?.innings?.find((i) => i.teamId === latestTeam2?.id);

  const qualifiedCount = standings.filter((s) => s.qualified).length;
  const topTeam = standings.find((s) => s.qualified);

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Live Match Alert Banner (shown whenever a live match is active) */}
      {activeLiveMatch && (
        <Link
          href="/live"
          id="home-live-match-banner"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#C81D25] bg-[#C81D25]/25 px-4 py-3 text-xs font-bold text-[#FAF7F0] shadow-[0_0_24px_rgba(200,29,37,0.35)] transition-colors hover:bg-[#C81D25]/35"
        >
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF4D57] opacity-80" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-[#C81D25]" />
            </span>
            <span className="font-display uppercase tracking-[0.12em]">
              LIVE NOW • Match {padMatchNumber(activeLiveMatch.matchNumber)} In Progress
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FAF7F0] px-2.5 py-1 font-display text-[10px] uppercase tracking-wider text-[#081426]">
            Watch Live
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      )}

      {/* Subtle Bengali / Brand Welcome Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#FAF7F0]/70">
        <div className="flex items-center gap-2">
          <span className="font-bn text-sm font-semibold text-[#F2C14E]">
            {data.league.nameBn}
          </span>
          <span className="text-[#FAF7F0]/30">•</span>
          <span>{data.season.label}</span>
        </div>
        <span className="hidden text-[11px] font-medium uppercase tracking-[0.12em] text-[#FAF7F0]/55 sm:inline">
          {data.league.heroTagline}
        </span>
      </div>

      {/* Official Season 4 Tournament Banner */}
      <section
        className="glass-card-elevated relative overflow-hidden rounded-3xl"
        aria-label="Official NPL 2026 Season 4 Banner"
      >
        <div className="relative h-[2px] w-full broadcast-gold-rule" />
        <div className="relative aspect-[16/9] w-full bg-[#081426]">
          <Image
            src="/images/npl-banner.webp"
            alt="Nourish Premier League NPL 2026 Season 4 — Four Teams, One Trophy, One Champion"
            fill
            sizes="(max-width: 1152px) 100vw, 1152px"
            className="object-contain object-center"
            priority
          />
        </div>
      </section>

      {/* NEXT MATCH HERO CARD */}
      {nextMatch && (
        <section
          className="glass-card-elevated relative overflow-hidden rounded-3xl"
          aria-label="Next Match"
        >
          {/* Night Stadium Backdrop */}
          <div className="pointer-events-none absolute inset-0">
            <Image
              src="/images/stadium-hero.jpg"
              alt=""
              fill
              sizes="(max-width: 1024px) 100vw, 1024px"
              className="object-cover object-center opacity-35"
              priority
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(165deg, rgba(8,20,38,0.88) 0%, rgba(16,37,66,0.72) 48%, rgba(8,20,38,0.95) 100%)",
              }}
            />
          </div>

          <div className="relative h-[2px] w-full broadcast-gold-rule" />

          <div className="relative space-y-5 p-5 sm:p-7">
            {/* Top Meta Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4A017]/50 bg-[#081426]/80 px-3 py-1">
                <span className="h-2 w-2 rounded-full bg-[#C81D25]" />
                <span className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#F2C14E]">
                  Up Next • Match {padMatchNumber(nextMatch.matchNumber)}
                </span>
                <span className="text-[#FAF7F0]/35">|</span>
                <span className="text-[11px] font-medium text-[#FAF7F0]/80">
                  {nextMatch.leg}
                </span>
              </div>

              {nextMatch.highlightTag && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C81D25]/60 bg-[#C81D25]/25 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#FAF7F0]">
                  <Flame className="h-3.5 w-3.5 text-[#F2C14E]" />
                  {nextMatch.highlightTag}
                </div>
              )}
            </div>

            {/* Teams Face-Off */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2 sm:gap-6">
              <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:justify-end sm:text-right">
                <div className="order-2 sm:order-1">
                  <p className="font-display text-lg font-bold uppercase leading-tight tracking-wide text-[#FAF7F0] sm:text-2xl">
                    {nextTeam1?.name.replace("Nourish ", "") ?? nextMatch.team1Label}
                  </p>
                  <p className="text-[11px] text-[#FAF7F0]/65">
                    C: {nextTeam1?.captain}
                  </p>
                </div>
                <TeamBadge team={nextTeam1} size="xl" className="order-1 sm:order-2" />
              </div>

              <div className="flex flex-col items-center">
                <span className="font-display text-sm font-bold tracking-[0.2em] text-[#D4A017] sm:text-base">
                  VS
                </span>
                <span className="mt-1 rounded bg-[#081426]/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/65">
                  {data.season.oversPerInnings} OV
                </span>
              </div>

              <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:justify-start sm:text-left">
                <TeamBadge team={nextTeam2} size="xl" />
                <div>
                  <p className="font-display text-lg font-bold uppercase leading-tight tracking-wide text-[#FAF7F0] sm:text-2xl">
                    {nextTeam2?.name.replace("Nourish ", "") ?? nextMatch.team2Label}
                  </p>
                  <p className="text-[11px] text-[#FAF7F0]/65">
                    C: {nextTeam2?.captain}
                  </p>
                </div>
              </div>
            </div>

            {/* Live BST Countdown */}
            <div className="mx-auto max-w-md text-center">
              <CountdownTimer
                targetIso={nextMatch.isoDateTime}
                date={nextMatch.date}
                time={nextMatch.time}
                status={nextMatch.status}
              />
            </div>

            {/* Date / Time / Venue Footer */}
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[#FAF7F0]/12 pt-4 text-xs text-[#FAF7F0]/80">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-[#D4A017]" />
                {formatMatchDate(nextMatch.date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#D4A017]" />
                {formatMatchTime(nextMatch.time)} (BST)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#D4A017]" />
                {nextMatch.venue}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Tournament Pulse Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Season snapshot">
        <div className="glass-card rounded-2xl px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FAF7F0]/55">
            Progress
          </p>
          <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-[#FAF7F0]">
            {completedMatches.length}
            <span className="text-sm font-medium text-[#FAF7F0]/50">
              /{data.season.totalMatches}
            </span>
          </p>
          <p className="text-[11px] text-[#FAF7F0]/60">Matches Completed</p>
        </div>

        <div className="glass-card rounded-2xl px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FAF7F0]/55">
            Format
          </p>
          <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-[#FAF7F0]">
            {data.season.oversPerInnings} OV
          </p>
          <p className="text-[11px] text-[#FAF7F0]/60">Per Innings (72 balls)</p>
        </div>

        <div className="glass-card rounded-2xl px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FAF7F0]/55">
            Playoff Rule
          </p>
          <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-[#F2C14E]">
            Top {data.season.topQualifiers}
          </p>
          <p className="text-[11px] text-[#FAF7F0]/60">Advance to Playoffs</p>
        </div>

        <div className="glass-card rounded-2xl px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FAF7F0]/55">
            Qualified ({qualifiedCount})
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 font-display text-xl font-bold text-[#4ADE80]">
            <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-[#D4A017]" />
            <span className="truncate">
              {topTeam ? topTeam.team.shortName : "TBD"}
            </span>
          </p>
          <p className="truncate text-[11px] text-[#FAF7F0]/60">
            {topTeam ? topTeam.team.name.replace("Nourish ", "") : "Race wide open"}
          </p>
        </div>
      </section>

      {/* Quick Actions Strip */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-label="Quick actions">
        <Link
          href="/live"
          id="home-quick-live"
          className="glass-card flex items-center justify-center gap-2 rounded-xl border-[#C81D25]/45 bg-[#C81D25]/12 px-3 py-2.5 font-display text-xs font-bold uppercase tracking-[0.07em] text-[#FAF7F0] transition-colors hover:bg-[#C81D25]/25"
        >
          <span className="h-2 w-2 rounded-full bg-[#C81D25]" />
          <span className="truncate">Live Center</span>
        </Link>
        <Link
          href="/admin/live-scorer"
          id="home-quick-scorer"
          className="glass-card flex items-center justify-center gap-2 rounded-xl border-[#D4A017]/35 px-3 py-2.5 font-display text-xs font-bold uppercase tracking-[0.07em] text-[#F2C14E] transition-colors hover:bg-[#D4A017]/15"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" />
          <span className="truncate">Pro Scorer</span>
        </Link>
        <Link
          href="/stats"
          id="home-quick-stats"
          className="glass-card flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 font-display text-xs font-bold uppercase tracking-[0.07em] text-[#FAF7F0]/90 transition-colors hover:border-[#D4A017]/40 hover:text-[#F2C14E]"
        >
          <BarChart3 className="h-4 w-4 shrink-0 text-[#D4A017]" />
          <span className="truncate">MVP &amp; Stats</span>
        </Link>
        <ShareButton
          title={`NPL ${data.season.label} Points Table`}
          text={shareText}
          label={t.home.shareStandings}
          copiedLabel={t.common.copied}
          className="h-full rounded-xl py-2.5"
        />
      </section>

      {/* Main 2-column grid on desktop: Latest Result + Mini Points Table */}
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {/* LATEST RESULT CARD */}
        {latestResult && (
          <section className="glass-card flex flex-col overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <span className="h-4 w-1 rounded-full bg-[#1E6B3A]" />
                <h2 className="font-display text-sm font-bold uppercase tracking-[0.09em] text-[#FAF7F0] sm:text-base">
                  Latest Result • Match {padMatchNumber(latestResult.matchNumber)}
                </h2>
              </div>
              <Link
                href="/matches"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4A017] transition-colors hover:text-[#F2C14E]"
              >
                All Matches
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
              <div className="flex items-center justify-between text-xs text-[#FAF7F0]/60">
                <span>
                  {formatMatchDate(latestResult.date)} • {latestResult.leg}
                </span>
                <span className="rounded bg-[#1E6B3A]/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]">
                  Final
                </span>
              </div>

              {/* Team Score Lines */}
              <div className="space-y-2.5">
                {[
                  { team: latestTeam1, inn: latestInn1 },
                  { team: latestTeam2, inn: latestInn2 },
                ].map(({ team, inn }, idx) => {
                  const isWinner = team && latestResult.winnerId === team.id;
                  return (
                    <div
                      key={team?.id ?? `latest-team-${idx}`}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                        isWinner
                          ? "border-[#D4A017]/40 bg-[#D4A017]/8"
                          : "border-[#FAF7F0]/8 bg-[#081426]/55"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <TeamBadge team={team} size="sm" />
                        <div className="min-w-0">
                          <p
                            className={`truncate text-sm font-bold ${
                              isWinner ? "text-[#FAF7F0]" : "text-[#FAF7F0]/75"
                            }`}
                          >
                            {team?.name}
                          </p>
                          <p className="text-[11px] text-[#FAF7F0]/55">
                            {isWinner ? "Winner" : team?.shortName}
                          </p>
                        </div>
                      </div>

                      {inn && (
                        <div className="shrink-0 text-right">
                          <p
                            className={`font-display text-xl font-bold leading-none tabular-nums ${
                              isWinner ? "text-[#F2C14E]" : "text-[#FAF7F0]/80"
                            }`}
                          >
                            {inn.runs}/{inn.wickets}
                          </p>
                          <p className="mt-0.5 text-[11px] tabular-nums text-[#FAF7F0]/55">
                            {inn.overs} ov
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {latestResult.resultSummary && (
                <p className="font-display text-sm font-semibold uppercase tracking-[0.06em] text-[#4ADE80]">
                  {latestResult.resultSummary}
                </p>
              )}

              {/* Man of the Match Highlight */}
              {latestResult.motm && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4A017]/40 bg-[#081426]/80 px-3.5 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D4A017]/20 text-[#F2C14E]">
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#D4A017]">
                        Man of the Match
                      </p>
                      <p className="font-display text-lg font-extrabold leading-tight">
                        <PlayerLink
                          playerId={latestResult.motm.playerId}
                          teamId={latestResult.motm.teamId}
                          fallbackName={latestResult.motm.player}
                          gradient
                        />
                      </p>
                    </div>
                  </div>
                  <p className="text-right font-display text-xs font-semibold text-[#F2C14E] sm:text-sm">
                    {latestResult.motm.performance}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href={`/matches/${latestResult.matchNumber}`}
                  id="home-open-latest-center"
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#D4A017] px-3 py-2.5 font-display text-xs font-bold uppercase tracking-[0.08em] text-[#081426] transition-colors hover:bg-[#F2C14E]"
                >
                  Match Center
                  <ChevronRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  id="home-open-latest-scorecard"
                  onClick={() => setSelectedMatch(latestResult)}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#D4A017]/45 bg-[#D4A017]/15 px-3 py-2.5 font-display text-xs font-bold uppercase tracking-[0.08em] text-[#F2C14E] transition-colors hover:bg-[#D4A017] hover:text-[#081426]"
                >
                  Quick Scorecard
                </button>
              </div>
            </div>
          </section>
        )}

        {/* MINI POINTS TABLE */}
        <StandingsTable
          rows={standings}
          variant="mini"
          topQualifiers={data.season.topQualifiers}
        />
      </div>

      {/* Scorecard Modal */}
      <ScorecardModal
        match={selectedMatch}
        data={data}
        onClose={() => setSelectedMatch(null)}
      />
    </div>
  );
}
