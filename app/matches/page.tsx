"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, CalendarDays, ChevronRight, Clock, Flame, Trophy } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { getTeamById } from "@/lib/seasons";
import {
  formatMatchDateShort,
  formatMatchTime,
  padMatchNumber,
} from "@/lib/format";
import { TeamBadge } from "@/components/TeamBadge";
import { PlayerLink } from "@/components/PlayerLink";
import { ScorecardModal } from "@/components/ScorecardModal";
import { ShareButton } from "@/components/ShareButton";
import { buildMatchShareText } from "@/lib/share";
import type { Match } from "@/types/tournament";

type FilterTab = "all" | "completed" | "upcoming";

export default function MatchesPage() {
  const router = useRouter();
  const { data } = useSeason();
  const [filter, setFilter] = useState<FilterTab>("all");
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  const counts = useMemo(() => {
    const completed = data.matches.filter((m) => m.status === "completed").length;
    const upcoming = data.matches.filter((m) => m.status === "upcoming").length;
    return { all: data.matches.length, completed, upcoming };
  }, [data.matches]);

  const filteredMatches = useMemo(() => {
    const list = [...data.matches].sort((a, b) => a.matchNumber - b.matchNumber);
    if (filter === "completed") return list.filter((m) => m.status === "completed");
    if (filter === "upcoming") return list.filter((m) => m.status === "upcoming");
    return list;
  }, [data.matches, filter]);

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: counts.all },
    { id: "completed", label: "Completed", count: counts.completed },
    { id: "upcoming", label: "Upcoming", count: counts.upcoming },
  ];

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
            {data.season.label} Schedule
          </p>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
            Fixtures &amp; Results
          </h2>
          <p className="text-xs text-[#FAF7F0]/65">
            {data.season.leagueMatches} League • {data.season.playoffMatches} Playoffs • {data.season.finalMatches} Grand Final • Tap any match for full Match Center
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        className="glass-card grid grid-cols-3 gap-1.5 rounded-2xl p-1.5"
        role="tablist"
        aria-label="Filter matches"
      >
        {tabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              id={`matches-filter-${tab.id}`}
              onClick={() => setFilter(tab.id)}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 font-display text-xs font-bold uppercase tracking-[0.08em] transition-all sm:text-sm ${
                active
                  ? "bg-[#D4A017] text-[#081426] shadow-md"
                  : "text-[#FAF7F0]/70 hover:bg-[#FAF7F0]/5 hover:text-[#FAF7F0]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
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

      {/* Match Cards Grid */}
      <div className="grid gap-3.5 md:grid-cols-2">
        {filteredMatches.map((match) => {
          const team1 = getTeamById(data, match.team1Id);
          const team2 = getTeamById(data, match.team2Id);
          const inn1 = match.innings?.find((i) => i.teamId === team1?.id);
          const inn2 = match.innings?.find((i) => i.teamId === team2?.id);
          const isCompleted = match.status === "completed";
          const isFinal = match.stage === "final";
          const isPlayoff = match.stage === "playoff";

          return (
            <article
              key={match.id}
              id={`match-card-${padMatchNumber(match.matchNumber)}`}
              onClick={() => router.push(`/matches/${match.matchNumber}`)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  router.push(`/matches/${match.matchNumber}`);
                }
              }}
              role="link"
              tabIndex={0}
              className={`glass-card group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-4 transition-all hover:-translate-y-0.5 hover:border-[#D4A017]/50 focus:outline-none focus:ring-2 focus:ring-[#D4A017]/60 ${
                isFinal ? "border-[#D4A017]/45" : ""
              }`}
            >
              {isFinal && (
                <div className="absolute inset-x-0 top-0 h-[2px] broadcast-gold-rule" />
              )}

              {/* Header */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em]">
                  <span className="font-display font-bold text-[#D4A017]">
                    Match {padMatchNumber(match.matchNumber)}
                  </span>
                  <span className="text-[#FAF7F0]/30">•</span>
                  <span className="text-[#FAF7F0]/70">{match.leg}</span>
                </div>

                {isCompleted ? (
                  <span className="rounded-md bg-[#1E6B3A]/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]">
                    Final
                  </span>
                ) : isFinal ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#D4A017]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F2C14E]">
                    <Trophy className="h-3 w-3" />
                    Grand Final
                  </span>
                ) : isPlayoff ? (
                  <span className="rounded-md bg-[#102542] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
                    Playoff
                  </span>
                ) : match.matchNumber === 9 ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#C81D25]/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]">
                    <Flame className="h-3 w-3 text-[#F2C14E]" />
                    Next
                  </span>
                ) : (
                  <span className="rounded-md bg-[#FAF7F0]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/65">
                    Upcoming
                  </span>
                )}
              </div>

              {/* Teams & Scores */}
              <div className="space-y-2">
                {[
                  { team: team1, label: match.team1Label, inn: inn1 },
                  { team: team2, label: match.team2Label, inn: inn2 },
                ].map(({ team, label, inn }, idx) => {
                  const isWinner = isCompleted && team && match.winnerId === team.id;
                  return (
                    <div
                      key={`${match.id}-t-${idx}`}
                      className="flex items-center justify-between gap-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <TeamBadge
                          team={team}
                          fallbackLabel={isFinal ? "FIN" : "TBD"}
                          size="sm"
                        />
                        <span
                          className={`truncate text-sm ${
                            isWinner
                              ? "font-bold text-[#FAF7F0]"
                              : isCompleted
                              ? "font-medium text-[#FAF7F0]/70"
                              : "font-semibold text-[#FAF7F0]/90"
                          }`}
                        >
                          {team?.name ?? label ?? "TBD"}
                        </span>
                      </div>

                      {inn ? (
                        <div className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
                          <span
                            className={`font-display text-lg font-bold ${
                              isWinner ? "text-[#F2C14E]" : "text-[#FAF7F0]/75"
                            }`}
                          >
                            {inn.runs}/{inn.wickets}
                          </span>
                          <span className="text-[11px] text-[#FAF7F0]/50">
                            ({inn.overs})
                          </span>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Footer */}
              <div className="mt-3.5 border-t border-[#FAF7F0]/10 pt-2.5">
                {isCompleted ? (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#4ADE80]">
                        {match.resultSummary}
                      </p>
                      {match.motm && (
                        <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-[#FAF7F0]/70">
                          <Award className="h-3.5 w-3.5 shrink-0 text-[#D4A017]" />
                          <span className="font-semibold text-[#D4A017]">
                            Man of the Match:
                          </span>
                          <PlayerLink
                            playerId={match.motm.playerId}
                            teamId={match.motm.teamId}
                            fallbackName={match.motm.player}
                            gradient
                          />
                          <span className="truncate text-[#FAF7F0]/60">
                            ({match.motm.performance})
                          </span>
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <ShareButton
                        title={`NPL Match ${padMatchNumber(match.matchNumber)}`}
                        text={buildMatchShareText(data, match)}
                        label="Share"
                        copiedLabel="OK"
                        compact
                      />
                      <Link
                        href={`/matches/${match.matchNumber}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex shrink-0 items-center gap-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#D4A017] transition-transform group-hover:translate-x-0.5"
                      >
                        Center
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#FAF7F0]/65">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5 text-[#D4A017]" />
                        {formatMatchDateShort(match.date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#D4A017]" />
                        {formatMatchTime(match.time)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {match.highlightTag && (
                        <span className="font-semibold text-[#F2C14E]">
                          {match.highlightTag}
                        </span>
                      )}
                      <ShareButton
                        title={`NPL Match ${padMatchNumber(match.matchNumber)}`}
                        text={buildMatchShareText(data, match)}
                        label="Share"
                        copiedLabel="OK"
                        compact
                      />
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })}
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
