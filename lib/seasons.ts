import season4Json from "@/data/npl_season4_data.json";
import { SeasonRegistryEntry, Team, TournamentData } from "@/types/tournament";

const season4Data = season4Json as TournamentData;

/**
 * Multi-season data registry.
 * Adding Season 5+ only requires dropping `data/npl_season5_data.json`
 * and registering it here.
 */
export const SEASON_REGISTRY: SeasonRegistryEntry[] = [
  {
    id: "season-4",
    label: "Season 4 (2026)",
    year: 2026,
    status: "active",
    available: true,
  },
  {
    id: "season-5",
    label: "Season 5 (2027) — Upcoming",
    year: 2027,
    status: "upcoming",
    available: false,
  },
];

const SEASON_DATA_MAP: Record<string, TournamentData> = {
  "season-4": season4Data,
};

export const DEFAULT_SEASON_ID = "season-4";

export function getTournamentData(seasonId: string = DEFAULT_SEASON_ID): TournamentData {
  return SEASON_DATA_MAP[seasonId] ?? season4Data;
}

export function getTeamById(data: TournamentData, teamId?: string): Team | undefined {
  if (!teamId) return undefined;
  return data.teams.find((t) => t.id === teamId);
}
