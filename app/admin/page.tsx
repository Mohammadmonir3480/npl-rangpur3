"use client";

import { useRef, useState } from "react";
import {
  CheckCircle2,
  Database,
  Download,
  Edit3,
  Radio,
  RotateCcw,
  Save,
  Upload,
} from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { LiveScorer } from "@/components/LiveScorer";
import { ballsToOvers } from "@/lib/standings";
import { getTeamById } from "@/lib/seasons";
import { padMatchNumber } from "@/lib/format";
import type { Match, TournamentData } from "@/types/tournament";

type AdminTab = "scorer" | "edit" | "data";

function oversInputToBalls(oversStr: string): number {
  const clean = oversStr.trim();
  if (!clean.includes(".")) return Math.max(0, Number(clean) * 6);
  const [ov, b] = clean.split(".");
  return Math.max(0, Number(ov) * 6 + Math.min(5, Number(b)));
}

export default function AdminPage() {
  const {
    data,
    t,
    hasCustomEdits,
    updateMatch,
    replaceSeasonData,
    resetSeasonData,
  } = useSeason();
  const [activeTab, setActiveTab] = useState<AdminTab>("scorer");
  const [toast, setToast] = useState<string | null>(null);

  // Quick Match Editor state
  const [editMatchId, setEditMatchId] = useState<string>(
    data.matches.find((m) => m.status === "upcoming")?.id ?? data.matches[0]?.id ?? ""
  );
  const editMatch = data.matches.find((m) => m.id === editMatchId) ?? data.matches[0];

  const [team1Id, setTeam1Id] = useState<string>(editMatch?.team1Id ?? data.teams[0].id);
  const [team2Id, setTeam2Id] = useState<string>(editMatch?.team2Id ?? data.teams[1].id);
  const [r1, setR1] = useState<string>(String(editMatch?.innings?.[0]?.runs ?? 0));
  const [w1, setW1] = useState<string>(String(editMatch?.innings?.[0]?.wickets ?? 0));
  const [o1, setO1] = useState<string>(editMatch?.innings?.[0]?.overs ?? "12.0");
  const [ao1, setAo1] = useState<boolean>(Boolean(editMatch?.innings?.[0]?.allOut));
  const [r2, setR2] = useState<string>(String(editMatch?.innings?.[1]?.runs ?? 0));
  const [w2, setW2] = useState<string>(String(editMatch?.innings?.[1]?.wickets ?? 0));
  const [o2, setO2] = useState<string>(editMatch?.innings?.[1]?.overs ?? "12.0");
  const [ao2, setAo2] = useState<boolean>(Boolean(editMatch?.innings?.[1]?.allOut));
  const [motmName, setMotmName] = useState<string>(editMatch?.motm?.player ?? "");
  const [motmPerf, setMotmPerf] = useState<string>(editMatch?.motm?.performance ?? "");
  const [notes, setNotes] = useState<string>(editMatch?.notes ?? "");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadMatchIntoForm = (id: string) => {
    setEditMatchId(id);
    const m = data.matches.find((x) => x.id === id);
    if (!m) return;
    setTeam1Id(m.team1Id ?? data.teams[0].id);
    setTeam2Id(m.team2Id ?? data.teams[1].id);
    setR1(String(m.innings?.[0]?.runs ?? 0));
    setW1(String(m.innings?.[0]?.wickets ?? 0));
    setO1(m.innings?.[0]?.overs ?? "12.0");
    setAo1(Boolean(m.innings?.[0]?.allOut));
    setR2(String(m.innings?.[1]?.runs ?? 0));
    setW2(String(m.innings?.[1]?.wickets ?? 0));
    setO2(m.innings?.[1]?.overs ?? "12.0");
    setAo2(Boolean(m.innings?.[1]?.allOut));
    setMotmName(m.motm?.player ?? "");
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

    const t1 = getTeamById(data, team1Id);
    const t2 = getTeamById(data, team2Id);

    let winnerId: string | undefined;
    let tie = false;
    let resultSummary = "Match Tied";
    if (runs1 > runs2) {
      winnerId = team1Id;
      resultSummary = `${t1?.name.replace("Nourish ", "") ?? "Team 1"} won by ${runs1 - runs2} run${runs1 - runs2 === 1 ? "" : "s"}`;
    } else if (runs2 > runs1) {
      winnerId = team2Id;
      const wktsLeft = Math.max(1, 10 - wkts2);
      resultSummary = `${t2?.name.replace("Nourish ", "") ?? "Team 2"} won by ${wktsLeft} wicket${wktsLeft === 1 ? "" : "s"}`;
    } else {
      tie = true;
    }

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
            teamId: winnerId ?? team1Id,
            performance: motmPerf.trim() || "Player of the Match",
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
          batting: editMatch.innings?.[0]?.batting ?? [],
          bowlingByOpponent: editMatch.innings?.[0]?.bowlingByOpponent ?? [],
        },
        {
          teamId: team2Id,
          runs: runs2,
          wickets: wkts2,
          overs: ballsToOvers(balls2),
          balls: balls2,
          allOut: allOut2,
          batting: editMatch.innings?.[1]?.batting ?? [],
          bowlingByOpponent: editMatch.innings?.[1]?.bowlingByOpponent ?? [],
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
    showToast("Exported tournament JSON!");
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

  const tabs: { id: AdminTab; label: string; icon: typeof Radio }[] = [
    { id: "scorer", label: t.admin.liveScorerTab, icon: Radio },
    { id: "edit", label: t.admin.editMatchTab, icon: Edit3 },
    { id: "data", label: t.admin.dataToolsTab, icon: Database },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
          {data.season.label} • {t.admin.eyebrow}
        </p>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
          {t.admin.title}
        </h2>
        <p className="text-xs text-[#FAF7F0]/65">{t.admin.subtitle}</p>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#4ADE80]/50 bg-[#1E6B3A]/35 px-4 py-2.5 text-xs font-semibold text-[#FAF7F0]">
          <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="glass-card grid grid-cols-3 gap-1.5 rounded-2xl p-1.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              id={`admin-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 font-display text-xs font-bold uppercase tracking-[0.07em] transition-all ${
                active
                  ? "bg-[#D4A017] text-[#081426] shadow-md"
                  : "text-[#FAF7F0]/70 hover:text-[#FAF7F0]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "scorer" && <LiveScorer />}

      {activeTab === "edit" && (
        <form
          onSubmit={handleSaveEditedMatch}
          className="glass-card space-y-5 rounded-2xl p-5"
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

          <div className="grid gap-4 sm:grid-cols-2">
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
              <div className="grid grid-cols-3 gap-2">
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Runs
                  <input
                    type="number"
                    min={0}
                    value={r1}
                    onChange={(e) => setR1(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-1.5 font-display text-sm text-[#FAF7F0]"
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
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-1.5 font-display text-sm text-[#FAF7F0]"
                  />
                </label>
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Overs
                  <input
                    type="text"
                    value={o1}
                    onChange={(e) => setO1(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-1.5 font-display text-sm text-[#FAF7F0]"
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
              <div className="grid grid-cols-3 gap-2">
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Runs
                  <input
                    type="number"
                    min={0}
                    value={r2}
                    onChange={(e) => setR2(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-1.5 font-display text-sm text-[#FAF7F0]"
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
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-1.5 font-display text-sm text-[#FAF7F0]"
                  />
                </label>
                <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
                  Overs
                  <input
                    type="text"
                    value={o2}
                    onChange={(e) => setO2(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-1.5 font-display text-sm text-[#FAF7F0]"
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
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="MOTM player name"
              value={motmName}
              onChange={(e) => setMotmName(e.target.value)}
              className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0] placeholder:text-[#FAF7F0]/40"
            />
            <input
              type="text"
              placeholder="MOTM performance (e.g. 42* & 2/10)"
              value={motmPerf}
              onChange={(e) => setMotmPerf(e.target.value)}
              className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0] placeholder:text-[#FAF7F0]/40"
            />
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
              Tournament Data Backup &amp; Sync
            </h3>
            <p className="mt-1 text-xs text-[#FAF7F0]/65">
              Changes made in the Live Scorer or Match Editor save automatically in this browser&apos;s local storage. Export JSON to share updates or commit back to your GitHub repo.
            </p>
            <p className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[#FAF7F0]/10 bg-[#081426]/80 px-3 py-1.5 text-xs">
              <span
                className={`h-2 w-2 rounded-full ${
                  hasCustomEdits ? "bg-[#4ADE80]" : "bg-[#D4A017]"
                }`}
              />
              {hasCustomEdits
                ? "Local custom updates are active."
                : "Using original verified Season 4 (2026) dataset."}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleExport}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D4A017]/50 bg-[#D4A017]/15 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#F2C14E] hover:bg-[#D4A017] hover:text-[#081426]"
            >
              <Download className="h-4 w-4" />
              {t.admin.exportJson}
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
