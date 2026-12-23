"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award, CalendarDays, ExternalLink, Info, MapPin, X } from "lucide-react";
import { Match, Team, TournamentData } from "@/types/tournament";
import { getTeamById } from "@/lib/seasons";
import { formatMatchDate, formatMatchTime, padMatchNumber } from "@/lib/format";
import { TeamBadge } from "./TeamBadge";
import { PlayerLink } from "./PlayerLink";

interface ScorecardModalProps {
  match: Match | null;
  data: TournamentData;
  onClose: () => void;
}

export function ScorecardModal({ match, data, onClose }: ScorecardModalProps) {
  const [tabSelection, setTabSelection] = useState<{
    matchId: string | null;
    idx: number;
  }>({ matchId: null, idx: 0 });

  const activeInningsIdx =
    match && tabSelection.matchId === match.id ? tabSelection.idx : 0;

  const setActiveInningsIdx = (idx: number) => {
    if (!match) return;
    setTabSelection({ matchId: match.id, idx });
  };

  useEffect(() => {
    if (!match) return;
    let closedViaPop = false;
    const modalState = { nplModal: "scorecard", id: match.id };
    window.history.pushState(modalState, "");

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onPopState = () => {
      closedViaPop = true;
      onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPopState);
      if (!closedViaPop && window.history.state?.nplModal === "scorecard") {
        window.history.back();
      }
    };
  }, [match, onClose]);

  if (!match) return null;

  const team1 = getTeamById(data, match.team1Id);
  const team2 = getTeamById(data, match.team2Id);
  const motmTeam = match.motm ? getTeamById(data, match.motm.teamId) : undefined;
  const inningsList = match.innings ?? [];
  const activeInnings = inningsList[activeInningsIdx] ?? inningsList[0];

  const getInningsForTeam = (team?: Team) =>
    team ? inningsList.find((i) => i.teamId === team.id) : undefined;

  const battingTeam = activeInnings
    ? getTeamById(data, activeInnings.teamId)
    : undefined;
  const bowlingTeam =
    activeInnings && battingTeam
      ? battingTeam.id === team1?.id
        ? team2
        : team1
      : undefined;

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-[#030914]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scorecard-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-in glass-card-elevated relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[2px] w-full broadcast-gold-rule" />

        {/* Mobile drag handle indicator */}
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-[#FAF7F0]/25" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#FAF7F0]/10 px-5 pb-4 pt-3 sm:pt-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#D4A017]">
              <span>Match {padMatchNumber(match.matchNumber)}</span>
              <span className="text-[#FAF7F0]/30">•</span>
              <span>{match.leg}</span>
              <span className="rounded bg-[#1E6B3A]/35 px-1.5 py-0.5 text-[10px] text-[#FAF7F0]">
                Final
              </span>
            </div>
            <h2
              id="scorecard-modal-title"
              className="mt-1 font-display text-xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-2xl"
            >
              {team1?.name ?? "TBD"} vs {team2?.name ?? "TBD"}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#FAF7F0]/65">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5 text-[#D4A017]" />
                {formatMatchDate(match.date)} • {formatMatchTime(match.time)}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#D4A017]" />
                {match.venue}
              </span>
            </div>
          </div>

          <button
            type="button"
            id="scorecard-close-button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FAF7F0]/15 bg-[#081426]/80 text-[#FAF7F0]/80 transition-colors hover:border-[#D4A017]/60 hover:text-[#FAF7F0]"
            aria-label="Close scorecard"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {/* Scoreboard strip */}
          <div className="grid grid-cols-2 gap-3">
            {[team1, team2].map((team, idx) => {
              const inn = getInningsForTeam(team);
              const isWinner = team && match.winnerId === team.id;
              return (
                <div
                  key={team?.id ?? `scorecard-team-${idx}`}
                  className={`flex flex-col gap-2 rounded-xl border p-3.5 ${
                    isWinner
                      ? "border-[#D4A017]/50 bg-[#D4A017]/10"
                      : "border-[#FAF7F0]/10 bg-[#081426]/70"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <TeamBadge team={team} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#FAF7F0] sm:text-sm">
                        {team?.shortName ?? "TBD"}
                      </p>
                      <p className="truncate text-[11px] text-[#FAF7F0]/60">
                        {team?.name.replace("Nourish ", "")}
                      </p>
                    </div>
                  </div>
                  {inn ? (
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`font-display text-2xl font-bold tabular-nums sm:text-3xl ${
                          isWinner ? "text-[#F2C14E]" : "text-[#FAF7F0]"
                        }`}
                      >
                        {inn.runs}/{inn.wickets}
                      </span>
                      <span className="text-xs tabular-nums text-[#FAF7F0]/65">
                        ({inn.overs} ov)
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-[#FAF7F0]/50">—</span>
                  )}
                  {inn?.allOut && (
                    <span className="text-[10px] font-medium text-[#D4A017]">
                      All out • {data.season.oversPerInnings}.0 ov NRR rule
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Result summary */}
          {match.resultSummary && (
            <div className="rounded-xl border border-[#1E6B3A]/50 bg-[#1E6B3A]/20 px-4 py-2.5 text-center font-display text-sm font-semibold uppercase tracking-[0.06em] text-[#FAF7F0]">
              {match.resultSummary}
            </div>
          )}

          {/* Man of the Match highlight */}
          {match.motm && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4A017]/20 text-[#F2C14E]">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#D4A017]">
                    Man of the Match
                  </p>
                  <p className="font-display text-lg font-extrabold leading-tight">
                    <PlayerLink
                      playerId={match.motm.playerId}
                      teamId={match.motm.teamId}
                      fallbackName={match.motm.player}
                      gradient
                      onClick={onClose}
                    />
                    {motmTeam && (
                      <span className="ml-2 text-xs font-medium text-[#FAF7F0]/70">
                        ({motmTeam.name})
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="text-right font-display text-xs font-semibold tabular-nums text-[#F2C14E] sm:text-sm">
                {match.motm.performance}
              </div>
            </div>
          )}

          {/* Full Match Center shortcut */}
          <Link
            href={`/matches/${match.matchNumber}`}
            onClick={onClose}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/12 px-4 py-2 font-display text-xs font-bold uppercase tracking-[0.08em] text-[#F2C14E] transition-colors hover:bg-[#D4A017] hover:text-[#081426]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Full 10-Section Match Center
          </Link>

          {/* Match notes */}
          {match.notes && (
            <p className="flex items-start gap-2 rounded-lg bg-[#081426]/60 px-3.5 py-2.5 text-xs text-[#FAF7F0]/75">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4A017]" />
              <span>{match.notes}</span>
            </p>
          )}

          {/* Innings switcher tabs */}
          {inningsList.length > 0 && (
            <div>
              <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-[#081426]/90 p-1">
                {inningsList.map((inn, idx) => {
                  const t = getTeamById(data, inn.teamId);
                  const active = idx === activeInningsIdx;
                  return (
                    <button
                      key={inn.teamId}
                      type="button"
                      onClick={() => setActiveInningsIdx(idx)}
                      className={`rounded-lg px-3 py-2 font-display text-xs font-semibold uppercase tracking-[0.06em] transition-colors sm:text-sm ${
                        active
                          ? "bg-[#D4A017] text-[#081426]"
                          : "text-[#FAF7F0]/70 hover:text-[#FAF7F0]"
                      }`}
                    >
                      {t?.shortName ?? inn.teamId} {inn.runs}/{inn.wickets}
                    </button>
                  );
                })}
              </div>

              {activeInnings && (
                <div className="space-y-4">
                  {/* Batting Table */}
                  <section className="overflow-hidden rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/65">
                    <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#102542]/50 px-4 py-2.5">
                      <h3 className="font-display text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017]">
                        {battingTeam?.name ?? "Batting"} — Batting
                      </h3>
                      <span className="font-display text-xs font-semibold tabular-nums text-[#FAF7F0]">
                        {activeInnings.runs}/{activeInnings.wickets} ({activeInnings.overs} ov)
                      </span>
                    </div>

                    {activeInnings.batting.length > 0 ? (
                      <div className="divide-y divide-[#FAF7F0]/6">
                        <div className="grid grid-cols-[1fr_auto] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#FAF7F0]/50">
                          <span>Batter</span>
                          <span>Runs</span>
                        </div>
                        {activeInnings.batting.map((b, i) => (
                          <div
                            key={`${b.name}-${i}`}
                            className="grid grid-cols-[1fr_auto] items-center gap-2 px-4 py-2.5 text-sm"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <PlayerLink
                                  playerId={b.playerId}
                                  teamId={activeInnings.teamId}
                                  fallbackName={b.name}
                                  className="font-medium text-[#FAF7F0]"
                                  onClick={onClose}
                                />
                                {b.notOut && (
                                  <span className="ml-0.5 text-[#D4A017]">*</span>
                                )}
                                {b.notOut && (
                                  <span className="rounded bg-[#D4A017]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#F2C14E]">
                                    NOT OUT
                                  </span>
                                )}
                              </div>
                              {(b.dismissal || b.fours !== undefined || b.ones !== undefined || b.notes) && (
                                <span className="block text-[11px] text-[#FAF7F0]/55">
                                  {[
                                    b.dismissal && b.dismissal !== "Not Out" ? b.dismissal : null,
                                    b.fours !== undefined || b.ones !== undefined
                                      ? `${b.fours ?? 0}×4, ${b.ones ?? 0}×1`
                                      : null,
                                    b.notes ?? null,
                                  ]
                                    .filter(Boolean)
                                    .join(" • ")}
                                </span>
                              )}
                            </div>
                            <span className="font-display text-base font-bold tabular-nums text-[#FAF7F0]">
                              {b.runs}
                              {b.notOut ? "*" : ""}
                            </span>
                          </div>
                        ))}

                        {activeInnings.extras !== undefined && (
                          <div className="flex items-center justify-between bg-[#102542]/25 px-4 py-2 text-xs text-[#FAF7F0]/75">
                            <span>Extras</span>
                            <span className="font-display text-sm font-semibold tabular-nums text-[#FAF7F0]">
                              {activeInnings.extras}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between bg-[#102542]/45 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF7F0]">
                          <span>
                            Total ({activeInnings.wickets} wkts, {activeInnings.overs} ov)
                          </span>
                          <span className="font-display text-base font-bold tabular-nums text-[#F2C14E]">
                            {activeInnings.runs}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="px-4 py-5 text-center text-xs text-[#FAF7F0]/55">
                        Full batting card was not archived for this match. Verified innings total ({activeInnings.runs}/{activeInnings.wickets} in {activeInnings.overs} ov) is applied to standings &amp; NRR.
                      </div>
                    )}
                  </section>

                  {/* Bowling Table */}
                  {(() => {
                    const hasOvers = activeInnings.bowlingByOpponent.some((b) =>
                      Boolean(b.overs)
                    );
                    const hasEcon = activeInnings.bowlingByOpponent.some(
                      (b) => b.economy !== undefined
                    );
                    const gridCols =
                      hasOvers && hasEcon
                        ? "grid-cols-[1fr_38px_32px_62px_48px]"
                        : hasOvers
                        ? "grid-cols-[1fr_44px_40px_68px]"
                        : "grid-cols-[1fr_48px_72px]";

                    return (
                      <section className="overflow-hidden rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/65">
                        <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#102542]/50 px-4 py-2.5">
                          <h3 className="font-display text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017]">
                            {bowlingTeam?.name ?? "Opposition"} — Bowling
                          </h3>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/55">
                            {hasOvers && hasEcon
                              ? "O • M • W/R • ECON"
                              : hasOvers
                              ? "O • M • W/R"
                              : "M • W/R"}
                          </span>
                        </div>

                        {activeInnings.bowlingByOpponent.length > 0 ? (
                          <div className="divide-y divide-[#FAF7F0]/6">
                            <div
                              className={`grid ${gridCols} gap-1 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#FAF7F0]/50`}
                            >
                              <span>Bowler</span>
                              {hasOvers && <span className="text-right">O</span>}
                              <span className="text-right">M</span>
                              <span className="text-right">W/R</span>
                              {hasEcon && <span className="text-right">Econ</span>}
                            </div>
                            {activeInnings.bowlingByOpponent.map((bowler, i) => (
                              <div
                                key={`${bowler.name}-${i}`}
                                className={`grid ${gridCols} items-center gap-1 px-4 py-2.5 text-sm`}
                              >
                                <span className="truncate font-medium text-[#FAF7F0]">
                                  <PlayerLink
                                    playerId={bowler.playerId}
                                    teamId={bowlingTeam?.id}
                                    fallbackName={bowler.name}
                                    onClick={onClose}
                                  />
                                </span>
                                {hasOvers && (
                                  <span className="text-right font-display text-xs tabular-nums text-[#FAF7F0]/75 sm:text-sm">
                                    {bowler.overs ?? "—"}
                                  </span>
                                )}
                                <span className="text-right font-display text-xs tabular-nums text-[#FAF7F0]/75 sm:text-sm">
                                  {bowler.maidens ?? 0}
                                </span>
                                <span className="text-right font-display text-sm font-bold tabular-nums text-[#F2C14E] sm:text-base">
                                  {bowler.runs !== undefined
                                    ? `${bowler.wickets}/${bowler.runs}`
                                    : `${bowler.wickets} wkt`}
                                </span>
                                {hasEcon && (
                                  <span className="text-right font-display text-xs tabular-nums text-[#FAF7F0]/70">
                                    {bowler.economy !== undefined
                                      ? bowler.economy.toFixed(2)
                                      : "—"}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="px-4 py-5 text-center text-xs text-[#FAF7F0]/55">
                            Individual bowling figures were not archived for this match.
                          </div>
                        )}
                      </section>
                    );
                  })()}

                  {activeInnings.scorecardPartial && (
                    <p className="text-center text-[11px] text-[#FAF7F0]/50">
                      Key recorded performances shown above. Official match totals are verified for points table &amp; NRR.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
