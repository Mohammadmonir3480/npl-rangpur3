"use client";

import { useState } from "react";
import Image from "next/image";
import { Calculator, Eye, Info, ShieldCheck, Trophy } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { StandingsTable } from "@/components/StandingsTable";
import { TeamBadge } from "@/components/TeamBadge";
import { ShareButton } from "@/components/ShareButton";
import { buildStandingsShareText } from "@/lib/share";
import { generatePlayoffFixtures } from "@/lib/tournamentEngine";

export default function TablePage() {
  const { data, standings, t } = useSeason();
  const [previewPlayoffs, setPreviewPlayoffs] = useState(true);
  const shareText = buildStandingsShareText(data, standings);
  const { leagueComplete, fixtures: playoffFixtures } = generatePlayoffFixtures(
    standings,
    data.matches,
    previewPlayoffs
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
            {data.season.label} • {t.table.eyebrow}
          </p>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
            {t.table.title}
          </h2>
          <p className="text-xs text-[#FAF7F0]/65">
            Top {data.season.topQualifiers} teams qualify for the NPL Playoffs • {t.table.subtitle}
          </p>
        </div>
        <ShareButton
          title={`NPL ${data.season.label} Points Table`}
          text={shareText}
          label={t.table.shareTable}
          copiedLabel={t.common.copied}
        />
      </div>

      {/* Full Broadcast Points Table */}
      <StandingsTable
        rows={standings}
        variant="full"
        topQualifiers={data.season.topQualifiers}
      />

      {/* Playoff Scenario Preview with Official NPL Trophy & Auto Fixtures */}
      <section className="glass-card-elevated relative overflow-hidden rounded-2xl p-4 sm:p-6" aria-label="Playoff scenario">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative mx-auto flex h-32 w-28 shrink-0 items-center justify-center sm:mx-0 sm:h-40 sm:w-32">
            <div
              className="pointer-events-none absolute inset-0 rounded-full opacity-45 blur-xl"
              style={{
                background: "radial-gradient(circle, #D4A017 0%, transparent 70%)",
              }}
            />
            <Image
              src="/images/npl-trophy.png"
              alt="Official Nourish Premier League Championship Trophy"
              width={128}
              height={170}
              className="relative h-full w-auto object-contain drop-shadow-[0_10px_24px_rgba(212,160,23,0.35)]"
            />
          </div>

          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#D4A017]" />
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0] sm:text-base">
                  {t.table.playoffBracket}
                </h3>
              </div>
              <button
                type="button"
                id="toggle-playoff-preview"
                onClick={() => setPreviewPlayoffs((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] transition-colors ${
                  previewPlayoffs || leagueComplete
                    ? "border-[#D4A017]/60 bg-[#D4A017]/20 text-[#F2C14E]"
                    : "border-[#FAF7F0]/15 bg-[#081426] text-[#FAF7F0]/65"
                }`}
              >
                <Eye className="h-3 w-3" />
                {leagueComplete
                  ? "Locked (League Done)"
                  : previewPlayoffs
                  ? "Projected Matchups: ON"
                  : "Preview Projected"}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {standings.slice(0, 3).map((row) => (
                <div
                  key={`playoff-${row.team.id}`}
                  className={`rounded-xl border p-3 ${
                    row.qualified
                      ? "border-[#D4A017]/50 bg-[#D4A017]/10"
                      : "border-[#1E6B3A]/45 bg-[#1E6B3A]/12"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                    <span className={row.qualified ? "text-[#F2C14E]" : "text-[#4ADE80]"}>
                      Seed #{row.rank}
                    </span>
                    <span className="text-[#FAF7F0]/70">
                      {row.qualified ? "CLINCHED (Q)" : "IN ZONE"}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    <TeamBadge team={row.team} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#FAF7F0]">
                        {row.team.name}
                      </p>
                      <p className="text-[11px] tabular-nums text-[#FAF7F0]/60">
                        {row.points} Pts • {row.nrrFormatted}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Auto-Generated Playoff Fixtures (Matches 13–16) */}
            <div className="grid gap-2 border-t border-[#FAF7F0]/10 pt-3 sm:grid-cols-2">
              {playoffFixtures.map((fx) => (
                <div
                  key={fx.matchId}
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    fx.stage === "final"
                      ? "border-[#D4A017]/45 bg-[#D4A017]/10"
                      : "border-[#FAF7F0]/10 bg-[#081426]/70"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
                    <span>Match {fx.matchNumber} • {fx.leg}</span>
                    {!leagueComplete && previewPlayoffs && (
                      <span className="text-[#FAF7F0]/45">PREVIEW</span>
                    )}
                  </div>
                  <p className="mt-0.5 font-semibold text-[#FAF7F0]">
                    {fx.team1Label} <span className="text-[#D4A017]">vs</span> {fx.team2Label}
                  </p>
                  <p className="text-[10px] text-[#FAF7F0]/55">{fx.description}</p>
                </div>
              ))}
            </div>

            {standings[3] && (
              <p className="text-xs text-[#FAF7F0]/65">
                Bubble watch: <strong className="text-[#FAF7F0]">{standings[3].team.name}</strong> ({standings[3].points} pts, {standings[3].nrrFormatted}) trails #{standings[2].rank} {standings[2].team.name} ({standings[2].points} pts, {standings[2].nrrFormatted}) for the final playoff berth.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* NRR Audit Breakdown Cards */}
      <section className="space-y-3" aria-label="Net Run Rate breakdown">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-[#D4A017]" />
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
            Net Run Rate Breakdown
          </h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {standings.map((row) => (
            <div
              key={row.team.id}
              className="glass-card rounded-2xl p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <TeamBadge team={row.team} size="sm" />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold text-[#FAF7F0]">
                      {row.team.name}
                      {row.qualified && (
                        <ShieldCheck
                          className="h-4 w-4 text-[#D4A017]"
                          aria-label="Qualified"
                        />
                      )}
                    </p>
                    <p className="text-[11px] text-[#FAF7F0]/55">
                      Rank #{row.rank} • {row.points} Pts
                    </p>
                  </div>
                </div>
                <span
                  className={`font-display text-lg font-bold tabular-nums ${
                    row.nrr >= 0 ? "text-[#4ADE80]" : "text-[#F87171]"
                  }`}
                >
                  {row.nrrFormatted}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#FAF7F0]/10 pt-3 text-xs">
                <div className="rounded-xl bg-[#081426]/65 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/50">
                    Runs / Overs For
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold tabular-nums text-[#FAF7F0]">
                    {row.runsFor} / {row.oversFor} ov
                  </p>
                  <p className="text-[11px] tabular-nums text-[#FAF7F0]/55">
                    RR: {row.runRateFor.toFixed(3)}
                  </p>
                </div>

                <div className="rounded-xl bg-[#081426]/65 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/50">
                    Runs / Overs Agst
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold tabular-nums text-[#FAF7F0]">
                    {row.runsAgainst} / {row.oversAgainst} ov
                  </p>
                  <p className="text-[11px] tabular-nums text-[#FAF7F0]/55">
                    RR: {row.runRateAgainst.toFixed(3)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Rule Note */}
      <div className="glass-card flex items-start gap-3 rounded-2xl p-4 text-xs leading-relaxed text-[#FAF7F0]/75">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A017]" />
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-[0.08em] text-[#F2C14E]">
            Official Cricket NRR Rule
          </p>
          <p className="mt-1">
            {data.season.nrrRule} Formula:{" "}
            <span className="font-semibold text-[#FAF7F0]">
              (Total Runs Scored ÷ Total Overs Faced) − (Total Runs Conceded ÷ Total Overs Bowled)
            </span>
            . Win = {data.season.pointsSystem.win} pts, Tie/NR ={" "}
            {data.season.pointsSystem.tie} pt, Loss = {data.season.pointsSystem.loss} pts.
          </p>
        </div>
      </div>
    </div>
  );
}
