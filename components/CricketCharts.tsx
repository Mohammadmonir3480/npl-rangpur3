"use client";

import { useMemo, useState } from "react";
import { Activity, BarChart3, Compass, Users } from "lucide-react";
import type {
  BallEventRecord,
  CentralPlayer,
  PartnershipRecord,
  ShotZone,
} from "@/types/cricket";
import type { Team } from "@/types/tournament";
import { resolvePlayerName } from "@/lib/playerRegistry";

const SHOT_ZONES_CLOCKWISE: { zone: ShotZone; angleDeg: number }[] = [
  { zone: "Straight", angleDeg: -90 },
  { zone: "Mid-Off", angleDeg: -45 },
  { zone: "Cover", angleDeg: 0 },
  { zone: "Point", angleDeg: 45 },
  { zone: "Third Man", angleDeg: 90 },
  { zone: "Fine Leg", angleDeg: 135 },
  { zone: "Mid-Wicket", angleDeg: 180 },
  { zone: "Mid-On", angleDeg: -135 },
];

export interface OverDataPoint {
  over: number;
  runs: number;
  wickets: number;
  cumulative: number;
}

export function buildOverSeries(
  events: BallEventRecord[] | undefined,
  maxOvers: number = 12
): OverDataPoint[] {
  if (!events || events.length === 0) return [];
  const map = new Map<number, { runs: number; wickets: number }>();
  let legalCounter = 0;
  let maxSeenOver = 0;

  for (const ev of events) {
    const overNum = ev.overNumber ?? Math.floor(legalCounter / 6) + 1;
    maxSeenOver = Math.max(maxSeenOver, overNum);
    const cur = map.get(overNum) ?? { runs: 0, wickets: 0 };
    cur.runs += ev.totalRuns;
    if (ev.type === "wicket") cur.wickets += 1;
    map.set(overNum, cur);
    if (ev.legal) legalCounter += 1;
  }

  const limit = Math.min(maxOvers, Math.max(1, maxSeenOver));
  let cum = 0;
  const series: OverDataPoint[] = [];
  for (let ov = 1; ov <= limit; ov++) {
    const entry = map.get(ov) ?? { runs: 0, wickets: 0 };
    cum += entry.runs;
    series.push({ over: ov, runs: entry.runs, wickets: entry.wickets, cumulative: cum });
  }
  return series;
}

