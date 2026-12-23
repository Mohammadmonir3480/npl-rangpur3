"use client";

import { useState } from "react";
import Link from "next/link";
import { Archive, ArrowLeft, CheckCircle2, Crown, Lock, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { TeamBadge } from "@/components/TeamBadge";
import { PlayerLink } from "@/components/PlayerLink";
import { computeStandings } from "@/lib/standings";
import { computeAdvancedStats } from "@/lib/statsEngine";
import { getTeamById } from "@/lib/seasons";

export default function SeasonArchivePage() {
  const {
    seasonId,
    setSeasonId,
    seasons,
    data,
    standings,
    archiveCurrentSeasonAndInitNext,
    unarchiveSeason,
    getSeasonSnapshot,
  } = useSeason();

  const [champId, setChampId] = useState(standings[0]?.team.id ?? "");
  const [runnerId, setRunnerId] = useState(standings[1]?.team.id ?? "");
  const [notes, setNotes] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const handleArchive = () => {
    const res = archiveCurrentSeasonAndInitNext({
      championTeamId: champId || standings[0]?.team.id,
      runnerUpTeamId: runnerId || standings[1]?.team.id,
      notes: notes.trim() || undefined,
    });
    if (res.ok) {
      setToast(`Archived ${data.season.label} safely and initialized ${res.newSeasonId.replace("-", " ").toUpperCase()}! Use the Season Switcher to browse anytime.`);
      window.setTimeout(() => setToast(null), 5000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/tournament"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#FAF7F0]/15 bg-[#081426]/80 px-3 py-2 text-xs font-semibold text-[#FAF7F0]/80 hover:border-[#D4A017]/60 hover:text-[#F2C14E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Tournament Dashboard
        </Link>
        <Link
          href="/tournament/awards"
          className="rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/15 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F2C14E]"
        >
          Trophy Gallery
        </Link>
      </div>

      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
          NPL Rangpur-3 • Historical Vault
        </p>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
          Multi-Season Archive
        </h2>
        <p className="text-xs text-[#FAF7F0]/65">
          Lock completed seasons with final standings, trophy winners &amp; awards while initializing the next season cleanly
        </p>
      </div>

      {toast && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#4ADE80]/50 bg-[#1E6B3A]/25 px-4 py-3 text-xs font-semibold text-[#86EFAC]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Registered Seasons Vault */}
      <div className="grid gap-4 md:grid-cols-2">
        {seasons.map((entry) => {
          const snap = getSeasonSnapshot(entry.id);
          const snapStandings = snap ? computeStandings(snap) : [];
          const snapAwards = snap ? computeAdvancedStats(snap, false).awards : null;
          const champion = snap ? getTeamById(snap, snap.season.championTeamId) : undefined;
          const isCurrent = seasonId === entry.id;
          const isArchived = entry.status === "completed" || snap?.season.status === "completed";

          return (
            <article
              key={entry.id}
              className={`glass-card-elevated rounded-2xl border p-5 space-y-4 ${
                isCurrent ? "border-[#D4A017]/65" : "border-[#FAF7F0]/12"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Archive className="h-4 w-4 text-[#D4A017]" />
                    <h3 className="font-display text-lg font-bold uppercase text-[#FAF7F0]">
                      {entry.label}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#FAF7F0]/60">
                    Year {entry.year} • {snap ? `${snap.matches.filter((m) => m.status === "completed").length} completed matches` : "Awaiting initialization"}
                  </p>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isArchived
                      ? "bg-[#D4A017]/20 text-[#F2C14E]"
                      : entry.available
                      ? "bg-[#1E6B3A]/35 text-[#4ADE80]"
                      : "bg-[#FAF7F0]/10 text-[#FAF7F0]/55"
                  }`}
                >
                  {isArchived ? "Archived" : entry.available ? "Active" : "Upcoming"}
                </span>
              </div>

              {snap && (
                <div className="space-y-2 rounded-xl bg-[#081426]/70 p-3 text-xs">
                  {champion ? (
                    <div className="flex items-center gap-2 font-semibold text-[#F2C14E]">
                      <Crown className="h-4 w-4" />
                      <TeamBadge team={champion} size="xs" />
                      <span>Champion: {champion.name}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-[#FAF7F0]/65">
                      <Trophy className="h-4 w-4 text-[#D4A017]" />
                      <span>
                        Current Leader: {snapStandings[0]?.team.name ?? "Season Fresh"} ({snapStandings[0]?.points ?? 0} pts)
                      </span>
                    </div>
                  )}

                  {snapAwards?.orangeCap && (
                    <p className="text-[11px] text-[#FAF7F0]/75">
                      Orange Cap:{" "}
                      <PlayerLink
                        playerId={snapAwards.orangeCap.playerId}
                        teamId={snapAwards.orangeCap.team.id}
                        fallbackName={snapAwards.orangeCap.name}
                        className="font-semibold text-[#FFB74D]"
                      />{" "}
                      ({snapAwards.orangeCap.runs}R)
                    </p>
                  )}
                  {snapAwards?.purpleCap && (
                    <p className="text-[11px] text-[#FAF7F0]/75">
                      Purple Cap:{" "}
                      <PlayerLink
                        playerId={snapAwards.purpleCap.playerId}
                        teamId={snapAwards.purpleCap.team.id}
                        fallbackName={snapAwards.purpleCap.name}
                        className="font-semibold text-[#4ADE80]"
                      />{" "}
                      ({snapAwards.purpleCap.wickets}W)
                    </p>
                  )}
                  {snap.season.archiveNotes && (
                    <p className="pt-1 text-[11px] italic text-[#FAF7F0]/55">
                      &ldquo;{snap.season.archiveNotes}&rdquo;
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {entry.available && (
                  <button
                    type="button"
                    onClick={() => setSeasonId(entry.id)}
                    className={`cursor-pointer rounded-xl px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider ${
                      isCurrent
                        ? "bg-[#D4A017] text-[#081426]"
                        : "border border-[#D4A017]/40 bg-[#D4A017]/15 text-[#F2C14E] hover:bg-[#D4A017] hover:text-[#081426]"
                    }`}
                  >
                    {isCurrent ? "Viewing Now" : "Browse Season"}
                  </button>
                )}
                {isArchived && (
                  <button
                    type="button"
                    onClick={() => unarchiveSeason(entry.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-[11px] font-semibold text-[#FAF7F0]/75 hover:border-[#D4A017]/40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reopen
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Admin Season Lock & Next Season Launcher */}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4.5 w-4.5 text-[#D4A017]" />
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
            Archive {data.season.label} &amp; Initialize Next Season
          </h3>
        </div>
        <p className="text-xs text-[#FAF7F0]/65">
          Safely snapshots {data.season.label} (keeping all scorecards, standings, charts &amp; career profiles permanently browsable via the Season Switcher) and creates a clean Season {data.season.number + 1} ({data.season.year + 1}) workspace carrying over your franchises and central players.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="archive-champ-select" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
              Season Champion
            </label>
            <select
              id="archive-champ-select"
              value={champId}
              onChange={(e) => setChampId(e.target.value)}
              className="w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs font-semibold text-[#FAF7F0]"
            >
              {data.teams.map((tm) => (
                <option key={tm.id} value={tm.id}>
                  {tm.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="archive-runner-select" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/60">
              Runner-Up
            </label>
            <select
              id="archive-runner-select"
              value={runnerId}
              onChange={(e) => setRunnerId(e.target.value)}
              className="w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs font-semibold text-[#FAF7F0]"
            >
              {data.teams.map((tm) => (
                <option key={tm.id} value={tm.id}>
                  {tm.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="archive-notes-input" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/60">
            Archive Summary Note (Optional)
          </label>
          <input
            id="archive-notes-input"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Completed Dec 2026 Grand Final — Rangpur-3"
            className="w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0] placeholder:text-[#FAF7F0]/35"
          />
        </div>

        <button
          type="button"
          id="archive-season-submit"
          onClick={handleArchive}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#D4A017] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#081426] hover:bg-[#F2C14E]"
        >
          <Sparkles className="h-4 w-4" />
          Archive {data.season.label} &amp; Launch Season {data.season.number + 1}
        </button>
      </section>
    </div>
  );
}
