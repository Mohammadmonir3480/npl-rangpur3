"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Crown,
  Edit3,
  Plus,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { useSeason } from "./SeasonProvider";
import { TeamBadge } from "./TeamBadge";
import { buildPlayerId } from "@/lib/playerRegistry";
import type { CentralPlayer, PlayerRole } from "@/types/cricket";

const ROLES: PlayerRole[] = ["Batter", "Bowler", "All-Rounder", "Wicketkeeper"];

export function SquadManager() {
  const { data, upsertCentralPlayer, deleteCentralPlayer } = useSeason();
  const [selectedTeamId, setSelectedTeamId] = useState<string>(
    data.teams[0]?.id ?? "strikers"
  );
  const [editingPlayer, setEditingPlayer] = useState<CentralPlayer | null>(null);
  const [isNew, setIsNew] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [aliasesText, setAliasesText] = useState("");
  const [jerseyNumber, setJerseyNumber] = useState("");
  const [role, setRole] = useState<PlayerRole>("All-Rounder");
  const [battingStyle, setBattingStyle] = useState("");
  const [bowlingStyle, setBowlingStyle] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [isCaptain, setIsCaptain] = useState(false);

  const activeTeam = data.teams.find((t) => t.id === selectedTeamId);

  const teamPlayers = useMemo(
    () =>
      (data.players ?? [])
        .filter((p) => p.teamId === selectedTeamId)
        .sort((a, b) => Number(b.isCaptain) - Number(a.isCaptain) || a.fullName.localeCompare(b.fullName)),
    [data.players, selectedTeamId]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const openCreateForm = () => {
    setIsNew(true);
    setEditingPlayer(null);
    setFullName("");
    setAliasesText("");
    setJerseyNumber("");
    setRole("All-Rounder");
    setBattingStyle("");
    setBowlingStyle("");
    setPhotoUrl("");
    setIsCaptain(false);
  };

  const openEditForm = (player: CentralPlayer) => {
    setIsNew(false);
    setEditingPlayer(player);
    setFullName(player.fullName);
    setAliasesText(player.aliases.join(", "));
    setJerseyNumber(player.jerseyNumber !== undefined ? String(player.jerseyNumber) : "");
    setRole(player.role);
    setBattingStyle(player.battingStyle ?? "");
    setBowlingStyle(player.bowlingStyle ?? "");
    setPhotoUrl(player.photoUrl ?? "");
    setIsCaptain(player.isCaptain);
  };

  const closeForm = () => {
    setIsNew(false);
    setEditingPlayer(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = fullName.trim();
    if (!cleaned) return;

    const pid = editingPlayer?.playerId ?? buildPlayerId(cleaned, selectedTeamId);
    const parsedAliases = aliasesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: CentralPlayer = {
      playerId: pid,
      fullName: cleaned,
      aliases: Array.from(new Set([cleaned, ...parsedAliases])),
      teamId: selectedTeamId,
      jerseyNumber: jerseyNumber.trim() !== "" ? Math.max(0, Number(jerseyNumber) || 0) : undefined,
      role,
      battingStyle: battingStyle.trim() || undefined,
      bowlingStyle: bowlingStyle.trim() || undefined,
      photoUrl: photoUrl.trim() || undefined,
      isCaptain,
    };

    upsertCentralPlayer(payload, "super_admin");
    showToast(
      isNew
        ? `Added ${cleaned} (${pid}) to ${activeTeam?.name}.`
        : `Updated ${cleaned} (${pid}). All Scorecards & Stats reflect this name automatically.`
    );
    closeForm();
  };

  const previewId = editingPlayer?.playerId ?? (fullName.trim() ? buildPlayerId(fullName, selectedTeamId) : "pl_...");

  return (
    <div className="space-y-4">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#4ADE80]/50 bg-[#1E6B3A]/35 px-4 py-2.5 text-xs font-semibold text-[#FAF7F0]">
          <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Team selector pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {data.teams.map((tm) => {
            const active = tm.id === selectedTeamId;
            return (
              <button
                key={tm.id}
                type="button"
                onClick={() => {
                  setSelectedTeamId(tm.id);
                  closeForm();
                }}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                  active
                    ? "border-[#D4A017] bg-[#D4A017]/20 text-[#F2C14E]"
                    : "border-[#FAF7F0]/12 bg-[#081426]/70 text-[#FAF7F0]/75 hover:border-[#FAF7F0]/30"
                }`}
              >
                <TeamBadge team={tm} size="xs" />
                <span className="whitespace-nowrap">{tm.name}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          id="squad-add-player-btn"
          onClick={openCreateForm}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#D4A017] px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#081426] hover:bg-[#F2C14E]"
        >
          <Plus className="h-4 w-4" />
          Add Player
        </button>
      </div>

      {/* Create / Edit Player Drawer Card */}
      {(isNew || editingPlayer) && (
        <form
          onSubmit={handleSave}
          className="glass-card-elevated space-y-4 rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
                {isNew ? "Add New Central Player" : "Edit Central Player"}
              </p>
              <p className="font-mono text-xs text-[#FAF7F0]/70">
                Permanent ID: <strong className="text-[#F2C14E]">{previewId}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg border border-[#FAF7F0]/15 p-1.5 text-[#FAF7F0]/70 hover:text-[#FAF7F0]"
              aria-label="Close player form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
              Full Name *
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Imran Khan"
                className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
              />
            </label>

            <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
              Role
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as PlayerRole)}
                className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r} className="bg-[#081426]">
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
              Jersey #
              <input
                type="number"
                min={0}
                max={999}
                value={jerseyNumber}
                onChange={(e) => setJerseyNumber(e.target.value)}
                placeholder="e.g. 7"
                className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
              />
            </label>

            <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
              Batting Style
              <input
                type="text"
                value={battingStyle}
                onChange={(e) => setBattingStyle(e.target.value)}
                placeholder="e.g. Right-hand bat"
                className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
              />
            </label>

            <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
              Bowling Style
              <input
                type="text"
                value={bowlingStyle}
                onChange={(e) => setBowlingStyle(e.target.value)}
                placeholder="e.g. Right-arm medium"
                className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
              />
            </label>

            <label className="text-[10px] font-bold uppercase text-[#FAF7F0]/60">
              Photo URL (Optional)
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
              />
            </label>
          </div>

          <label className="block text-[10px] font-bold uppercase text-[#FAF7F0]/60">
            Aliases / Alternate Spellings (comma-separated)
            <input
              type="text"
              value={aliasesText}
              onChange={(e) => setAliasesText(e.target.value)}
              placeholder="e.g. Roton, Raton"
              className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
            />
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4A017]/35 bg-[#D4A017]/10 px-3 py-2 text-xs font-semibold text-[#F2C14E]">
            <input
              type="checkbox"
              checked={isCaptain}
              onChange={(e) => setIsCaptain(e.target.checked)}
              className="accent-[#D4A017]"
            />
            <Crown className="h-3.5 w-3.5" />
            Set as Team Captain for {activeTeam?.name}
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="cursor-pointer rounded-xl border border-[#FAF7F0]/15 px-4 py-2 text-xs font-semibold text-[#FAF7F0]/75"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1E6B3A] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0] hover:bg-[#258448]"
            >
              <UserCheck className="h-4 w-4" />
              Save Player
            </button>
          </div>
        </form>
      )}

      {/* Squad Roster Table */}
      <div className="glass-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <TeamBadge team={activeTeam} size="sm" />
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#FAF7F0]">
                {activeTeam?.name} ({teamPlayers.length})
              </h3>
              <p className="text-[11px] text-[#FAF7F0]/55">
                Captain: {activeTeam?.captain} • Auto-snapshot created before every edit
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-[#FAF7F0]/8">
          {teamPlayers.map((p) => (
            <div
              key={p.playerId}
              className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAF7F0]/[0.03]"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-[#FAF7F0]">
                    {p.fullName}
                  </span>
                  {p.isCaptain && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#D4A017] px-1.5 py-0.5 font-display text-[9px] font-bold text-[#081426]">
                      <Crown className="h-2.5 w-2.5" /> CAPTAIN
                    </span>
                  )}
                  <span className="rounded bg-[#102542] px-1.5 py-0.5 text-[10px] font-semibold text-[#FAF7F0]/75">
                    {p.role}
                  </span>
                  {p.jerseyNumber !== undefined && (
                    <span className="font-mono text-[10px] text-[#D4A017]">
                      #{p.jerseyNumber}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate font-mono text-[10px] text-[#FAF7F0]/45">
                  {p.playerId}
                  {p.aliases.length > 1 ? ` • aliases: ${p.aliases.join(", ")}` : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditForm(p)}
                  className="cursor-pointer rounded-lg border border-[#FAF7F0]/15 bg-[#081426] p-1.5 text-[#F2C14E] hover:border-[#D4A017]/60"
                  title={`Edit ${p.fullName}`}
                  aria-label={`Edit ${p.fullName}`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteCentralPlayer(p.playerId, "super_admin");
                    showToast(`Removed ${p.fullName} from active squad (historical match stats preserved).`);
                  }}
                  className="cursor-pointer rounded-lg border border-[#C81D25]/35 bg-[#C81D25]/10 p-1.5 text-[#F87171] hover:bg-[#C81D25] hover:text-[#FAF7F0]"
                  title={`Remove ${p.fullName} from active squad`}
                  aria-label={`Remove ${p.fullName}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
