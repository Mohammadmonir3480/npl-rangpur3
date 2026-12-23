"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowLeftRight } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { TeamBadge } from "@/components/TeamBadge";
import {
  computePairHeadToHead,
  computeTeamComparisonMetrics,
} from "@/lib/comparisonEngine";

function TeamCompareRow({
  label,
  valA,
  valB,
  fmtA,
  fmtB,
  lowerIsBetter = false,
  offset = 0,
}: {
  label: string;
  valA: number | null;
  valB: number | null;
  fmtA: string;
  fmtB: string;
  lowerIsBetter?: boolean;
  offset?: number;
}) {
  const a = Math.max(0, (valA ?? 0) + offset);
  const b = Math.max(0, (valB ?? 0) + offset);
  const sum = a + b;
  const pctA = sum > 0 ? Math.round((a / sum) * 100) : 50;
  const pctB = sum > 0 ? 100 - pctA : 50;

  const hasBoth = valA !== null && valB !== null;
  const aLeads =
    hasBoth && (lowerIsBetter ? (valA as number) < (valB as number) : (valA as number) > (valB as number));
  const bLeads =
    hasBoth && (lowerIsBetter ? (valB as number) < (valA as number) : (valB as number) > (valA as number));

  return (
    <div className="space-y-1.5 py-3">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-xs sm:text-sm">
        <span
          className={`font-display text-base font-bold tabular-nums ${
            aLeads ? "text-[#F2C14E]" : "text-[#FAF7F0]/80"
          }`}
        >
          {fmtA}
        </span>
        <span className="text-center font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#FAF7F0]/55">
          {label}
        </span>
        <span
          className={`text-right font-display text-base font-bold tabular-nums ${
            bLeads ? "text-[#38BDF8]" : "text-[#FAF7F0]/80"
          }`}
        >
          {fmtB}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <div className="flex h-2.5 justify-end overflow-hidden rounded-l-full bg-[#081426]">
          <div
            className="h-full rounded-l-full bg-gradient-to-l from-[#F2C14E] to-[#F57C00]"
            style={{ width: `${pctA}%` }}
          />
        </div>
        <div className="flex h-2.5 justify-start overflow-hidden rounded-r-full bg-[#081426]">
          <div
            className="h-full rounded-r-full bg-gradient-to-r from-[#1565C0] to-[#38BDF8]"
            style={{ width: `${pctB}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function TeamComparePage() {
  const { data, standings } = useSeason();
  const [teamAId, setTeamAId] = useState(data.teams[0]?.id ?? "strikers");
  const [teamBId, setTeamBId] = useState(data.teams[1]?.id ?? "super-kings");

  const mA = useMemo(
    () => computeTeamComparisonMetrics(data, standings, teamAId),
    [data, standings, teamAId]
  );
  const mB = useMemo(
    () => computeTeamComparisonMetrics(data, standings, teamBId),
    [data, standings, teamBId]
  );
  const h2h = useMemo(
    () => computePairHeadToHead(data, teamAId, teamBId),
    [data, teamAId, teamBId]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/tournament"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#FAF7F0]/15 bg-[#081426]/80 px-3 py-2 text-xs font-semibold text-[#FAF7F0]/80 hover:border-[#D4A017]/60 hover:text-[#F2C14E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Tournament Dashboard
        </Link>
        <button
          type="button"
          onClick={() => {
            setTeamAId(teamBId);
            setTeamBId(teamAId);
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/15 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F2C14E]"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          Swap
        </button>
      </div>

      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
          {data.season.label} • Franchise Rivalry Analytics
        </p>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
          Team Comparison
        </h2>
        <p className="text-xs text-[#FAF7F0]/65">
          Full official franchise names • Win %, NRR, Head-to-Head, Highest/Lowest totals, Run Rate &amp; Economy
        </p>
      </div>

      {/* Team Selectors */}
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { id: "compare-team-a", label: "Team A", value: teamAId, set: setTeamAId, metrics: mA, border: "border-[#F2C14E]/50", accent: "text-[#F2C14E]" },
          { id: "compare-team-b", label: "Team B", value: teamBId, set: setTeamBId, metrics: mB, border: "border-[#38BDF8]/50", accent: "text-[#38BDF8]" },
        ].map((slot) => (
          <div key={slot.id} className={`glass-card rounded-2xl border p-4 space-y-3 ${slot.border}`}>
            <label htmlFor={slot.id} className={`block font-display text-[11px] font-bold uppercase tracking-[0.12em] ${slot.accent}`}>
              {slot.label}
            </label>
            <select
              id={slot.id}
              value={slot.value}
              onChange={(e) => slot.set(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2.5 text-sm font-semibold text-[#FAF7F0] focus:border-[#D4A017] focus:outline-none"
            >
              {data.teams.map((tm) => (
                <option key={tm.id} value={tm.id}>
                  {tm.name}
                </option>
              ))}
            </select>
            {slot.metrics && (
              <div className="flex items-center gap-3">
                <TeamBadge team={slot.metrics.team} size="lg" />
                <div>
                  <p className="font-display text-base font-bold uppercase text-[#FAF7F0]">
                    {slot.metrics.team.name}
                  </p>
                  <p className="text-[11px] text-[#FAF7F0]/65">
                    Rank #{slot.metrics.standing?.rank ?? "—"} • {slot.metrics.won}W–{slot.metrics.lost}L ({slot.metrics.winPct.toFixed(0)}%)
                  </p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Head-to-Head Banner (Full Official Team Names) */}
      {mA && mB && (
        <section className="glass-card-elevated rounded-3xl p-5 text-center space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
            Head-to-Head Record (W–L)
          </p>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div>
              <p className="font-display text-sm font-bold text-[#FAF7F0] sm:text-base">
                {mA.team.name}
              </p>
              <p className="font-display text-3xl font-extrabold text-[#F2C14E]">
                {h2h.winsA}
              </p>
            </div>
            <div className="text-xs font-bold text-[#FAF7F0]/55">
              {teamAId === teamBId ? "SAME TEAM" : `${h2h.played} PLAYED`}
            </div>
            <div>
              <p className="font-display text-sm font-bold text-[#FAF7F0] sm:text-base">
                {mB.team.name}
              </p>
              <p className="font-display text-3xl font-extrabold text-[#38BDF8]">
                {h2h.winsB}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Detailed Comparison Bars */}
      {mA && mB && (
        <section className="glass-card rounded-3xl p-5 sm:p-6 divide-y divide-[#FAF7F0]/8">
          <TeamCompareRow
            label="Win %"
            valA={mA.winPct}
            valB={mB.winPct}
            fmtA={`${mA.winPct.toFixed(1)}%`}
            fmtB={`${mB.winPct.toFixed(1)}%`}
          />
          <TeamCompareRow
            label="Net Run Rate"
            valA={mA.nrr}
            valB={mB.nrr}
            fmtA={mA.nrrFormatted}
            fmtB={mB.nrrFormatted}
            offset={3}
          />
          <TeamCompareRow
            label="Highest Total"
            valA={mA.highestTotal}
            valB={mB.highestTotal}
            fmtA={mA.highestTotal !== null ? String(mA.highestTotal) : "—"}
            fmtB={mB.highestTotal !== null ? String(mB.highestTotal) : "—"}
          />
          <TeamCompareRow
            label="Lowest Total"
            valA={mA.lowestTotal}
            valB={mB.lowestTotal}
            fmtA={mA.lowestTotal !== null ? String(mA.lowestTotal) : "—"}
            fmtB={mB.lowestTotal !== null ? String(mB.lowestTotal) : "—"}
          />
          <TeamCompareRow
            label="Batting Run Rate"
            valA={mA.battingRunRate}
            valB={mB.battingRunRate}
            fmtA={mA.battingRunRate.toFixed(2)}
            fmtB={mB.battingRunRate.toFixed(2)}
          />
          <TeamCompareRow
            label="Bowling Economy (Lower Better)"
            valA={mA.bowlingEconomy}
            valB={mB.bowlingEconomy}
            fmtA={mA.bowlingEconomy.toFixed(2)}
            fmtB={mB.bowlingEconomy.toFixed(2)}
            lowerIsBetter
          />
        </section>
      )}
    </div>
  );
}
