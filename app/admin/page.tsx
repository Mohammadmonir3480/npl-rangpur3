"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Cloud,
  CloudOff,
  Database,
  Download,
  Edit3,
  History,
  Lock,
  LogOut,
  Plus,
  Radio,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { LiveScorer } from "@/components/LiveScorer";
import { SquadManager } from "@/components/SquadManager";
import { getTeamById } from "@/lib/seasons";
import { formatMatchDate, padMatchNumber } from "@/lib/format";
import { validateScorecard } from "@/lib/tournamentEngine";
import { validateTournamentBackupJson } from "@/lib/backupService";
import {
  buildPlayerId,
  findPlayerIdInTeam,
  getPlayersForTeam,
} from "@/lib/playerRegistry";
import { signInAdminFirebase, signOutAdminFirebase } from "@/lib/dataService";
import type {
  AdminRole,
  AdminSession,
  ScorecardValidationIssue,
} from "@/types/cricket";
import type {
  BattingEntry,
  BowlingEntry,
  Innings,
  Match,
} from "@/types/tournament";

type AdminTab = "scorer" | "edit" | "squads" | "backups";

function oversInputToBalls(oversStr: string): number {
  const clean = oversStr.trim();
  if (!clean.includes(".")) return Math.max(0, Number(clean) * 6);
  const [ov, b] = clean.split(".");
  return Math.max(0, Number(ov) * 6 + Math.min(5, Number(b)));
}

const CUSTOM_PLAYER_VALUE = "__custom__";

interface BattingRowDraft {
  playerId?: string;
  name: string;
  isCustom: boolean;
  runs: string;
  fours: string;
  notOut: boolean;
  dismissal: string;
}

interface BowlingRowDraft {
  playerId?: string;
  name: string;
  isCustom: boolean;
  overs: string;
  maidens: string;
  runs: string;
  wickets: string;
}

