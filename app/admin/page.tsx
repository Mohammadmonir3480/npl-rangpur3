"use client";

import { useMemo, useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  Cloud,
  CloudOff,
  Database,
  Download,
  Edit3,
  Plus,
  Radio,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { LiveScorer } from "@/components/LiveScorer";
import { ballsToOvers } from "@/lib/standings";
import { getTeamById } from "@/lib/seasons";
import { padMatchNumber } from "@/lib/format";
import type {
  BattingEntry,
  BowlingEntry,
  Match,
  TournamentData,
} from "@/types/tournament";

type AdminTab = "scorer" | "edit" | "data";

function oversInputToBalls(oversStr: string): number {
  const clean = oversStr.trim();
  if (!clean.includes(".")) return Math.max(0, Number(clean) * 6);
  const [ov, b] = clean.split(".");
  return Math.max(0, Number(ov) * 6 + Math.min(5, Number(b)));
}

const CUSTOM_PLAYER_VALUE = "__custom__";

interface BattingRowDraft {
  name: string;
  isCustom: boolean;
  runs: string;
  fours: string;
  notOut: boolean;
  dismissal: string;
}

interface BowlingRowDraft {
  name: string;
  isCustom: boolean;
  overs: string;
  maidens: string;
  runs: string;
  wickets: string;
}

function toBattingDraft(entries: BattingEntry[] | undefined, squadNames: Set<string>): BattingRowDraft[] {
  return (entries ?? []).map((b) => ({
    name: b.name,
    isCustom: !squadNames.has(b.name.replace(/\s*\(C\)\s*$/i, "")),
    runs: String(b.runs),
    fours: b.fours !== undefined ? String(b.fours) : "",
    notOut: Boolean(b.notOut),
    dismissal: b.dismissal ?? "",
  }));
}

function toBowlingDraft(entries: BowlingEntry[] | undefined, squadNames: Set<string>): BowlingRowDraft[] {
  return (entries ?? []).map((bw) => ({
    name: bw.name,
    isCustom: !squadNames.has(bw.name.replace(/\s*\(C\)\s*$/i, "")),
    overs: bw.overs ?? "",
    maidens: String(bw.maidens ?? 0),
    runs: bw.runs !== undefined ? String(bw.runs) : "",
    wickets: String(bw.wickets),
  }));
}

function toBattingEntries(rows: BattingRowDraft[]): BattingEntry[] {
  return rows
    .filter((r) => r.name.trim().length > 0)
    .map((r) => {
      const entry: BattingEntry = {
        name: r.name.trim(),
        runs: Math.max(0, Number(r.runs) || 0),
      };
      if (r.notOut) entry.notOut = true;
      if (r.fours.trim() !== "") entry.fours = Math.max(0, Number(r.fours) || 0);
      if (r.dismissal.trim()) entry.dismissal = r.dismissal.trim();
      return entry;
    });
}

function toBowlingEntries(rows: BowlingRowDraft[]): BowlingEntry[] {
  return rows
    .filter((r) => r.name.trim().length > 0)
    .map((r) => {
      const oversTrim = r.overs.trim();
      const runsVal = r.runs.trim() !== "" ? Math.max(0, Number(r.runs) || 0) : undefined;
      const balls = oversTrim ? oversInputToBalls(oversTrim) : 0;
      const econ =
        runsVal !== undefined && balls > 0
          ? Number((runsVal / (balls / 6)).toFixed(2))
          : undefined;
      const entry: BowlingEntry = {
        name: r.name.trim(),
        wickets: Math.max(0, Number(r.wickets) || 0),
        maidens: Math.max(0, Number(r.maidens) || 0),
      };
      if (oversTrim) entry.overs = oversTrim;
      if (runsVal !== undefined) entry.runs = runsVal;
      if (econ !== undefined) entry.economy = econ;
      return entry;
    });
}

export default function AdminPage() {
  const {
    data,
    t,
    hasCustomEdits,
    cloudConfigured,
    cloudSynced,
    cloudMessage,
    updateMatch,
    replaceSeasonData,
    resetSeasonData,
    seedCloudFromJson,
  } = useSeason();
  const [activeTab, setActiveTab] = useState<AdminTab>("scorer");
  const [toast, setToast] = useState<string | null>(null);
  const [seeding, setSeeding] = useState<boolean>(false);

  const initialMatch =
    data.matches.find((m) => m.status === "upcoming") ?? data.matches[0];

  const getSquadSet = (teamId: string) => {
    const team = getTeamById(data, teamId);
    return new Set((team?.squad ?? []).map((p) => p.name));
  };

  const [editMatchId, setEditMatchId] = useState<string>(initialMatch?.id ?? "");
  const editMatch = data.matches.find((m) => m.id === editMatchId) ?? data.matches[0];

  const [team1Id, setTeam1Id] = useState<string>(initialMatch?.team1Id ?? data.teams[0].id);
  const [team2Id, setTeam2Id] = useState<string>(initialMatch?.team2Id ?? data.teams[1].id);
  const [r1, setR1] = useState<string>(String(initialMatch?.innings?.[0]?.runs ?? 0));
  const [w1, setW1] = useState<string>(String(initialMatch?.innings?.[0]?.wickets ?? 0));
  const [o1, setO1] = useState<string>(initialMatch?.innings?.[0]?.overs ?? "12.0");
  const [e1, setE1] = useState<string>(String(initialMatch?.innings?.[0]?.extras ?? 0));
  const [ao1, setAo1] = useState<boolean>(Boolean(initialMatch?.innings?.[0]?.allOut));
  const [bat1Rows, setBat1Rows] = useState<BattingRowDraft[]>(() =>
    toBattingDraft(initialMatch?.innings?.[0]?.batting, getSquadSet(initialMatch?.team1Id ?? data.teams[0].id))
  );
  const [bowl1Rows, setBowl1Rows] = useState<BowlingRowDraft[]>(() =>
    toBowlingDraft(initialMatch?.innings?.[0]?.bowlingByOpponent, getSquadSet(initialMatch?.team2Id ?? data.teams[1].id))
  );

  const [r2, setR2] = useState<string>(String(initialMatch?.innings?.[1]?.runs ?? 0));
  const [w2, setW2] = useState<string>(String(initialMatch?.innings?.[1]?.wickets ?? 0));
  const [o2, setO2] = useState<string>(initialMatch?.innings?.[1]?.overs ?? "12.0");
  const [e2, setE2] = useState<string>(String(initialMatch?.innings?.[1]?.extras ?? 0));
  const [ao2, setAo2] = useState<boolean>(Boolean(initialMatch?.innings?.[1]?.allOut));
  const [bat2Rows, setBat2Rows] = useState<BattingRowDraft[]>(() =>
    toBattingDraft(initialMatch?.innings?.[1]?.batting, getSquadSet(initialMatch?.team2Id ?? data.teams[1].id))
  );
  const [bowl2Rows, setBowl2Rows] = useState<BowlingRowDraft[]>(() =>
    toBowlingDraft(initialMatch?.innings?.[1]?.bowlingByOpponent, getSquadSet(initialMatch?.team1Id ?? data.teams[0].id))
  );

  const [motmName, setMotmName] = useState<string>(initialMatch?.motm?.player ?? "");
  const [motmTeamId, setMotmTeamId] = useState<string>(initialMatch?.motm?.teamId ?? "");
  const [motmPerf, setMotmPerf] = useState<string>(initialMatch?.motm?.performance ?? "");
  const [notes, setNotes] = useState<string>(initialMatch?.notes ?? "");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const team1 = getTeamById(data, team1Id);
  const team2 = getTeamById(data, team2Id);

  const bothSquadOptions = useMemo(() => {
    const t1List = (team1?.squad ?? []).map((p) => ({
      name: p.name,
      teamId: team1!.id,
      teamShort: team1!.shortName,
    }));
    const t2List = (team2?.squad ?? []).map((p) => ({
      name: p.name,
      teamId: team2!.id,
      teamShort: team2!.shortName,
    }));
    return [...t1List, ...t2List];
  }, [team1, team2]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadMatchIntoForm = (id: string) => {
    setEditMatchId(id);
    const m = data.matches.find((x) => x.id === id);
    if (!m) return;
    const t1 = m.team1Id ?? data.teams[0].id;
    const t2 = m.team2Id ?? data.teams[1].id;
    setTeam1Id(t1);
    setTeam2Id(t2);

    const inn1 = m.innings?.[0];
    const inn2 = m.innings?.[1];
    setR1(String(inn1?.runs ?? 0));
    setW1(String(inn1?.wickets ?? 0));
    setO1(inn1?.overs ?? "12.0");
    setE1(String(inn1?.extras ?? 0));
    setAo1(Boolean(inn1?.allOut));
    setBat1Rows(toBattingDraft(inn1?.batting, getSquadSet(inn1?.teamId ?? t1)));
    setBowl1Rows(toBowlingDraft(inn1?.bowlingByOpponent, getSquadSet(inn1?.teamId === t1 ? t2 : t1)));

    setR2(String(inn2?.runs ?? 0));
    setW2(String(inn2?.wickets ?? 0));
    setO2(inn2?.overs ?? "12.0");
    setE2(String(inn2?.extras ?? 0));
    setAo2(Boolean(inn2?.allOut));
    setBat2Rows(toBattingDraft(inn2?.batting, getSquadSet(inn2?.teamId ?? t2)));
    setBowl2Rows(toBowlingDraft(inn2?.bowlingByOpponent, getSquadSet(inn2?.teamId === t2 ? t1 : t2)));

    setMotmName(m.motm?.player ?? "");
    setMotmTeamId(m.motm?.teamId ?? "");
    setMotmPerf(m.motm?.performance ?? "");
    setNotes(m.notes ?? "");
  };

  const handleSaveEditedMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMatch) return;
    if (team1Id === team2Id) {
      showToast("Please select two different teams.");
      return;
    }
    const runs1 = Math.max(0, Number(r1) || 0);
    const wkts1 = Math.min(10, Math.max(0, Number(w1) || 0));
    const balls1 = oversInputToBalls(o1);
    const allOut1 = ao1 || wkts1 >= 10;

    const runs2 = Math.max(0, Number(r2) || 0);
    const wkts2 = Math.min(10, Math.max(0, Number(w2) || 0));
    const balls2 = oversInputToBalls(o2);
    const allOut2 = ao2 || wkts2 >= 10;

    let winnerId: string | undefined;
    let tie = false;
    let resultSummary = "Match Tied";
    if (runs1 > runs2) {
      winnerId = team1Id;
      resultSummary = `${team1?.name ?? "Team 1"} won by ${runs1 - runs2} run${runs1 - runs2 === 1 ? "" : "s"}`;
    } else if (runs2 > runs1) {
      winnerId = team2Id;
      const wktsLeft = Math.max(1, 10 - wkts2);
      resultSummary = `${team2?.name ?? "Team 2"} won by ${wktsLeft} wicket${wktsLeft === 1 ? "" : "s"}`;
    } else {
      tie = true;
    }

    const resolvedMotmTeam =
      motmTeamId ||
      bothSquadOptions.find((o) => o.name === motmName)?.teamId ||
      winnerId ||
      team1Id;

    const updated: Match = {
      ...editMatch,
      team1Id,
      team2Id,
      status: "completed",
      winnerId,
      tie,
      resultSummary,
      notes: notes.trim() || undefined,
      motm: motmName.trim()
        ? {
            player: motmName.trim(),
            teamId: resolvedMotmTeam,
            performance: motmPerf.trim() || "Match-winning performance",
          }
        : undefined,
      innings: [
        {
          teamId: team1Id,
          runs: runs1,
          wickets: wkts1,
          overs: ballsToOvers(balls1),
          balls: balls1,
          allOut: allOut1,
          extras: Math.max(0, Number(e1) || 0),
          batting: toBattingEntries(bat1Rows),
          bowlingByOpponent: toBowlingEntries(bowl1Rows),
        },
        {
          teamId: team2Id,
          runs: runs2,
          wickets: wkts2,
          overs: ballsToOvers(balls2),
          balls: balls2,
          allOut: allOut2,
          extras: Math.max(0, Number(e2) || 0),
          batting: toBattingEntries(bat2Rows),
          bowlingByOpponent: toBowlingEntries(bowl2Rows),
        },
      ],
    };

    updateMatch(updated);
    showToast(t.admin.savedToast);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `npl_${data.season.id}_data.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported updated tournament JSON!");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as TournamentData;
      if (!parsed.teams || !parsed.matches || !parsed.season) {
        showToast("Invalid NPL JSON format.");
        return;
      }
      replaceSeasonData(parsed);
      showToast("Imported backup JSON successfully!");
    } catch {
      showToast("Could not parse JSON file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSeedCloud = async () => {
    setSeeding(true);
    const res = await seedCloudFromJson();
    setSeeding(false);
    if (res.ok) {
      showToast("Firestore seeded from data/npl_season4_data.json!");
    } else {
      showToast(res.error ?? "Could not seed Firestore.");
    }
  };

  const tabs: { id: AdminTab; label: string; icon: typeof Radio }[] = [
    { id: "scorer", label: t.admin.liveScorerTab, icon: Radio },
    { id: "edit", label: t.admin.editMatchTab, icon: Edit3 },
    { id: "data", label: t.admin.dataToolsTab, icon: Database },
  ];

  const renderPlayerEditor = (
    label: string,
    batRows: BattingRowDraft[],
    setBatRows: React.Dispatch<React.SetStateAction<BattingRowDraft[]>>,
    batSquad: string[],
    bowlRows: BowlingRowDraft[],
    setBowlRows: React.Dispatch<React.SetStateAction<BowlingRowDraft[]>>,
    bowlSquad: string[]
  ) => (
    <div className="space-y-3 border-t border-[#FAF7F0]/10 pt-3">
      {/* Batting rows */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
            {label} Batting ({batRows.length})
          </span>
          <button
            type="button"
            onClick={() =>
              setBatRows((prev) => [
                ...prev,
                {
                  name: batSquad[0] ?? "",
                  isCustom: false,
                  runs: "0",
                  fours: "",
                  notOut: false,
                  dismissal: "",
                },
              ])
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#D4A017]/40 bg-[#D4A017]/10 px-2 py-0.5 text-[10px] font-bold text-[#F2C14E]"
          >
            <Plus className="h-3 w-3" /> Add Batter
          </button>
        </div>

        {batRows.map((row, idx) => (
          <div
            key={`${label}-bat-${idx}`}
            className="grid grid-cols-[1fr_52px_46px_auto_auto] items-center gap-1.5"
          >
            {row.isCustom ? (
              <input
                type="text"
                placeholder="New player name"
                value={row.name}
                onChange={(e) =>
                  setBatRows((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                  )
                }
                className="rounded border border-[#D4A017]/50 bg-[#081426] px-2 py-1 text-[11px] text-[#FAF7F0]"
              />
            ) : (
              <select
                value={row.name}
                onChange={(e) => {
                  const val = e.target.value;
                  setBatRows((prev) =>
                    prev.map((r, i) =>
                      i === idx
                        ? val === CUSTOM_PLAYER_VALUE
                          ? { ...r, name: "", isCustom: true }
                          : { ...r, name: val }
                        : r
                    )
                  );
                }}
                className="rounded border border-[#FAF7F0]/15 bg-[#081426] px-2 py-1 text-[11px] text-[#FAF7F0]"
              >
                <option value="">Player...</option>
                {batSquad.map((p) => (
                  <option key={p} value={p} className="bg-[#081426]">
                    {p}
                  </option>
                ))}
                <option value={CUSTOM_PLAYER_VALUE} className="bg-[#081426] text-[#F2C14E]">
                  + Add new player
                </option>
              </select>
            )}
            <input
              type="number"
              min={0}
              placeholder="R"
              title="Runs"
              value={row.runs}
              onChange={(e) =>
                setBatRows((prev) =>
                  prev.map((r, i) => (i === idx ? { ...r, runs: e.target.value } : r))
                )
              }
              className="rounded border border-[#FAF7F0]/15 bg-[#081426] px-1.5 py-1 text-center font-display text-xs text-[#FAF7F0]"
            />
            <input
              type="number"
              min={0}
              placeholder="4s"
              title="Fours"
              value={row.fours}
              onChange={(e) =>
                setBatRows((prev) =>
                  prev.map((r, i) => (i === idx ? { ...r, fours: e.target.value } : r))
                )
              }
              className="rounded border border-[#FAF7F0]/15 bg-[#081426] px-1.5 py-1 text-center font-display text-xs text-[#FAF7F0]"
            />
            <label className="flex items-center gap-0.5 text-[10px] text-[#FAF7F0]/75" title="Not Out">
              <input
                type="checkbox"
                checked={row.notOut}
                onChange={(e) =>
                  setBatRows((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, notOut: e.target.checked } : r
                    )
                  )
                }
                className="accent-[#D4A017]"
              />
              *
            </label>
            <button
              type="button"
              onClick={() => setBatRows((prev) => prev.filter((_, i) => i !== idx))}
              className="cursor-pointer rounded p-1 text-[#F87171]/80 hover:text-[#F87171]"
              aria-label="Remove batter"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Bowling rows */}
      <div className="space-y-2 border-t border-[#FAF7F0]/8 pt-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]">
            Opposition Bowling ({bowlRows.length})
          </span>
          <button
            type="button"
            onClick={() =>
              setBowlRows((prev) => [
                ...prev,
                {
                  name: bowlSquad[0] ?? "",
                  isCustom: false,
                  overs: "3.0",
                  maidens: "0",
                  runs: "0",
                  wickets: "0",
                },
              ])
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#4ADE80]/40 bg-[#1E6B3A]/20 px-2 py-0.5 text-[10px] font-bold text-[#4ADE80]"
          >
            <Plus className="h-3 w-3" /> Add Bowler
          </button>
        </div>

        {bowlRows.map((row, idx) => (
          <div
            key={`${label}-bowl-${idx}`}
            className="grid grid-cols-[1fr_44px_34px_42px_38px_auto] items-center gap-1"
          >
            {row.isCustom ? (
              <input
                type="text"
                placeholder="New bowler"
                value={row.name}
                onChange={(e) =>
                  setBowlRows((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                  )
                }
                className="rounded border border-[#4ADE80]/50 bg-[#081426] px-2 py-1 text-[11px] text-[#FAF7F0]"
              />
            ) : (
              <select
                value={row.name}
                onChange={(e) => {
                  const val = e.target.value;
                  setBowlRows((prev) =>
                    prev.map((r, i) =>
                      i === idx
                        ? val === CUSTOM_PLAYER_VALUE
                          ? { ...r, name: "", isCustom: true }
                          : { ...r, name: val }
                        : r
                    )
                  );
                }}
                className="rounded border border-[#FAF7F0]/15 bg-[#081426] px-1.5 py-1 text-[11px] text-[#FAF7F0]"
              >
                <option value="">Bowler...</option>
                {bowlSquad.map((p) => (
                  <option key={p} value={p} className="bg-[#081426]">
                    {p}
                  </option>
                ))}
                <option value={CUSTOM_PLAYER_VALUE} className="bg-[#081426] text-[#4ADE80]">
                  + Add new player
                </option>
              </select>
            )}
            <input
              type="text"
              placeholder="O"
              title="Overs"
              value={row.overs}
              onChange={(e) =>
                setBowlRows((prev) =>
                  prev.map((r, i) => (i === idx ? { ...r, overs: e.target.value } : r))
                )
              }
              className="rounded border border-[#FAF7F0]/15 bg-[#081426] px-1 py-1 text-center font-display text-xs text-[#FAF7F0]"
            />
            <input
              type="number"
              min={0}
              placeholder="M"
              title="Maidens"
              value={row.maidens}
              onChange={(e) =>
                setBowlRows((prev) =>
                  prev.map((r, i) => (i === idx ? { ...r, maidens: e.target.value } : r))
                )
              }
              className="rounded border border-[#FAF7F0]/15 bg-[#081426] px-1 py-1 text-center font-display text-xs text-[#FAF7F0]"
            />
            <input
              type="number"
              min={0}
              placeholder="R"
              title="Runs Conceded"
              value={row.runs}
              onChange={(e) =>
                setBowlRows((prev) =>
                  prev.map((r, i) => (i === idx ? { ...r, runs: e.target.value } : r))
                )
              }
              className="rounded border border-[#FAF7F0]/15 bg-[#081426] px-1 py-1 text-center font-display text-xs text-[#FAF7F0]"
            />
            <input
              type="number"
              min={0}
              max={10}
              placeholder="W"
              title="Wickets"
              value={row.wickets}
              onChange={(e) =>
                setBowlRows((prev) =>
                  prev.map((r, i) => (i === idx ? { ...r, wickets: e.target.value } : r))
                )
              }
              className="rounded border border-[#FAF7F0]/15 bg-[#081426] px-1 py-1 text-center font-display text-xs text-[#4ADE80]"
            />
            <button
              type="button"
              onClick={() => setBowlRows((prev) => prev.filter((_, i) => i !== idx))}
              className="cursor-pointer rounded p-1 text-[#F87171]/80 hover:text-[#F87171]"
              aria-label="Remove bowler"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
            {data.season.label} • {t.admin.eyebrow}
          </p>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
            {t.admin.title}
          </h2>
          <p className="text-xs text-[#FAF7F0]/65">{t.admin.subtitle}</p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
            cloudConfigured
              ? "border-[#4ADE80]/50 bg-[#1E6B3A]/25 text-[#4ADE80]"
              : "border-[#D4A017]/40 bg-[#081426]/80 text-[#F2C14E]"
          }`}
        >
          {cloudConfigured ? (
            <>
              <Cloud className="h-3.5 w-3.5" />
              {cloudSynced ? "Cloud Live Sync" : "Cloud Configured"}
            </>
          ) : (
            <>
              <CloudOff className="h-3.5 w-3.5" />
              Local Mode
            </>
          )}
        </span>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#4ADE80]/50 bg-[#1E6B3A]/35 px-4 py-2.5 text-xs font-semibold text-[#FAF7F0]">
          <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="glass-card grid grid-cols-3 gap-1 rounded-2xl p-1.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              id={`admin-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-1.5 py-2.5 font-display text-[11px] font-bold uppercase tracking-[0.05em] transition-all sm:px-2 sm:text-xs sm:tracking-[0.07em] ${
                active
                  ? "bg-[#D4A017] text-[#081426] shadow-md"
                  : "text-[#FAF7F0]/70 hover:text-[#FAF7F0]"
              }`}
            >
              <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:block" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "scorer" && <LiveScorer />}

      {activeTab === "edit" && (
        <form
          onSubmit={handleSaveEditedMatch}
          className="glass-card space-y-5 rounded-2xl p-4 sm:p-5"
        >
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#D4A017]">
              Select Match (1–16)
            </label>
            <select
              value={editMatchId}
              onChange={(e) => loadMatchIntoForm(e.target.value)}
              className="w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2.5 text-sm font-semibold text-[#FAF7F0]"
            >
              {data.matches.map((m) => (
                <option key={m.id} value={m.id} className="bg-[#081426]">
                  Match {padMatchNumber(m.matchNumber)} — {m.leg} ({m.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Innings 1 */}
            <div className="space-y-3 rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/65 p-4">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-[#D4A017]">
                1st Innings Batting
              </p>
              <select
                value={team1Id}
                onChange={(e) => setTeam1Id(e.target.value)}
                className="w-full rounded-lg border border-[#FAF7F0]/15 bg-[#102542]/70 px-2.5 py-2 text-xs font-semibold text-[#FAF7F0]"
              >
                {data.teams.map((tm) => (
                  <option key={tm.id} value={tm.id} className="bg-[#081426]">
                    {tm.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-4 gap-2">
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Runs
                  <input
                    type="number"
                    min={0}
                    value={r1}
                    onChange={(e) => setR1(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2 py-1.5 font-display text-sm text-[#FAF7F0]"
                  />
                </label>
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Wkts
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={w1}
                    onChange={(e) => setW1(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2 py-1.5 font-display text-sm text-[#FAF7F0]"
                  />
                </label>
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Overs
                  <input
                    type="text"
                    value={o1}
                    onChange={(e) => setO1(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2 py-1.5 font-display text-sm text-[#FAF7F0]"
                  />
                </label>
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Extras
                  <input
                    type="number"
                    min={0}
                    value={e1}
                    onChange={(e) => setE1(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2 py-1.5 font-display text-sm text-[#FAF7F0]"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#FAF7F0]/75">
                <input
                  type="checkbox"
                  checked={ao1}
                  onChange={(e) => setAo1(e.target.checked)}
                  className="accent-[#D4A017]"
                />
                All Out (counts 12.0 ov for NRR)
              </label>

              {renderPlayerEditor(
                team1?.shortName ?? "Inn 1",
                bat1Rows,
                setBat1Rows,
                (team1?.squad ?? []).map((p) => p.name),
                bowl1Rows,
                setBowl1Rows,
                (team2?.squad ?? []).map((p) => p.name)
              )}
            </div>

            {/* Innings 2 */}
            <div className="space-y-3 rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/65 p-4">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-[#D4A017]">
                2nd Innings Batting
              </p>
              <select
                value={team2Id}
                onChange={(e) => setTeam2Id(e.target.value)}
                className="w-full rounded-lg border border-[#FAF7F0]/15 bg-[#102542]/70 px-2.5 py-2 text-xs font-semibold text-[#FAF7F0]"
              >
                {data.teams.map((tm) => (
                  <option key={tm.id} value={tm.id} className="bg-[#081426]">
                    {tm.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-4 gap-2">
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Runs
                  <input
                    type="number"
                    min={0}
                    value={r2}
                    onChange={(e) => setR2(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2 py-1.5 font-display text-sm text-[#FAF7F0]"
                  />
                </label>
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Wkts
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={w2}
                    onChange={(e) => setW2(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2 py-1.5 font-display text-sm text-[#FAF7F0]"
                  />
                </label>
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Overs
                  <input
                    type="text"
                    value={o2}
                    onChange={(e) => setO2(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2 py-1.5 font-display text-sm text-[#FAF7F0]"
                  />
                </label>
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Extras
                  <input
                    type="number"
                    min={0}
                    value={e2}
                    onChange={(e) => setE2(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2 py-1.5 font-display text-sm text-[#FAF7F0]"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#FAF7F0]/75">
                <input
                  type="checkbox"
                  checked={ao2}
                  onChange={(e) => setAo2(e.target.checked)}
                  className="accent-[#D4A017]"
                />
                All Out (counts 12.0 ov for NRR)
              </label>

              {renderPlayerEditor(
                team2?.shortName ?? "Inn 2",
                bat2Rows,
                setBat2Rows,
                (team2?.squad ?? []).map((p) => p.name),
                bowl2Rows,
                setBowl2Rows,
                (team1?.squad ?? []).map((p) => p.name)
              )}
            </div>
          </div>

          {/* Dedicated Man of the Match Section */}
          <div className="space-y-2.5 rounded-xl border border-[#D4A017]/30 bg-[#D4A017]/8 p-4">
            <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.1em] text-[#F2C14E]">
              <Award className="h-4 w-4" />
              Man of the Match
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={motmName}
                onChange={(e) => {
                  const chosen = e.target.value;
                  setMotmName(chosen);
                  const found = bothSquadOptions.find((o) => o.name === chosen);
                  if (found) setMotmTeamId(found.teamId);
                }}
                className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs font-semibold text-[#FAF7F0]"
              >
                <option value="">Select Man of the Match...</option>
                {bothSquadOptions.map((o, idx) => (
                  <option
                    key={`${o.teamId}-${o.name}-${idx}`}
                    value={o.name}
                    className="bg-[#081426]"
                  >
                    {o.name} ({o.teamShort})
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Highlight (e.g. 48* (10x4, 8x1) — Captain's Knock)"
                value={motmPerf}
                onChange={(e) => setMotmPerf(e.target.value)}
                className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0] placeholder:text-[#FAF7F0]/40"
              />
            </div>
          </div>

          <input
            type="text"
            placeholder="Optional match note"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0] placeholder:text-[#FAF7F0]/40"
          />

          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-[#081426] hover:bg-[#F2C14E]"
          >
            <Save className="h-4 w-4" />
            {t.admin.saveResult}
          </button>
        </form>
      )}

      {activeTab === "data" && (
        <div className="glass-card space-y-4 rounded-2xl p-5">
          <div>
            <h3 className="font-display text-base font-bold uppercase tracking-wide text-[#FAF7F0]">
              Cloud Sync, Backup &amp; Export
            </h3>
            <p className="mt-1 text-xs text-[#FAF7F0]/65">
              Connect Firebase Firestore (`NEXT_PUBLIC_FIREBASE_*` env vars — see{" "}
              <code className="rounded bg-[#081426] px-1.5 py-0.5 text-[#F2C14E]">
                ADMIN_SYNC_SETUP.md
              </code>
              ) so saving from `/admin` updates every viewer&apos;s phone live on Vercel. Without env vars, edits persist automatically in localStorage.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-lg border border-[#FAF7F0]/10 bg-[#081426]/80 px-3 py-1.5 text-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    hasCustomEdits ? "bg-[#4ADE80]" : "bg-[#D4A017]"
                  }`}
                />
                {hasCustomEdits
                  ? "Custom updates active"
                  : "Using verified Season 4 JSON"}
              </span>
              {cloudMessage && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4A017]/30 bg-[#D4A017]/10 px-3 py-1.5 text-xs text-[#F2C14E]">
                  {cloudMessage}
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              id="admin-seed-cloud-btn"
              disabled={!cloudConfigured || seeding}
              onClick={handleSeedCloud}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#4ADE80]/50 bg-[#1E6B3A]/25 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#4ADE80] hover:bg-[#1E6B3A] hover:text-[#FAF7F0] disabled:cursor-not-allowed disabled:opacity-40"
              title={
                cloudConfigured
                  ? "Push data/npl_season4_data.json to Firestore"
                  : "Add NEXT_PUBLIC_FIREBASE_* env vars first"
              }
            >
              <Cloud className="h-4 w-4" />
              {seeding ? "Seeding..." : "Seed DB from JSON"}
            </button>

            <button
              type="button"
              id="admin-export-json-btn"
              onClick={handleExport}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D4A017]/50 bg-[#D4A017]/15 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#F2C14E] hover:bg-[#D4A017] hover:text-[#081426]"
            >
              <Download className="h-4 w-4" />
              Export Updated JSON
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#FAF7F0]/20 bg-[#081426] px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0] hover:border-[#D4A017]/50"
            >
              <Upload className="h-4 w-4" />
              {t.admin.importJson}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />

            <button
              type="button"
              disabled={!hasCustomEdits}
              onClick={() => {
                resetSeasonData();
                showToast("Reset to verified default Season 4 data.");
              }}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C81D25]/50 bg-[#C81D25]/15 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#F87171] hover:bg-[#C81D25] hover:text-[#FAF7F0] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <RotateCcw className="h-4 w-4" />
              {t.admin.resetData}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
