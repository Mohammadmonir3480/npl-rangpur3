import type { CentralPlayer, PlayerRole } from "@/types/cricket";
import type { TournamentData } from "@/types/tournament";

function cleanRawName(raw: string): string {
  return raw
    .trim()
    .replace(/\s*\(c\)\s*$/i, "")
    .replace(/\s+/g, " ");
}

/**
 * Generate a permanent, deterministic playerId slug.
 * Explicit overrides guarantee Masud (Egg) [super-kings] and
 * Masud (Sec.) [royals] never collide.
 */
export function buildPlayerId(fullName: string, teamId: string): string {
  const lower = cleanRawName(fullName).toLowerCase();

  if (teamId === "super-kings" && (lower === "masud" || lower === "masud (egg)")) {
    return "pl_masud_egg";
  }
  if (
    teamId === "royals" &&
    (lower === "masud" || lower === "masud (sec.)" || lower === "masud (sec)")
  ) {
    return "pl_masud_sec";
  }

  const slug = lower
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `pl_${slug}`;
}

const KNOWN_TEAM_ALIASES: Record<string, Record<string, string[]>> = {
  strikers: {
    pl_lalit_roy: ["Lalit", "Lalit Roy (C)", "Lalit Roy"],
  },
  "super-kings": {
    pl_masud_egg: ["Masud", "Masud (Egg)"],
    pl_nazmul: ["Nazmul", "Nazmul (C)", "Najmul"],
    pl_somores: ["Somores", "Somoresh"],
  },
  thunderbolt: {
    pl_anupam_roy: ["Anupam", "Anupam Roy (C)", "Anupam Roy"],
    pl_juwel: ["Juwel", "Jual", "Jewel"],
    pl_sadekul: ["Sadekul", "Sadequl"],
  },
  royals: {
    pl_imran_khan: ["Imran", "Imran Khan (C)", "Imran Khan"],
    pl_raton: ["Raton", "Roton"],
    pl_shibu: ["Shibu", "Sibu"],
    pl_masud_sec: ["Masud", "Masud (Sec.)", "Masud (Sec)"],
  },
};

function inferInitialRole(
  playerName: string,
  hasBat: boolean,
  hasBowl: boolean
): PlayerRole {
  if (hasBat && hasBowl) return "All-Rounder";
  if (hasBowl && !hasBat) return "Bowler";
  if (hasBat) return "Batter";
  void playerName;
  return "All-Rounder";
}

export function getPlayerById(
  players: CentralPlayer[] | undefined,
  playerId?: string
): CentralPlayer | undefined {
  if (!players || !playerId) return undefined;
  return players.find((p) => p.playerId === playerId);
}

export function getPlayersForTeam(
  players: CentralPlayer[] | undefined,
  teamId: string
): CentralPlayer[] {
  if (!players) return [];
  return players.filter((p) => p.teamId === teamId);
}

export function resolvePlayerName(
  players: CentralPlayer[] | undefined,
  playerId?: string,
  fallbackName?: string
): string {
  const found = getPlayerById(players, playerId);
  if (found) return found.fullName;
  return fallbackName ? cleanRawName(fallbackName) : "Unknown Player";
}

/**
 * Find a playerId inside a specific team by exact fullName, alias, or cleaned name.
 */
export function findPlayerIdInTeam(
  players: CentralPlayer[],
  teamId: string,
  rawName: string
): string | undefined {
  const rawTrim = rawName.trim().toLowerCase();
  const cleaned = cleanRawName(rawName).toLowerCase();
  const teamPlayers = players.filter((p) => p.teamId === teamId);

  for (const p of teamPlayers) {
    if (p.fullName.toLowerCase() === cleaned || p.fullName.toLowerCase() === rawTrim) {
      return p.playerId;
    }
    if (
      p.aliases.some(
        (a) => a.toLowerCase() === rawTrim || cleanRawName(a).toLowerCase() === cleaned
      )
    ) {
      return p.playerId;
    }
  }

  // Fallback check via canonical alias map
  const known = KNOWN_TEAM_ALIASES[teamId] ?? {};
  for (const [pid, aliases] of Object.entries(known)) {
    if (
      aliases.some(
        (a) => a.toLowerCase() === rawTrim || cleanRawName(a).toLowerCase() === cleaned
      )
    ) {
      return pid;
    }
  }

  return undefined;
}

/**
 * Safe idempotent migration utility:
 * 1. Preserves 100% of existing match scores, overs, extras, wickets, and NRR.
 * 2. Builds a single central `players[]` collection with permanent unique `playerId`s.
 * 3. Attaches `playerId` to every squad slot, batting entry, bowling entry, and MOTM.
 * 4. Keeps `pl_masud_egg` (super-kings) and `pl_masud_sec` (royals) strictly separate.
 */