export default function AdminPage() {
  const {
    data,
    t,
    hasCustomEdits,
    cloudConfigured,
    cloudSynced,
    cloudMessage,
    backups,
    updateMatch,
    replaceSeasonData,
    restoreSnapshot,
    resetSeasonData,
    seedCloudFromJson,
  } = useSeason();

  // Auth & Role state
  const [authLoading, setAuthLoading] = useState(true);
  const [envAuthConfigured, setEnvAuthConfigured] = useState(false);
  const [session, setSession] = useState<AdminSession>({
    authenticated: false,
    role: null,
    mode: "demo",
  });
  const [loginPassword, setLoginPassword] = useState("");
  const [fbEmail, setFbEmail] = useState("");
  const [fbPassword, setFbPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("scorer");
  const [toast, setToast] = useState<string | null>(null);
  const [seeding, setSeeding] = useState<boolean>(false);
  const [validationErrors, setValidationErrors] = useState<ScorecardValidationIssue[]>([]);
  const [validationWarnings, setValidationWarnings] = useState<ScorecardValidationIssue[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session")
      .then((res) => res.json())
      .then(
        (json: {
          authenticated: boolean;
          role: AdminRole | null;
          mode: "env_session" | "demo";
          envAuthConfigured: boolean;
        }) => {
          if (!active) return;
          setEnvAuthConfigured(Boolean(json.envAuthConfigured));
          if (json.authenticated && json.role) {
            setSession({
              authenticated: true,
              role: json.role,
              mode: "env_session",
            });
          } else if (!json.envAuthConfigured && !cloudConfigured) {
            // Neither server password env vars nor Firebase Auth configured yet -> demo mode notice
            setSession({
              authenticated: false,
              role: null,
              mode: "demo",
            });
          }
        }
      )
      .catch(() => {
        if (!active) return;
        setSession({ authenticated: false, role: null, mode: "demo" });
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cloudConfigured]);

  const centralPlayers = useMemo(() => data.players ?? [], [data.players]);

  const initialMatch =
    data.matches.find((m) => m.status === "upcoming" || m.status === "scheduled") ??
    data.matches[0];

  const buildBatDraft = (entries: BattingEntry[] | undefined, tId: string): BattingRowDraft[] => {
    const teamRoster = getPlayersForTeam(centralPlayers, tId);
    const idSet = new Set(teamRoster.map((p) => p.playerId));
    return (entries ?? []).map((b) => {
      const pid = b.playerId ?? findPlayerIdInTeam(centralPlayers, tId, b.name);
      return {
        playerId: pid,
        name: b.name,
        isCustom: !(pid && idSet.has(pid)),
        runs: String(b.runs),
        fours: b.fours !== undefined ? String(b.fours) : "",
        notOut: Boolean(b.notOut),
        dismissal: b.dismissal ?? "",
      };
    });
  };

  const buildBowlDraft = (entries: BowlingEntry[] | undefined, tId: string): BowlingRowDraft[] => {
    const teamRoster = getPlayersForTeam(centralPlayers, tId);
    const idSet = new Set(teamRoster.map((p) => p.playerId));
    return (entries ?? []).map((bw) => {
      const pid = bw.playerId ?? findPlayerIdInTeam(centralPlayers, tId, bw.name);
      return {
        playerId: pid,
        name: bw.name,
        isCustom: !(pid && idSet.has(pid)),
        overs: bw.overs ?? "",
        maidens: String(bw.maidens ?? 0),
        runs: bw.runs !== undefined ? String(bw.runs) : "",
        wickets: String(bw.wickets),
      };
    });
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
    buildBatDraft(initialMatch?.innings?.[0]?.batting, initialMatch?.team1Id ?? data.teams[0].id)
  );
  const [bowl1Rows, setBowl1Rows] = useState<BowlingRowDraft[]>(() =>
    buildBowlDraft(initialMatch?.innings?.[0]?.bowlingByOpponent, initialMatch?.team2Id ?? data.teams[1].id)
  );

  const [r2, setR2] = useState<string>(String(initialMatch?.innings?.[1]?.runs ?? 0));
  const [w2, setW2] = useState<string>(String(initialMatch?.innings?.[1]?.wickets ?? 0));
  const [o2, setO2] = useState<string>(initialMatch?.innings?.[1]?.overs ?? "12.0");
  const [e2, setE2] = useState<string>(String(initialMatch?.innings?.[1]?.extras ?? 0));
  const [ao2, setAo2] = useState<boolean>(Boolean(initialMatch?.innings?.[1]?.allOut));
  const [bat2Rows, setBat2Rows] = useState<BattingRowDraft[]>(() =>
    buildBatDraft(initialMatch?.innings?.[1]?.batting, initialMatch?.team2Id ?? data.teams[1].id)
  );
  const [bowl2Rows, setBowl2Rows] = useState<BowlingRowDraft[]>(() =>
    buildBowlDraft(initialMatch?.innings?.[1]?.bowlingByOpponent, initialMatch?.team1Id ?? data.teams[0].id)
  );

  const [motmPlayerId, setMotmPlayerId] = useState<string>(initialMatch?.motm?.playerId ?? "");
  const [motmPerf, setMotmPerf] = useState<string>(initialMatch?.motm?.performance ?? "");
  const [notes, setNotes] = useState<string>(initialMatch?.notes ?? "");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const team1 = getTeamById(data, team1Id);
  const team2 = getTeamById(data, team2Id);
  const roster1 = useMemo(
    () => getPlayersForTeam(centralPlayers, team1Id),
    [centralPlayers, team1Id]
  );
  const roster2 = useMemo(
    () => getPlayersForTeam(centralPlayers, team2Id),
    [centralPlayers, team2Id]
  );

  const bothSquadOptions = useMemo(
    () => [
      ...roster1.map((p) => ({ playerId: p.playerId, name: p.fullName, teamId: p.teamId, teamShort: team1?.shortName ?? "" })),
      ...roster2.map((p) => ({ playerId: p.playerId, name: p.fullName, teamId: p.teamId, teamShort: team2?.shortName ?? "" })),
    ],
    [roster1, roster2, team1?.shortName, team2?.shortName]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const handleEnvLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: loginPassword }),
    });
    const json = (await res.json()) as {
      authenticated?: boolean;
      role?: AdminRole;
      error?: string;
    };
    if (!res.ok || !json.authenticated || !json.role) {
      setAuthError(json.error ?? "Authentication failed.");
      return;
    }
    setLoginPassword("");
    setSession({ authenticated: true, role: json.role, mode: "env_session" });
  };

  const handleFirebaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await signInAdminFirebase(fbEmail, fbPassword);
    if (!res.ok || !res.role) {
      setAuthError(res.error ?? "Firebase sign-in failed.");
      return;
    }
    setFbPassword("");
    setSession({
      authenticated: true,
      role: res.role,
      email: res.email,
      mode: "firebase",
    });
  };

  const handleLogout = async () => {
    if (session.mode === "env_session") {
      await fetch("/api/admin/logout", { method: "POST" });
    } else if (session.mode === "firebase") {
      await signOutAdminFirebase();
    }
    setSession({ authenticated: false, role: null, mode: envAuthConfigured ? "env_session" : "demo" });
    setActiveTab("scorer");
  };

  const toBattingEntries = (rows: BattingRowDraft[], tId: string): BattingEntry[] =>
    rows
      .filter((r) => r.name.trim().length > 0)
      .map((r) => {
        const pid = r.playerId ?? findPlayerIdInTeam(centralPlayers, tId, r.name) ?? buildPlayerId(r.name, tId);
        const entry: BattingEntry = {
          playerId: pid,
          name: r.name.trim(),
          runs: Math.max(0, Number(r.runs) || 0),
        };
        if (r.notOut) entry.notOut = true;
        if (r.fours.trim() !== "") entry.fours = Math.max(0, Number(r.fours) || 0);
        if (r.dismissal.trim()) entry.dismissal = r.dismissal.trim();
        return entry;
      });

  const toBowlingEntries = (rows: BowlingRowDraft[], tId: string): BowlingEntry[] =>
    rows
      .filter((r) => r.name.trim().length > 0)
      .map((r) => {
        const oversTrim = r.overs.trim();
        const runsVal = r.runs.trim() !== "" ? Math.max(0, Number(r.runs) || 0) : undefined;
        const balls = oversTrim ? oversInputToBalls(oversTrim) : 0;
        const econ =
          runsVal !== undefined && balls > 0
            ? Number((runsVal / (balls / 6)).toFixed(2))
            : undefined;
        const pid = r.playerId ?? findPlayerIdInTeam(centralPlayers, tId, r.name) ?? buildPlayerId(r.name, tId);
        const entry: BowlingEntry = {
          playerId: pid,
          name: r.name.trim(),
          wickets: Math.max(0, Number(r.wickets) || 0),
          maidens: Math.max(0, Number(r.maidens) || 0),
        };
        if (oversTrim) entry.overs = oversTrim;
        if (runsVal !== undefined) entry.runs = runsVal;
        if (econ !== undefined) entry.economy = econ;
        return entry;
      });

  const loadMatchIntoForm = (id: string) => {
    setEditMatchId(id);
    setValidationErrors([]);
    setValidationWarnings([]);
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
    setBat1Rows(buildBatDraft(inn1?.batting, inn1?.teamId ?? t1));
    setBowl1Rows(buildBowlDraft(inn1?.bowlingByOpponent, inn1?.teamId === t1 ? t2 : t1));

    setR2(String(inn2?.runs ?? 0));
    setW2(String(inn2?.wickets ?? 0));
    setO2(inn2?.overs ?? "12.0");
    setE2(String(inn2?.extras ?? 0));
    setAo2(Boolean(inn2?.allOut));
    setBat2Rows(buildBatDraft(inn2?.batting, inn2?.teamId ?? t2));
    setBowl2Rows(buildBowlDraft(inn2?.bowlingByOpponent, inn2?.teamId === t2 ? t1 : t2));

    setMotmPlayerId(m.motm?.playerId ?? "");
    setMotmPerf(m.motm?.performance ?? "");
    setNotes(m.notes ?? "");
  };

  const handleSaveEditedMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMatch) return;
    if (team1Id === team2Id) {
      setValidationErrors([
        {
          severity: "error",
          inningsIndex: 0,
          field: "teams",
          message: "Please select two different teams.",
        },
      ]);
      return;
    }

    const inn1: Innings = {
      teamId: team1Id,
      runs: Number(r1) || 0,
      wickets: Number(w1) || 0,
      overs: o1.trim(),
      balls: oversInputToBalls(o1),
      allOut: ao1 || Number(w1) >= 10,
      extras: Math.max(0, Number(e1) || 0),
      batting: toBattingEntries(bat1Rows, team1Id),
      bowlingByOpponent: toBowlingEntries(bowl1Rows, team2Id),
    };

    const inn2: Innings = {
      teamId: team2Id,
      runs: Number(r2) || 0,
      wickets: Number(w2) || 0,
      overs: o2.trim(),
      balls: oversInputToBalls(o2),
      allOut: ao2 || Number(w2) >= 10,
      extras: Math.max(0, Number(e2) || 0),
      batting: toBattingEntries(bat2Rows, team2Id),
      bowlingByOpponent: toBowlingEntries(bowl2Rows, team1Id),
    };

    const check = validateScorecard([inn1, inn2], data.season.oversPerInnings);
    setValidationErrors(check.errors);
    setValidationWarnings(check.warnings);
    if (!check.valid) return;

    let winnerId: string | undefined;
    let tie = false;
    let resultSummary = "Match Tied";
    if (inn1.runs > inn2.runs) {
      winnerId = team1Id;
      resultSummary = `${team1?.name ?? "Team 1"} won by ${inn1.runs - inn2.runs} run${inn1.runs - inn2.runs === 1 ? "" : "s"}`;
    } else if (inn2.runs > inn1.runs) {
      winnerId = team2Id;
      const wktsLeft = Math.max(1, 10 - inn2.wickets);
      resultSummary = `${team2?.name ?? "Team 2"} won by ${wktsLeft} wicket${wktsLeft === 1 ? "" : "s"}`;
    } else {
      tie = true;
    }

    const chosenMotm = bothSquadOptions.find((o) => o.playerId === motmPlayerId);

    const updated: Match = {
      ...editMatch,
      team1Id,
      team2Id,
      status: "completed",
      winnerId,
      tie,
      resultSummary,
      notes: notes.trim() || undefined,
      motm: chosenMotm
        ? {
            playerId: chosenMotm.playerId,
            player: chosenMotm.name,
            teamId: chosenMotm.teamId,
            performance: motmPerf.trim() || "Match-winning performance",
          }
        : undefined,
      innings: [inn1, inn2],
    };

    updateMatch(updated, session.role ?? "live_scorer");
    showToast(
      check.warnings.length > 0
        ? "Saved with audit warning (auto-backup snapshot created)."
        : "Match saved! Auto-backup snapshot created & Standings updated."
    );
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `npl_${data.season.id}_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported full JSON backup!");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportErrors([]);
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const check = validateTournamentBackupJson(parsed);
      if (!check.valid || !check.data) {
        setImportErrors(check.errors);
        return;
      }
      replaceSeasonData(
        check.data,
        `Before restoring JSON file "${file.name}"`,
        session.role ?? "super_admin"
      );
      showToast("Restored backup JSON cleanly! Previous state snapshotted.");
    } catch {
      setImportErrors(["Could not parse JSON file. Please select a valid NPL backup."]);
    } finally {
      e.target.value = "";
    }
  };

  const handleSeedCloud = async () => {
    setSeeding(true);
    const res = await seedCloudFromJson();
    setSeeding(false);
    showToast(
      res.ok
        ? "Firestore seeded from data/npl_season4_data.json!"
        : res.error ?? "Could not seed Firestore."
    );
  };

  const renderPlayerEditor = (
    label: string,
    batRows: BattingRowDraft[],
    setBatRows: React.Dispatch<React.SetStateAction<BattingRowDraft[]>>,
    batRoster: { playerId: string; fullName: string }[],
    bowlRows: BowlingRowDraft[],
    setBowlRows: React.Dispatch<React.SetStateAction<BowlingRowDraft[]>>,
    bowlRoster: { playerId: string; fullName: string }[]
  ) => (
    <div className="space-y-3 border-t border-[#FAF7F0]/10 pt-3">
      {/* Batting */}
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
                  playerId: batRoster[0]?.playerId,
                  name: batRoster[0]?.fullName ?? "",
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
            className="grid grid-cols-[1fr_50px_44px_auto_auto] items-center gap-1.5"
          >
            {row.isCustom ? (
              <input
                type="text"
                placeholder="New player name"
                value={row.name}
                onChange={(e) =>
                  setBatRows((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, name: e.target.value, playerId: undefined } : r
                    )
                  )
                }
                className="rounded border border-[#D4A017]/50 bg-[#081426] px-2 py-1 text-[11px] text-[#FAF7F0]"
              />
            ) : (
              <select
                value={row.playerId ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  const found = batRoster.find((p) => p.playerId === val);
                  setBatRows((prev) =>
                    prev.map((r, i) =>
                      i === idx
                        ? val === CUSTOM_PLAYER_VALUE
                          ? { ...r, name: "", playerId: undefined, isCustom: true }
                          : { ...r, playerId: found?.playerId, name: found?.fullName ?? "" }
                        : r
                    )
                  );
                }}
                className="rounded border border-[#FAF7F0]/15 bg-[#081426] px-2 py-1 text-[11px] text-[#FAF7F0]"
              >
                <option value="">Player...</option>
                {batRoster.map((p) => (
                  <option key={p.playerId} value={p.playerId} className="bg-[#081426]">
                    {p.fullName}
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
                    prev.map((r, i) => (i === idx ? { ...r, notOut: e.target.checked } : r))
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

      {/* Bowling */}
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
                  playerId: bowlRoster[0]?.playerId,
                  name: bowlRoster[0]?.fullName ?? "",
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
            className="grid grid-cols-[1fr_42px_32px_40px_36px_auto] items-center gap-1"
          >
            {row.isCustom ? (
              <input
                type="text"
                placeholder="New bowler"
                value={row.name}
                onChange={(e) =>
                  setBowlRows((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, name: e.target.value, playerId: undefined } : r
                    )
                  )
                }
                className="rounded border border-[#4ADE80]/50 bg-[#081426] px-2 py-1 text-[11px] text-[#FAF7F0]"
              />
            ) : (
              <select
                value={row.playerId ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  const found = bowlRoster.find((p) => p.playerId === val);
                  setBowlRows((prev) =>
                    prev.map((r, i) =>
                      i === idx
                        ? val === CUSTOM_PLAYER_VALUE
                          ? { ...r, name: "", playerId: undefined, isCustom: true }
                          : { ...r, playerId: found?.playerId, name: found?.fullName ?? "" }
                        : r
                    )
                  );
                }}
                className="rounded border border-[#FAF7F0]/15 bg-[#081426] px-1.5 py-1 text-[11px] text-[#FAF7F0]"
              >
                <option value="">Bowler...</option>
                {bowlRoster.map((p) => (
                  <option key={p.playerId} value={p.playerId} className="bg-[#081426]">
                    {p.fullName}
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

  // AUTH GATE
  if (authLoading) {
    return (
      <div className="glass-card mx-auto max-w-md rounded-2xl p-8 text-center text-xs text-[#FAF7F0]/70">
        Verifying admin session…
      </div>
    );
  }

  if (!session.authenticated || !session.role) {
    return (
      <div className="mx-auto max-w-lg space-y-5 py-4">
        <div className="glass-card-elevated space-y-4 rounded-3xl p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4A017]/40 bg-[#D4A017]/15 text-[#F2C14E]">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
                NPL Security Gate
              </p>
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0]">
                Admin &amp; Scorer Sign In
              </h2>
            </div>
          </div>

          {authError && (
            <div className="rounded-xl border border-[#C81D25]/60 bg-[#C81D25]/20 px-3.5 py-2.5 text-xs font-semibold text-[#FCA5A5]">
              {authError}
            </div>
          )}

          {envAuthConfigured && (
            <form onSubmit={handleEnvLogin} className="space-y-3">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#FAF7F0]/70">
                Admin or Scorer Password
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter role password"
                  className="mt-1.5 w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3.5 py-2.5 text-sm text-[#FAF7F0] focus:border-[#D4A017] focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="w-full cursor-pointer rounded-xl bg-[#D4A017] px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-[#081426] hover:bg-[#F2C14E]"
              >
                Sign In with Password
              </button>
            </form>
          )}

          {cloudConfigured && (
            <form onSubmit={handleFirebaseLogin} className="space-y-3 border-t border-[#FAF7F0]/10 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4A017]">
                Firebase Auth (Email / Password)
              </p>
              <input
                type="email"
                required
                value={fbEmail}
                onChange={(e) => setFbEmail(e.target.value)}
                placeholder="admin@nourish.com"
                className="w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3.5 py-2.5 text-sm text-[#FAF7F0]"
              />
              <input
                type="password"
                required
                value={fbPassword}
                onChange={(e) => setFbPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3.5 py-2.5 text-sm text-[#FAF7F0]"
              />
              <button
                type="submit"
                className="w-full cursor-pointer rounded-xl bg-[#1E6B3A] px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0] hover:bg-[#248247]"
              >
                Sign In with Firebase
              </button>
            </form>
          )}

          {!envAuthConfigured && !cloudConfigured && (
            <div className="space-y-3 rounded-2xl border border-[#D4A017]/30 bg-[#081426]/80 p-4">
              <div className="flex items-start gap-2 text-xs text-[#FAF7F0]/80">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F2C14E]" />
                <p>
                  No production passwords or Firebase Auth env vars are configured yet. Choose a preview role below to test locally — set{" "}
                  <code className="rounded bg-[#102542] px-1 text-[#F2C14E]">
                    ADMIN_SUPER_PASSWORD
                  </code>{" "}
                  /{" "}
                  <code className="rounded bg-[#102542] px-1 text-[#F2C14E]">
                    ADMIN_SCORER_PASSWORD
                  </code>{" "}
                  (see <code className="text-[#F2C14E]">ADMIN_SYNC_SETUP.md</code>) before deploying publicly.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  id="demo-role-super-admin"
                  onClick={() =>
                    setSession({ authenticated: true, role: "super_admin", mode: "demo" })
                  }
                  className="cursor-pointer rounded-xl bg-[#D4A017] px-3 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#081426] hover:bg-[#F2C14E]"
                >
                  Enter as Super Admin
                </button>
                <button
                  type="button"
                  id="demo-role-live-scorer"
                  onClick={() =>
                    setSession({ authenticated: true, role: "live_scorer", mode: "demo" })
                  }
                  className="cursor-pointer rounded-xl border border-[#FAF7F0]/20 bg-[#102542] px-3 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0] hover:border-[#D4A017]/60"
                >
                  Enter as Live Scorer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const isSuperAdmin = session.role === "super_admin";

  const tabs: { id: AdminTab; label: string; icon: typeof Radio; allowed: boolean }[] = [
    { id: "scorer", label: "Scorer", icon: Radio, allowed: true },
    { id: "edit", label: "Edit Match", icon: Edit3, allowed: true },
    { id: "squads", label: "Squads", icon: Users, allowed: isSuperAdmin },
    { id: "backups", label: "Backup", icon: Database, allowed: isSuperAdmin },
  ];

  const visibleTabs = tabs.filter((tb) => tb.allowed);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
            {data.season.label} • {t.admin.eyebrow}
          </p>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
            {t.admin.title}
          </h2>
          <p className="text-xs text-[#FAF7F0]/65">
            Role:{" "}
            <strong className="text-[#F2C14E]">
              {isSuperAdmin ? "Super Admin" : "Live Scorer"}
            </strong>{" "}
            {session.mode === "demo" ? "(Local Preview — set env passwords for prod)" : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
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
                {cloudSynced ? "Cloud Live" : "Cloud Ready"}
              </>
            ) : (
              <>
                <CloudOff className="h-3.5 w-3.5" />
                Local Mode
              </>
            )}
          </span>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#FAF7F0]/80 hover:border-[#C81D25]/60 hover:text-[#FCA5A5]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#4ADE80]/50 bg-[#1E6B3A]/35 px-4 py-2.5 text-xs font-semibold text-[#FAF7F0]">
          <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Tabs */}
      <div
        className={`glass-card grid gap-1 rounded-2xl p-1.5 ${
          visibleTabs.length === 4 ? "grid-cols-4" : "grid-cols-2"
        }`}
      >
        {visibleTabs.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              id={`admin-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-1.5 py-2.5 font-display text-[11px] font-bold uppercase tracking-[0.05em] transition-all sm:text-xs ${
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

      {activeTab === "scorer" && (
        <div className="space-y-4">
          <Link
            href="/admin/live-scorer"
            id="admin-open-pro-scorer-link"
            className="glass-card-elevated flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[#D4A017]/55 p-4 transition-colors hover:bg-[#D4A017]/12"
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
                Recommended • Sprint 2 Upgrade
              </p>
              <p className="font-display text-base font-bold uppercase text-[#FAF7F0]">
                Open Pro Ball-by-Ball Live Scorer (/admin/live-scorer)
              </p>
              <p className="text-xs text-[#FAF7F0]/65">
                Toss setup, Wicket modal, Fielding stats, Edit Previous Over, Shot Zones &amp; Real-Time /live Sync
              </p>
            </div>
            <span className="rounded-xl bg-[#D4A017] px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#081426]">
              Launch Console →
            </span>
          </Link>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              href="/admin/poster-generator"
              id="admin-open-poster-generator"
              className="glass-card flex items-center justify-between gap-3 rounded-2xl border-[#D4A017]/35 p-4 transition-colors hover:border-[#D4A017] hover:bg-[#D4A017]/10"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
                  Broadcast Studio
                </p>
                <p className="font-display text-sm font-bold uppercase text-[#FAF7F0]">
                  Match Poster Generator
                </p>
                <p className="text-[11px] text-[#FAF7F0]/60">
                  Auto 1:1 &amp; 4:5 PNG posters from live data
                </p>
              </div>
              <span className="shrink-0 font-display text-xs font-bold text-[#F2C14E]">Open →</span>
            </Link>

            <Link
              href="/archive"
              id="admin-open-season-archive"
              className="glass-card flex items-center justify-between gap-3 rounded-2xl border-[#FAF7F0]/15 p-4 transition-colors hover:border-[#D4A017]/50 hover:bg-[#D4A017]/8"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#A78BFA]">
                  Season Lifecycle
                </p>
                <p className="font-display text-sm font-bold uppercase text-[#FAF7F0]">
                  Multi-Season Archive
                </p>
                <p className="text-[11px] text-[#FAF7F0]/60">
                  Lock Season 4 &amp; initialize Season 5 (2027)
                </p>
              </div>
              <span className="shrink-0 font-display text-xs font-bold text-[#F2C14E]">Open →</span>
            </Link>
          </div>
          <LiveScorer />
        </div>
      )}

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

          {/* Scorecard Validation Banners */}
          {validationErrors.length > 0 && (
            <div className="space-y-1 rounded-xl border border-[#C81D25] bg-[#C81D25]/20 p-3 text-xs text-[#FCA5A5]">
              <p className="font-display font-bold uppercase tracking-wider text-[#FAF7F0]">
                Validation Error — Cannot Save
              </p>
              {validationErrors.map((err, i) => (
                <p key={`err-${i}`}>• {err.message}</p>
              ))}
            </div>
          )}

          {validationWarnings.length > 0 && (
            <div className="space-y-1 rounded-xl border border-[#D4A017]/60 bg-[#D4A017]/12 p-3 text-xs text-[#FDE68A]">
              <p className="flex items-center gap-1.5 font-display font-bold uppercase tracking-wider text-[#F2C14E]">
                <AlertTriangle className="h-4 w-4" />
                Audit Notice (Non-Blocking)
              </p>
              {validationWarnings.map((w, i) => (
                <p key={`warn-${i}`}>• {w.message}</p>
              ))}
            </div>
          )}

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
                roster1,
                bowl1Rows,
                setBowl1Rows,
                roster2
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
                roster2,
                bowl2Rows,
                setBowl2Rows,
                roster1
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
                value={motmPlayerId}
                onChange={(e) => setMotmPlayerId(e.target.value)}
                className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs font-semibold text-[#FAF7F0]"
              >
                <option value="">Select Man of the Match...</option>
                {bothSquadOptions.map((o) => (
                  <option
                    key={o.playerId}
                    value={o.playerId}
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
            id="admin-save-edited-match-btn"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-[#081426] hover:bg-[#F2C14E]"
          >
            <Save className="h-4 w-4" />
            Validate &amp; Save Match (Auto-Backup)
          </button>
        </form>
      )}

      {activeTab === "squads" && isSuperAdmin && <SquadManager />}

      {activeTab === "backups" && isSuperAdmin && (
        <div className="space-y-4">
          {/* Manual Export / Import / Cloud Seed */}
          <div className="glass-card space-y-4 rounded-2xl p-5">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-wide text-[#FAF7F0]">
                <ShieldCheck className="h-4.5 w-4.5 text-[#D4A017]" />
                Backup, Restore &amp; Cloud Sync
              </h3>
              <p className="mt-1 text-xs text-[#FAF7F0]/65">
                Every match save or squad update automatically creates a timestamped snapshot below (last 10 kept). Export full JSON backups regularly for zero-data-loss protection.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#FAF7F0]/10 bg-[#081426]/80 px-3 py-1 text-xs">
                  <span className={`h-2 w-2 rounded-full ${hasCustomEdits ? "bg-[#4ADE80]" : "bg-[#D4A017]"}`} />
                  {hasCustomEdits ? "Custom updates active" : "Verified Season 4 v2.0 baseline"}
                </span>
                <span className="rounded-lg border border-[#FAF7F0]/10 bg-[#081426]/80 px-3 py-1 font-mono text-[11px] text-[#D4A017]">
                  {(data.players ?? []).length} central players • {data.matches.filter((m) => m.status === "completed").length}/{data.matches.length} completed
                </span>
                {cloudMessage && (
                  <span className="rounded-lg border border-[#D4A017]/30 bg-[#D4A017]/10 px-3 py-1 text-xs text-[#F2C14E]">
                    {cloudMessage}
                  </span>
                )}
              </div>
            </div>

            {importErrors.length > 0 && (
              <div className="space-y-1 rounded-xl border border-[#C81D25] bg-[#C81D25]/20 p-3 text-xs text-[#FCA5A5]">
                <p className="font-bold text-[#FAF7F0]">Import Rejected — Schema Validation Failed:</p>
                {importErrors.map((err, i) => (
                  <p key={`imp-err-${i}`}>• {err}</p>
                ))}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                id="admin-export-json-btn"
                onClick={handleExport}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D4A017]/50 bg-[#D4A017]/15 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#F2C14E] hover:bg-[#D4A017] hover:text-[#081426]"
              >
                <Download className="h-4 w-4" />
                Export Full Backup
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#FAF7F0]/20 bg-[#081426] px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0] hover:border-[#D4A017]/50"
              >
                <Upload className="h-4 w-4" />
                Import / Restore JSON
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
                disabled={!cloudConfigured || seeding}
                onClick={handleSeedCloud}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#4ADE80]/50 bg-[#1E6B3A]/25 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#4ADE80] hover:bg-[#1E6B3A] hover:text-[#FAF7F0] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Cloud className="h-4 w-4" />
                {seeding ? "Seeding..." : "Seed DB from JSON"}
              </button>

              <button
                type="button"
                disabled={!hasCustomEdits}
                onClick={() => {
                  resetSeasonData();
                  showToast("Reset to verified Season 4 JSON (snapshot saved first).");
                }}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C81D25]/50 bg-[#C81D25]/15 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#F87171] hover:bg-[#C81D25] hover:text-[#FAF7F0] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <RotateCcw className="h-4 w-4" />
                Reset to Default
              </button>
            </div>
          </div>

          {/* Rolling 10-Snapshot History */}
          <div className="glass-card overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#D4A017]" />
                <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[#FAF7F0]">
                  Automatic Snapshots ({backups.length}/10)
                </h4>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0]/50">
                1-Click Rollback
              </span>
            </div>

            {backups.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-[#FAF7F0]/55">
                No snapshots yet. A timestamped backup is captured automatically before every match save or squad edit.
              </p>
            ) : (
              <div className="divide-y divide-[#FAF7F0]/8">
                {backups.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-[#FAF7F0]/[0.03]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#FAF7F0]">{snap.reason}</p>
                      <p className="text-[11px] text-[#FAF7F0]/55">
                        {formatMatchDate(snap.createdAt.slice(0, 10))} •{" "}
                        {new Date(snap.createdAt).toLocaleTimeString()} • by{" "}
                        <span className="uppercase">{snap.actorRole}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (restoreSnapshot(snap.id)) {
                          showToast("Rolled back to selected snapshot!");
                        }
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D4A017]/40 bg-[#D4A017]/12 px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#F2C14E] hover:bg-[#D4A017] hover:text-[#081426]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Rollback
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
