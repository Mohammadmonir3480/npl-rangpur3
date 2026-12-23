import type { AdminRole, BackupSnapshot } from "@/types/cricket";
import type { TournamentData } from "@/types/tournament";

const MAX_SNAPSHOTS = 10;
const snapshotStorageKey = (seasonId: string) => `npl_backups_${seasonId}`;

export function loadBackupSnapshots(seasonId: string): BackupSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(snapshotStorageKey(seasonId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BackupSnapshot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBackupSnapshot(
  seasonId: string,
  currentData: TournamentData,
  reason: string,
  actorRole: AdminRole | "system" = "system",
  matchSummary?: string
): BackupSnapshot[] {
  const existing = loadBackupSnapshots(seasonId);
  const snapshot: BackupSnapshot = {
    id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    reason,
    actorRole,
    matchSummary,
    data: JSON.parse(JSON.stringify(currentData)) as TournamentData,
  };
  const next = [snapshot, ...existing].slice(0, MAX_SNAPSHOTS);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(snapshotStorageKey(seasonId), JSON.stringify(next));
    } catch {
      // Ignore quota exceeded
    }
  }
  return next;
}

export function validateTournamentBackupJson(
  payload: unknown
): { valid: boolean; errors: string[]; data?: TournamentData } {
  const errors: string[] = [];
  if (!payload || typeof payload !== "object") {
    return { valid: false, errors: ["File is not a valid JSON object."] };
  }

  const obj = payload as Record<string, unknown>;
  if (!obj.league || typeof obj.league !== "object") {
    errors.push("Missing required 'league' metadata.");
  }
  if (!obj.season || typeof obj.season !== "object") {
    errors.push("Missing required 'season' configuration.");
  }
  if (!Array.isArray(obj.teams) || obj.teams.length < 2) {
    errors.push("Missing or invalid 'teams' array (must contain at least 2 teams).");
  }
  if (!Array.isArray(obj.matches) || obj.matches.length === 0) {
    errors.push("Missing or empty 'matches' array.");
  }

  if (Array.isArray(obj.matches)) {
    const teamIds = new Set(
      Array.isArray(obj.teams)
        ? obj.teams
            .map((t) => (t as { id?: string }).id)
            .filter((id): id is string => Boolean(id))
        : []
    );
    obj.matches.forEach((m, idx) => {
      const match = m as { id?: string; matchNumber?: number; team1Id?: string; team2Id?: string; innings?: Array<{ wickets?: number }> };
      if (!match.id || typeof match.matchNumber !== "number") {
        errors.push(`Match at index ${idx} is missing 'id' or numeric 'matchNumber'.`);
      }
      if (match.team1Id && !teamIds.has(match.team1Id)) {
        errors.push(`Match ${match.matchNumber ?? idx + 1} references unknown team1Id "${match.team1Id}".`);
      }
      if (match.team2Id && !teamIds.has(match.team2Id)) {
        errors.push(`Match ${match.matchNumber ?? idx + 1} references unknown team2Id "${match.team2Id}".`);
      }
      if (Array.isArray(match.innings)) {
        match.innings.forEach((inn, ii) => {
          if (typeof inn.wickets === "number" && (inn.wickets < 0 || inn.wickets > 10)) {
            errors.push(`Match ${match.matchNumber ?? idx + 1} Innings ${ii + 1} has invalid wickets (${inn.wickets}).`);
          }
        });
      }
    });
  }

  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, errors: [], data: payload as TournamentData };
}
