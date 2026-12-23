"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { StandingRow } from "@/types/tournament";
import { TeamBadge } from "./TeamBadge";

interface StandingsTableProps {
  rows: StandingRow[];
  variant?: "mini" | "full";
  topQualifiers?: number;
}

export function StandingsTable({
  rows,
  variant = "full",
  topQualifiers = 3,
}: StandingsTableProps) {
  const isMini = variant === "mini";

  return (
    <div className="glass-card overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-[#D4A017]" />
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.09em] text-[#FAF7F0] sm:text-base">
            {isMini ? "Points Table" : "Official Standings"}
          </h2>
        </div>

        {isMini ? (
          <Link
            href="/table"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4A017] transition-colors hover:text-[#F2C14E]"
          >
            Full Table
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <span className="rounded-md border border-[#1E6B3A]/60 bg-[#1E6B3A]/25 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
            Top {topQualifiers} Playoff Zone
          </span>
        )}
      </div>

      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full min-w-[340px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#FAF7F0]/10 bg-[#081426]/65 font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-[#FAF7F0]/60">
              <th className="w-10 py-2.5 pl-4 pr-1 text-center sm:pl-5">#</th>
              <th className="py-2.5 pr-2">Team</th>
              <th className="w-9 py-2.5 text-center">P</th>
              <th className="w-9 py-2.5 text-center">W</th>
              <th className="w-9 py-2.5 text-center">L</th>
              {!isMini && (
                <>
                  <th className="hidden py-2.5 text-center md:table-cell">For</th>
                  <th className="hidden py-2.5 text-center md:table-cell">Agst</th>
                </>
              )}
              <th className="w-11 py-2.5 text-center text-[#F2C14E]">Pts</th>
              <th className="py-2.5 pl-2 pr-4 text-right sm:pr-5">NRR</th>
              {!isMini && (
                <th className="hidden py-2.5 pr-5 text-center sm:table-cell">Form</th>
              )}
            </tr>
          </thead>

          <tbody>
            {rows.map((row, idx) => {
              const isLastPlayoffSpot = idx === topQualifiers - 1;
              const isPositiveNRR = row.nrr >= 0;

              return (
                <tr
                  key={row.team.id}
                  className={`transition-colors hover:bg-[#FAF7F0]/[0.04] ${
                    row.inPlayoffZone ? "bg-[#1E6B3A]/[0.06]" : "bg-[#C81D25]/[0.03]"
                  } ${
                    isLastPlayoffSpot
                      ? "border-b-2 border-dashed border-[#D4A017]/55"
                      : "border-b border-[#FAF7F0]/8 last:border-b-0"
                  }`}
                >
                  <td className="py-3 pl-4 pr-1 text-center sm:pl-5">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-display text-xs font-bold tabular-nums ${
                        row.rank === 1
                          ? "bg-[#D4A017]/20 text-[#F2C14E]"
                          : row.inPlayoffZone
                          ? "bg-[#1E6B3A]/25 text-[#FAF7F0]"
                          : "bg-[#FAF7F0]/8 text-[#FAF7F0]/60"
                      }`}
                    >
                      {row.rank}
                    </span>
                  </td>

                  <td className="py-3 pr-2">
                    <div className="flex items-center gap-2.5">
                      <TeamBadge team={row.team} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-[#FAF7F0] sm:text-sm">
                            {isMini ? row.team.name.replace("Nourish ", "") : row.team.name}
                          </span>
                          {row.qualified && (
                            <span
                              className="inline-flex h-4.5 min-w-[18px] shrink-0 items-center justify-center rounded bg-[#D4A017] px-1 font-display text-[10px] font-bold leading-none text-[#081426] shadow-sm"
                              title="Qualified for Playoffs"
                              aria-label="Qualified"
                            >
                              Q
                            </span>
                          )}
                        </div>
                        {!isMini && (
                          <span className="text-[11px] text-[#FAF7F0]/55">
                            {row.team.shortName} • C: {row.team.captain}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-3 text-center font-display text-sm tabular-nums text-[#FAF7F0]/85">
                    {row.played}
                  </td>
                  <td className="py-3 text-center font-display text-sm font-semibold tabular-nums text-[#FAF7F0]">
                    {row.won}
                  </td>
                  <td className="py-3 text-center font-display text-sm tabular-nums text-[#FAF7F0]/65">
                    {row.lost}
                  </td>

                  {!isMini && (
                    <>
                      <td className="hidden py-3 text-center font-display text-xs tabular-nums text-[#FAF7F0]/75 md:table-cell">
                        {row.runsFor}/{row.oversFor}
                      </td>
                      <td className="hidden py-3 text-center font-display text-xs tabular-nums text-[#FAF7F0]/75 md:table-cell">
                        {row.runsAgainst}/{row.oversAgainst}
                      </td>
                    </>
                  )}

                  <td className="py-3 text-center font-display text-base font-bold tabular-nums text-[#F2C14E]">
                    {row.points}
                  </td>

                  <td className="py-3 pl-2 pr-4 text-right font-display text-xs font-bold tabular-nums sm:pr-5 sm:text-sm">
                    <span
                      className={
                        isPositiveNRR ? "text-[#4ADE80]" : "text-[#F87171]"
                      }
                    >
                      {row.nrrFormatted}
                    </span>
                  </td>

                  {!isMini && (
                    <td className="hidden py-3 pr-5 sm:table-cell">
                      <div className="flex items-center justify-center gap-1">
                        {row.form.map((res, i) => (
                          <span
                            key={`${row.team.id}-form-${i}`}
                            className={`inline-flex h-5 w-5 items-center justify-center rounded font-display text-[10px] font-bold ${
                              res === "W"
                                ? "bg-[#1E6B3A] text-[#FAF7F0]"
                                : res === "L"
                                ? "bg-[#C81D25] text-[#FAF7F0]"
                                : "bg-[#FAF7F0]/20 text-[#FAF7F0]"
                            }`}
                          >
                            {res}
                          </span>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Playoff line legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-2.5 text-[11px] text-[#FAF7F0]/60 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#D4A017] font-display text-[9px] font-bold text-[#081426]">
              Q
            </span>
            Qualified
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-[2px] w-4 border-t-2 border-dashed border-[#D4A017]/70" />
            Top {topQualifiers} Playoff Cutoff
          </span>
        </div>
        <span className="text-[10px] uppercase tracking-wider text-[#FAF7F0]/50">
          Win 2 • Tie/NR 1 • All-out = 12.0 ov
        </span>
      </div>
    </div>
  );
}