/* -------------------------------------------------------------------------- */
/* 1. MANHATTAN CHART (Over-by-over runs bar chart + wicket markers)          */
/* -------------------------------------------------------------------------- */
export function ManhattanChart({
  inn1Series,
  inn2Series,
  team1,
  team2,
  maxOvers = 12,
}: {
  inn1Series: OverDataPoint[];
  inn2Series: OverDataPoint[];
  team1?: Team;
  team2?: Team;
  maxOvers?: number;
}) {
  const [hoverOver, setHoverOver] = useState<number | null>(null);
  const hasData = inn1Series.length > 0 || inn2Series.length > 0;

  if (!hasData) {
    return (
      <div className="glass-card rounded-2xl p-5 text-center">
        <BarChart3 className="mx-auto h-7 w-7 text-[#D4A017]/65" />
        <p className="mt-2 text-xs font-semibold text-[#FAF7F0]">
          Manhattan Chart Requires Ball-by-Ball Data
        </p>
        <p className="mx-auto mt-1 max-w-md text-[11px] text-[#FAF7F0]/60">
          Historical pre-live-scorer matches did not archive over-by-over run splits. Matches scored with the <strong>Pro Live Scorer</strong> populate this comparison chart automatically.
        </p>
      </div>
    );
  }

  const numOvers = Math.max(
    1,
    Math.min(maxOvers, Math.max(inn1Series.length, inn2Series.length))
  );
  const maxRuns = Math.max(
    6,
    ...inn1Series.map((d) => d.runs),
    ...inn2Series.map((d) => d.runs)
  );
  const yCeiling = Math.ceil(maxRuns / 2) * 2 + 2;

  const W = 560;
  const H = 220;
  const padL = 34;
  const padR = 14;
  const padT = 22;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const groupW = plotW / numOvers;
  const barW = Math.min(18, Math.max(6, groupW * 0.34));

  const c1 = "#F2C14E";
  const c2 = "#38BDF8";

  const active1 = hoverOver ? inn1Series.find((d) => d.over === hoverOver) : null;
  const active2 = hoverOver ? inn2Series.find((d) => d.over === hoverOver) : null;

  return (
    <div className="glass-card space-y-3 rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-[0.08em] text-[#D4A017]">
            Manhattan Chart — Runs Per Over
          </h4>
          <p className="text-[11px] text-[#FAF7F0]/55">
            Tap any over bar for breakdown • Red dot = wicket
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#FAF7F0]/85">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F2C14E]" />
            {team1?.name.replace("Nourish ", "") ?? "Inn 1"}
          </span>
          {inn2Series.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[#FAF7F0]/85">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#38BDF8]" />
              {team2?.name.replace("Nourish ", "") ?? "Inn 2"}
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Manhattan over-by-over runs bar chart"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          const label = Math.round(yCeiling * t);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="rgba(250,247,240,0.08)"
                strokeDasharray={t === 0 ? undefined : "3 4"}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize={10}
                fill="rgba(250,247,240,0.5)"
              >
                {label}
              </text>
            </g>
          );
        })}

        {Array.from({ length: numOvers }, (_, i) => {
          const ov = i + 1;
          const d1 = inn1Series.find((d) => d.over === ov);
          const d2 = inn2Series.find((d) => d.over === ov);
          const cx = padL + i * groupW + groupW / 2;
          const isHovered = hoverOver === ov;

          const h1 = d1 ? (d1.runs / yCeiling) * plotH : 0;
          const h2 = d2 ? (d2.runs / yCeiling) * plotH : 0;
          const x1 = inn2Series.length > 0 ? cx - barW - 1.5 : cx - barW / 2;
          const x2 = cx + 1.5;

          return (
            <g
              key={ov}
              onClick={() => setHoverOver(isHovered ? null : ov)}
              onMouseEnter={() => setHoverOver(ov)}
              onMouseLeave={() => setHoverOver(null)}
              className="cursor-pointer"
            >
              {isHovered && (
                <rect
                  x={padL + i * groupW + 1}
                  y={padT}
                  width={groupW - 2}
                  height={plotH}
                  rx={6}
                  fill="rgba(212,160,23,0.09)"
                />
              )}

              {d1 && (
                <>
                  <rect
                    x={x1}
                    y={padT + plotH - h1}
                    width={barW}
                    height={Math.max(2, h1)}
                    rx={3}
                    fill={c1}
                    opacity={isHovered || hoverOver === null ? 0.95 : 0.45}
                  />
                  {Array.from({ length: d1.wickets }).map((__, wi) => (
                    <circle
                      key={`w1-${wi}`}
                      cx={x1 + barW / 2}
                      cy={Math.max(8, padT + plotH - h1 - 7 - wi * 8)}
                      r={3.5}
                      fill="#C81D25"
                      stroke="#FAF7F0"
                      strokeWidth={1}
                    />
                  ))}
                </>
              )}

              {d2 && (
                <>
                  <rect
                    x={x2}
                    y={padT + plotH - h2}
                    width={barW}
                    height={Math.max(2, h2)}
                    rx={3}
                    fill={c2}
                    opacity={isHovered || hoverOver === null ? 0.95 : 0.45}
                  />
                  {Array.from({ length: d2.wickets }).map((__, wi) => (
                    <circle
                      key={`w2-${wi}`}
                      cx={x2 + barW / 2}
                      cy={Math.max(8, padT + plotH - h2 - 7 - wi * 8)}
                      r={3.5}
                      fill="#C81D25"
                      stroke="#FAF7F0"
                      strokeWidth={1}
                    />
                  ))}
                </>
              )}

              <text
                x={cx}
                y={H - 10}
                textAnchor="middle"
                fontSize={10}
                fontWeight={isHovered ? 700 : 500}
                fill={isHovered ? "#F2C14E" : "rgba(250,247,240,0.6)"}
              >
                {ov}
              </text>
            </g>
          );
        })}
      </svg>

      {hoverOver !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4A017]/30 bg-[#081426]/90 px-3 py-2 text-xs">
          <span className="font-display font-bold text-[#F2C14E]">
            Over {hoverOver}
          </span>
          <div className="flex flex-wrap items-center gap-4 text-[#FAF7F0]/85">
            {active1 && (
              <span>
                {team1?.name.replace("Nourish ", "") ?? "Inn 1"}:{" "}
                <strong className="text-[#F2C14E]">{active1.runs}R</strong>
                {active1.wickets > 0 ? ` (${active1.wickets}W)` : ""}
              </span>
            )}
            {active2 && (
              <span>
                {team2?.name.replace("Nourish ", "") ?? "Inn 2"}:{" "}
                <strong className="text-[#38BDF8]">{active2.runs}R</strong>
                {active2.wickets > 0 ? ` (${active2.wickets}W)` : ""}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. WORM CHART (Cumulative run progression line chart + wicket dots)        */
/* -------------------------------------------------------------------------- */
export function WormChart({
  inn1Series,
  inn2Series,
  team1,
  team2,
  maxOvers = 12,
}: {
  inn1Series: OverDataPoint[];
  inn2Series: OverDataPoint[];
  team1?: Team;
  team2?: Team;
  maxOvers?: number;
}) {
  const hasData = inn1Series.length > 0 || inn2Series.length > 0;
  if (!hasData) {
    return (
      <div className="glass-card rounded-2xl p-5 text-center">
        <Activity className="mx-auto h-7 w-7 text-[#38BDF8]/70" />
        <p className="mt-2 text-xs font-semibold text-[#FAF7F0]">
          Worm Progression Chart Requires Ball-by-Ball Logs
        </p>
        <p className="mx-auto mt-1 max-w-md text-[11px] text-[#FAF7F0]/60">
          Cumulative run lines across Overs 1–12 draw automatically for matches scored via the <strong>Pro Live Scorer</strong>.
        </p>
      </div>
    );
  }

  const maxCum = Math.max(
    20,
    ...inn1Series.map((d) => d.cumulative),
    ...inn2Series.map((d) => d.cumulative)
  );
  const yCeiling = Math.ceil(maxCum / 10) * 10;

  const W = 560;
  const H = 225;
  const padL = 38;
  const padR = 26;
  const padT = 20;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOf = (ov: number) => padL + (ov / maxOvers) * plotW;
  const yOf = (val: number) => padT + plotH * (1 - val / yCeiling);

  const buildPath = (series: OverDataPoint[]) => {
    if (series.length === 0) return "";
    return [`M ${xOf(0)} ${yOf(0)}`, ...series.map((d) => `L ${xOf(d.over)} ${yOf(d.cumulative)}`)].join(" ");
  };

  return (
    <div className="glass-card space-y-3 rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-[0.08em] text-[#38BDF8]">
            Worm Chart — Cumulative Run Progression
          </h4>
          <p className="text-[11px] text-[#FAF7F0]/55">
            Overs 1–{maxOvers} chase curve • Red circles mark wicket overs
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#FAF7F0]/85">
            <span className="h-1 w-4 rounded-full bg-[#F2C14E]" />
            {team1?.name.replace("Nourish ", "") ?? "Inn 1"}
          </span>
          {inn2Series.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[#FAF7F0]/85">
              <span className="h-1 w-4 rounded-full bg-[#38BDF8]" />
              {team2?.name.replace("Nourish ", "") ?? "Inn 2"}
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Worm cumulative run progression chart"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="rgba(250,247,240,0.08)"
                strokeDasharray={t === 0 ? undefined : "3 4"}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize={10}
                fill="rgba(250,247,240,0.5)"
              >
                {Math.round(yCeiling * t)}
              </text>
            </g>
          );
        })}

        {Array.from({ length: maxOvers + 1 }, (_, ov) => (
          <text
            key={ov}
            x={xOf(ov)}
            y={H - 10}
            textAnchor="middle"
            fontSize={10}
            fill="rgba(250,247,240,0.55)"
          >
            {ov}
          </text>
        ))}

        {/* Team 1 line */}
        {inn1Series.length > 0 && (
          <g>
            <path
              d={buildPath(inn1Series)}
              fill="none"
              stroke="#F2C14E"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {inn1Series
              .filter((d) => d.wickets > 0)
              .map((d) => (
                <circle
                  key={`worm1-w-${d.over}`}
                  cx={xOf(d.over)}
                  cy={yOf(d.cumulative)}
                  r={4.5}
                  fill="#C81D25"
                  stroke="#FAF7F0"
                  strokeWidth={1.3}
                />
              ))}
            {(() => {
              const last = inn1Series[inn1Series.length - 1];
              return (
                <text
                  x={xOf(last.over) + 6}
                  y={yOf(last.cumulative) + 3}
                  fontSize={11}
                  fontWeight={700}
                  fill="#F2C14E"
                >
                  {last.cumulative}
                </text>
              );
            })()}
          </g>
        )}

        {/* Team 2 line */}
        {inn2Series.length > 0 && (
          <g>
            <path
              d={buildPath(inn2Series)}
              fill="none"
              stroke="#38BDF8"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {inn2Series
              .filter((d) => d.wickets > 0)
              .map((d) => (
                <circle
                  key={`worm2-w-${d.over}`}
                  cx={xOf(d.over)}
                  cy={yOf(d.cumulative)}
                  r={4.5}
                  fill="#C81D25"
                  stroke="#FAF7F0"
                  strokeWidth={1.3}
                />
              ))}
            {(() => {
              const last = inn2Series[inn2Series.length - 1];
              return (
                <text
                  x={xOf(last.over) + 6}
                  y={yOf(last.cumulative) + 14}
                  fontSize={11}
                  fontWeight={700}
                  fill="#38BDF8"
                >
                  {last.cumulative}
                </text>
              );
            })()}
          </g>
        )}
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. DUAL-SIDED PARTNERSHIP CHART                                            */
/* -------------------------------------------------------------------------- */
export function DualPartnershipChart({
  partnerships,
  events,
  players,
  teamName,
}: {
  partnerships: PartnershipRecord[];
  events?: BallEventRecord[];
  players: CentralPlayer[];
  teamName?: string;
}) {
  const enriched = useMemo(() => {
    if (!partnerships || partnerships.length === 0) return [];
    // Compute individual batter contributions inside each wicket partnership using event log when available
    let wktIdx = 0;
    const contribMap = new Map<string, number>();
    if (events && events.length > 0) {
      for (const ev of events) {
        const key = `${wktIdx + 1}:${ev.strikerId}`;
        contribMap.set(key, (contribMap.get(key) ?? 0) + ev.batRuns);
        if (ev.type === "wicket") wktIdx += 1;
      }
    }

    return partnerships.map((p) => {
      const b1Runs = contribMap.get(`${p.wicketNumber}:${p.batter1Id}`);
      const b2Runs = contribMap.get(`${p.wicketNumber}:${p.batter2Id}`);
      const leftVal = b1Runs !== undefined ? b1Runs : Math.round(p.runs / 2);
      const rightVal = b2Runs !== undefined ? b2Runs : Math.max(0, p.runs - leftVal);
      return {
        ...p,
        b1Name: resolvePlayerName(players, p.batter1Id, p.batter1Id),
        b2Name: resolvePlayerName(players, p.batter2Id, p.batter2Id),
        leftVal,
        rightVal,
        exactSplit: b1Runs !== undefined || b2Runs !== undefined,
      };
    });
  }, [partnerships, events, players]);

  if (enriched.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-5 text-center">
        <Users className="mx-auto h-7 w-7 text-[#D4A017]/65" />
        <p className="mt-2 text-xs font-semibold text-[#FAF7F0]">
          Dual-Sided Partnership Chart Unavailable
        </p>
        <p className="mx-auto mt-1 max-w-md text-[11px] text-[#FAF7F0]/60">
          Historical matches lack ball-order logs. Live-scored matches plot exact batter-vs-batter partnership bars here.
        </p>
      </div>
    );
  }

  const maxSide = Math.max(
    1,
    ...enriched.map((p) => Math.max(p.leftVal, p.rightVal))
  );

  return (
    <div className="glass-card space-y-3 rounded-2xl p-4 sm:p-5">
      <div>
        <h4 className="font-display text-sm font-bold uppercase tracking-[0.08em] text-[#D4A017]">
          Dual-Sided Partnership Breakdown
        </h4>
        <p className="text-[11px] text-[#FAF7F0]/55">
          {teamName ? `${teamName} • ` : ""}Each batter&apos;s run contribution per wicket stand
        </p>
      </div>

      <div className="space-y-3">
        {enriched.map((p) => {
          const leftPct = Math.max(4, Math.round((p.leftVal / maxSide) * 100));
          const rightPct = Math.max(4, Math.round((p.rightVal / maxSide) * 100));
          return (
            <div key={`dp-${p.wicketNumber}`} className="space-y-1">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-[11px]">
                <span className="truncate text-right font-semibold text-[#F2C14E]">
                  {p.b1Name} ({p.leftVal})
                </span>
                <span className="rounded bg-[#081426] px-2 py-0.5 font-display text-[10px] font-bold text-[#FAF7F0]">
                  W{p.wicketNumber}: {p.runs} ({p.balls}b)
                </span>
                <span className="truncate text-left font-semibold text-[#4ADE80]">
                  ({p.rightVal}) {p.b2Name}
                </span>
              </div>
              <div className="grid grid-cols-2 items-center gap-1">
                <div className="flex h-3 justify-end overflow-hidden rounded-l-full bg-[#081426]">
                  <div
                    className="h-full rounded-l-full bg-gradient-to-l from-[#D4A017] to-[#F57C00]"
                    style={{ width: `${leftPct}%` }}
                  />
                </div>
                <div className="flex h-3 justify-start overflow-hidden rounded-r-full bg-[#081426]">
                  <div
                    className="h-full rounded-r-full bg-gradient-to-r from-[#1E6B3A] to-[#4ADE80]"
                    style={{ width: `${rightPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. INTERACTIVE WAGON WHEEL (8-sector circular cricket ground diagram)      */
/* -------------------------------------------------------------------------- */
export function WagonWheelChart({
  events,
  title = "Wagon Wheel — Shot Zone Distribution",
}: {
  events?: BallEventRecord[];
  title?: string;
}) {
  const [selectedZone, setSelectedZone] = useState<ShotZone | null>(null);

  const zonedEvents = useMemo(
    () => (events ?? []).filter((e) => Boolean(e.shotZone) && e.batRuns > 0),
    [events]
  );

  const sectorStats = useMemo(() => {
    const map = new Map<
      ShotZone,
      { runs: number; balls: number; singles: number; fours: number; sixes: number }
    >();
    for (const s of SHOT_ZONES_CLOCKWISE) {
      map.set(s.zone, { runs: 0, balls: 0, singles: 0, fours: 0, sixes: 0 });
    }
    for (const ev of zonedEvents) {
      if (!ev.shotZone) continue;
      const cur = map.get(ev.shotZone)!;
      cur.runs += ev.batRuns;
      cur.balls += 1;
      if (ev.batRuns === 6) cur.sixes += 1;
      else if (ev.batRuns === 4) cur.fours += 1;
      else cur.singles += 1;
    }
    return map;
  }, [zonedEvents]);

  if (zonedEvents.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-5 text-center">
        <Compass className="mx-auto h-7 w-7 text-[#4ADE80]/70" />
        <p className="mt-2 text-xs font-semibold text-[#FAF7F0]">
          Wagon Wheel Awaits Shot-Zone Tags
        </p>
        <p className="mx-auto mt-1 max-w-md text-[11px] text-[#FAF7F0]/60">
          Historical Matches 1–9 do not include shot-direction tags. Use the optional 8-sector Shot Zone wheel in <strong>Pro Live Scorer</strong> to plot live Wagon Wheels (1s/2s green, 4s gold, 6s cyan/purple).
        </p>
      </div>
    );
  }

  const cx = 150;
  const cy = 150;
  const boundaryR = 116;

  return (
    <div className="glass-card space-y-3 rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-[0.08em] text-[#4ADE80]">
            {title}
          </h4>
          <p className="text-[11px] text-[#FAF7F0]/55">
            Tap any ground sector to filter runs • {zonedEvents.length} tagged scoring shots
          </p>
        </div>
        <div className="flex items-center gap-2.5 text-[10px] font-bold uppercase">
          <span className="inline-flex items-center gap-1 text-[#4ADE80]">
            <span className="h-2 w-2 rounded-full bg-[#4ADE80]" /> 1s/2s/3s
          </span>
          <span className="inline-flex items-center gap-1 text-[#F2C14E]">
            <span className="h-2 w-2 rounded-full bg-[#F2C14E]" /> 4s
          </span>
          <span className="inline-flex items-center gap-1 text-[#00E5FF]">
            <span className="h-2 w-2 rounded-full bg-[#00E5FF]" /> 6s
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-[300px]">
        <svg viewBox="0 0 300 300" className="w-full" role="img" aria-label="Cricket Wagon Wheel diagram">
          {/* Outfield Turf */}
          <circle cx={cx} cy={cy} r={boundaryR + 12} fill="#0F3522" stroke="rgba(212,160,23,0.45)" strokeWidth={2} />
          <circle cx={cx} cy={cy} r={boundaryR} fill="#164A2E" stroke="rgba(250,247,240,0.22)" strokeWidth={1.5} />
          {/* 30-yard circle */}
          <circle cx={cx} cy={cy} r={58} fill="none" stroke="rgba(250,247,240,0.28)" strokeDasharray="4 4" />

          {/* Sector dividers */}
          {SHOT_ZONES_CLOCKWISE.map((s) => {
            const rad = ((s.angleDeg - 22.5) * Math.PI) / 180;
            return (
              <line
                key={`div-${s.zone}`}
                x1={cx}
                y1={cy}
                x2={cx + Math.cos(rad) * boundaryR}
                y2={cy + Math.sin(rad) * boundaryR}
                stroke="rgba(250,247,240,0.12)"
                strokeWidth={1}
              />
            );
          })}

          {/* Pitch strip */}
          <rect x={cx - 8} y={cy - 22} width={16} height={44} rx={3} fill="#C6A979" opacity={0.85} />

          {/* Plotted shot rays */}
          {zonedEvents.map((ev, idx) => {
            const def = SHOT_ZONES_CLOCKWISE.find((s) => s.zone === ev.shotZone);
            if (!def) return null;
            const spread = ((idx % 5) - 2) * 5;
            const rad = ((def.angleDeg + spread) * Math.PI) / 180;
            const len = ev.batRuns === 6 ? boundaryR + 8 : ev.batRuns === 4 ? boundaryR : 50 + ev.batRuns * 16;
            const color = ev.batRuns === 6 ? "#00E5FF" : ev.batRuns === 4 ? "#F2C14E" : "#4ADE80";
            const dimmed = selectedZone && selectedZone !== ev.shotZone;
            return (
              <line
                key={`ray-${ev.id}`}
                x1={cx}
                y1={cy}
                x2={cx + Math.cos(rad) * len}
                y2={cy + Math.sin(rad) * len}
                stroke={color}
                strokeWidth={ev.batRuns >= 4 ? 2.6 : 1.7}
                opacity={dimmed ? 0.14 : 0.92}
                strokeLinecap="round"
              />
            );
          })}

          {/* Sector labels & click hit targets */}
          {SHOT_ZONES_CLOCKWISE.map((s) => {
            const rad = (s.angleDeg * Math.PI) / 180;
            const lx = cx + Math.cos(rad) * (boundaryR - 18);
            const ly = cy + Math.sin(rad) * (boundaryR - 18);
            const st = sectorStats.get(s.zone)!;
            const isSel = selectedZone === s.zone;
            return (
              <g
                key={`lbl-${s.zone}`}
                onClick={() => setSelectedZone(isSel ? null : s.zone)}
                className="cursor-pointer"
              >
                <circle
                  cx={lx}
                  cy={ly}
                  r={15}
                  fill={isSel ? "#D4A017" : "rgba(8,20,38,0.78)"}
                  stroke={isSel ? "#FAF7F0" : "rgba(212,160,23,0.45)"}
                  strokeWidth={1.2}
                />
                <text
                  x={lx}
                  y={ly + 4}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={700}
                  fill={isSel ? "#081426" : "#FAF7F0"}
                >
                  {st.runs}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selectedZone && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4A017]/35 bg-[#081426]/85 px-3 py-2 text-xs">
          <span className="font-display font-bold uppercase text-[#F2C14E]">
            {selectedZone}
          </span>
          <span className="text-[#FAF7F0]/85">
            {sectorStats.get(selectedZone)?.runs} runs •{" "}
            {sectorStats.get(selectedZone)?.fours}×4 •{" "}
            {sectorStats.get(selectedZone)?.sixes}×6 •{" "}
            {sectorStats.get(selectedZone)?.singles} other
          </span>
        </div>
      )}
    </div>
  );
}
