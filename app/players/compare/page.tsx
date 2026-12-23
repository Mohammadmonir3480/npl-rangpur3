"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowLeftRight, Trophy } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { TeamBadge } from "@/components/TeamBadge";
import { buildPlayerProfile } from "@/lib/playerProfileEngine";

interface CompareRowProps {
  label: string;
  valA: number | null;
  valB: number | null;
  fmtA: string;
  fmtB: string;
  lowerIsBetter?: boolean;
}

function CompareRow({
  label,
  valA,
  valB,
  fmtA,
  fmtB,
  lowerIsBetter = false,
}: CompareRowProps) {
  const a = valA ?? 0;
  const b = valB ?? 0;
  const total = a + b;
  const pctA = total > 0 ? Math.round((a / total) * 100) : 50;
  const pctB = total > 0 ? 100 - pctA : 50;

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
            bLeads ? "text-[#4ADE80]" : "text-[#FAF7F0]/80"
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
            className="h-full rounded-r-full bg-gradient-to-r from-[#1E6B3A] to-[#4ADE80]"
            style={{ width: `${pctB}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function PlayerComparePage() {
  const { data } = useSeason();
  const players = useMemo(
    () =>
      [...(data.players ?? [])].sort((a, b) =>
        a.fullName.localeCompare(b.fullName)
      ),
    [data.players]
  );

  const defaultA =
    players.find((p) => p.playerId === "pl_ashraful")?.playerId ??
    players[0]?.playerId ??
    "";
  const defaultB =
    players.find((p) => p.playerId === "pl_imran_khan")?.playerId ??
    players[1]?.playerId ??
    "";

  const [playerAId, setPlayerAId] = useState(defaultA);
  const [playerBId, setPlayerBId] = useState(defaultB);

  const profA = useMemo(
    () => (playerAId ? buildPlayerProfile(data, playerAId) : null),
    [data, playerAId]
  );
  const profB = useMemo(
    () => (playerBId ? buildPlayerProfile(data, playerBId) : null),
    [data, playerBId]
  );

  const mvpA = profA?.mvpRow?.totalMvpPts ?? 0;
  const mvpB = profB?.mvpRow?.totalMvpPts ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/players"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#FAF7F0]/15 bg-[#081426]/80 px-3 py-2 text-xs font-semibold text-[#FAF7F0]/80 hover:border-[#D4A017]/60 hover:text-[#F2C14E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Player Dashboard
        </Link>
        <button
          type="button"
          onClick={() => {
            setPlayerAId(playerBId);
            setPlayerBId(playerAId);
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/15 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F2C14E]"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          Swap
        </button>
      </div>

      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
          {data.season.label} • Head-to-Head Player Analytics
        </p>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
          Player Comparison
        </h2>
        <p className="text-xs text-[#FAF7F0]/65">
          Compare any two NPL players side-by-side across batting, bowling, fielding &amp; MVP ranking
        </p>
      </div>

      {/* Selector Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          {
            label: "Player A",
            id: "compare-player-a",
            value: playerAId,
            onChange: setPlayerAId,
            prof: profA,
            border: "border-[#F2C14E]/50",
            accent: "text-[#F2C14E]",
          },
          {
            label: "Player B",
            id: "compare-player-b",
            value: playerBId,
            onChange: setPlayerBId,
            prof: profB,
            border: "border-[#4ADE80]/50",
            accent: "text-[#4ADE80]",
          },
        ].map((slot) => (
          <div key={slot.id} className={`glass-card rounded-2xl border p-4 space-y-3 ${slot.border}`}>
            <label htmlFor={slot.id} className={`block font-display text-[11px] font-bold uppercase tracking-[0.12em] ${slot.accent}`}>
              {slot.label}
            </label>
            <select
              id={slot.id}
              value={slot.value}
              onChange={(e) => slot.onChange(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2.5 text-sm font-semibold text-[#FAF7F0] focus:border-[#D4A017] focus:outline-none"
            >
              {players.map((p) => {
                const tm = data.teams.find((t) => t.id === p.teamId);
                return (
                  <option key={p.playerId} value={p.playerId}>
                    {p.fullName} — {tm?.name ?? p.teamId}
                  </option>
                );
              })}
            </select>
            {slot.prof && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <TeamBadge team={slot.prof.team} size="sm" />
                  <div className="min-w-0">
                    <Link
                      href={`/players/${slot.prof.player.playerId}`}
                      className="block truncate font-display text-sm font-bold text-[#FAF7F0] hover:underline"
                    >
                      {slot.prof.player.fullName}
                    </Link>
                    <p className="truncate text-[11px] text-[#FAF7F0]/60">
                      {slot.prof.team.name} • {slot.prof.player.role}
                    </p>
                  </div>
                </div>
                {slot.prof.mvpRank && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#D4A017]/20 px-2 py-1 font-display text-xs font-bold text-[#F2C14E]">
                    <Trophy className="h-3 w-3" />#{slot.prof.mvpRank}
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Comparison Matrix */}
      {profA && profB && (
        <section className="glass-card-elevated rounded-3xl p-5 sm:p-6 divide-y divide-[#FAF7F0]/8">
          <CompareRow
            label="Matches"
            valA={profA.batting.matches}
            valB={profB.batting.matches}
            fmtA={String(profA.batting.matches)}
            fmtB={String(profB.batting.matches)}
          />
          <CompareRow
            label="Total Runs"
            valA={profA.batting.runs}
            valB={profB.batting.runs}
            fmtA={String(profA.batting.runs)}
            fmtB={String(profB.batting.runs)}
          />
          <CompareRow
            label="Batting Avg"
            valA={profA.batting.average}
            valB={profB.batting.average}
            fmtA={profA.batting.average !== null ? profA.batting.average.toFixed(2) : "—"}
            fmtB={profB.batting.average !== null ? profB.batting.average.toFixed(2) : "—"}
          />
          <CompareRow
            label="Strike Rate"
            valA={profA.batting.strikeRate}
            valB={profB.batting.strikeRate}
            fmtA={profA.batting.strikeRate !== null ? profA.batting.strikeRate.toFixed(1) : "—"}
            fmtB={profB.batting.strikeRate !== null ? profB.batting.strikeRate.toFixed(1) : "—"}
          />
          <CompareRow
            label="Fours (4s)"
            valA={profA.batting.fours}
            valB={profB.batting.fours}
            fmtA={String(profA.batting.fours)}
            fmtB={String(profB.batting.fours)}
          />
          <CompareRow
            label="Sixes (6s)"
            valA={profA.batting.sixes}
            valB={profB.batting.sixes}
            fmtA={String(profA.batting.sixes)}
            fmtB={String(profB.batting.sixes)}
          />
          <CompareRow
            label="Wickets"
            valA={profA.bowling.wickets}
            valB={profB.bowling.wickets}
            fmtA={String(profA.bowling.wickets)}
            fmtB={String(profB.bowling.wickets)}
          />
          <CompareRow
            label="Economy (Lower Better)"
            valA={profA.bowling.economy}
            valB={profB.bowling.economy}
            fmtA={profA.bowling.economy !== null ? profA.bowling.economy.toFixed(2) : "—"}
            fmtB={profB.bowling.economy !== null ? profB.bowling.economy.toFixed(2) : "—"}
            lowerIsBetter
          />
          <CompareRow
            label="Fielding Dismissals"
            valA={profA.fielding.totalDismissals}
            valB={profB.fielding.totalDismissals}
            fmtA={String(profA.fielding.totalDismissals)}
            fmtB={String(profB.fielding.totalDismissals)}
          />
          <CompareRow
            label="Man of the Match"
            valA={profA.motmAwards}
            valB={profB.motmAwards}
            fmtA={`${profA.motmAwards}×`}
            fmtB={`${profB.motmAwards}×`}
          />
          <CompareRow
            label="NPL MVP Points"
            valA={mvpA}
            valB={mvpB}
            fmtA={`${mvpA} pts`}
            fmtB={`${mvpB} pts`}
          />
        </section>
      )}
    </div>
  );
}