export function migrateTournamentToCentralPlayers(
  input: TournamentData
): TournamentData {
  const existingById = new Map<string, CentralPlayer>(
    (input.players ?? []).map((p) => [p.playerId, p])
  );

  // Track which players batted or bowled to refine initial role assignment
  const battedIds = new Set<string>();
  const bowledIds = new Set<string>();

  const playersList: CentralPlayer[] = [];
  const addedIds = new Set<string>();

  // Step 1: Register all players from team squads first
  for (const team of input.teams) {
    for (const member of team.squad) {
      const pid = member.playerId ?? buildPlayerId(member.name, team.id);
      if (addedIds.has(pid)) continue;
      addedIds.add(pid);

      const existing = existingById.get(pid);
      const baseAliases = KNOWN_TEAM_ALIASES[team.id]?.[pid] ?? [];
      const mergedAliases = Array.from(
        new Set([
          ...(existing?.aliases ?? []),
          ...baseAliases,
          member.name.trim(),
          cleanRawName(member.name),
          ...(member.isCaptain ? [`${cleanRawName(member.name)} (C)`] : []),
        ])
      );

      playersList.push({
        playerId: pid,
        fullName: existing?.fullName ?? cleanRawName(member.name),
        aliases: mergedAliases,
        teamId: existing?.teamId ?? team.id,
        jerseyNumber: existing?.jerseyNumber,
        photoUrl: existing?.photoUrl,
        role: existing?.role ?? "All-Rounder",
        battingStyle: existing?.battingStyle,
        bowlingStyle: existing?.bowlingStyle,
        isCaptain: existing?.isCaptain ?? Boolean(member.isCaptain),
      });
    }
  }

  // Include any central players created via Admin CRUD that aren't in team.squad yet
  for (const p of input.players ?? []) {
    if (!addedIds.has(p.playerId)) {
      addedIds.add(p.playerId);
      playersList.push(p);
    }
  }

  // Helper: ensure any historical scorecard name resolves to a CentralPlayer
  const ensurePlayerId = (teamId: string, rawName: string): string => {
    const matched = findPlayerIdInTeam(playersList, teamId, rawName);
    if (matched) {
      // Record alias if new spelling variant discovered
      const target = playersList.find((p) => p.playerId === matched);
      if (target && !target.aliases.includes(rawName.trim())) {
        target.aliases.push(rawName.trim());
      }
      return matched;
    }

    const pid = buildPlayerId(rawName, teamId);
    const already = playersList.find((p) => p.playerId === pid);
    if (already) return already.playerId;

    const clean = cleanRawName(rawName);
    playersList.push({
      playerId: pid,
      fullName: clean,
      aliases: Array.from(new Set([rawName.trim(), clean])),
      teamId,
      role: "All-Rounder",
      isCaptain: /\(c\)/i.test(rawName),
    });
    addedIds.add(pid);
    return pid;
  };

  // Step 2: Map every match entry to its exact playerId (zero score mutations!)
  const migratedMatches = input.matches.map((match) => {
    const nextInnings = match.innings?.map((inn) => {
      const oppTeamId =
        match.team1Id === inn.teamId ? match.team2Id : match.team1Id;

      const nextBatting = inn.batting.map((b) => {
        const pid = b.playerId ?? ensurePlayerId(inn.teamId, b.name);
        battedIds.add(pid);
        return {
          ...b,
          playerId: pid,
        };
      });

      const nextBowling = inn.bowlingByOpponent.map((bw) => {
        const bowlingTeamId = oppTeamId ?? inn.teamId;
        const pid = bw.playerId ?? ensurePlayerId(bowlingTeamId, bw.name);
        bowledIds.add(pid);
        return {
          ...bw,
          playerId: pid,
        };
      });

      return {
        ...inn,
        batting: nextBatting,
        bowlingByOpponent: nextBowling,
      };
    });

    const nextMotm = match.motm
      ? {
          ...match.motm,
          playerId:
            match.motm.playerId ??
            ensurePlayerId(match.motm.teamId, match.motm.player),
        }
      : undefined;

    return {
      ...match,
      motm: nextMotm,
      innings: nextInnings,
    };
  });

  // Step 3: Refine inferred roles ONLY for players that didn't already have a saved custom role
  const finalPlayers = playersList.map((p) => {
    const hadExplicitRole = existingById.has(p.playerId);
    if (hadExplicitRole) return p;
    return {
      ...p,
      role: inferInitialRole(p.fullName, battedIds.has(p.playerId), bowledIds.has(p.playerId)),
    };
  });

  // Step 4: Keep team.squad and captainPlayerId synchronized with central registry
  const migratedTeams = input.teams.map((team) => {
    const teamPlayers = finalPlayers.filter((p) => p.teamId === team.id);
    const captainPlayer =
      teamPlayers.find((p) => p.isCaptain) ??
      teamPlayers.find(
        (p) => p.fullName.toLowerCase() === cleanRawName(team.captain).toLowerCase()
      );
    return {
      ...team,
      captain: captainPlayer?.fullName ?? team.captain,
      captainPlayerId: captainPlayer?.playerId ?? team.captainPlayerId,
      squad: teamPlayers.map((p) => ({
        playerId: p.playerId,
        name: p.fullName,
        role: p.role,
        isCaptain: p.isCaptain,
      })),
    };
  });

  return {
    ...input,
    schemaVersion: "2.0.0",
    teams: migratedTeams,
    players: finalPlayers,
    matches: migratedMatches,
  };
}
