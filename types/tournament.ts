export type MatchStage = "league" | "playoff" | "final";
export type MatchStatus = "completed" | "live" | "upcoming" | "scheduled";

import type {
  BallEventRecord,
  CentralPlayer,
  FieldingCredit,
  LiveMatchState,
  MvpWeights,
  PartnershipRecord,
} from "./cricket";

export interface LeagueInfo {
  id: string;
  name: string;
  shortName: string;
  nameBn: string;
  organizer: string;
  venue: string;
  tagline: string;
  heroTagline: string;
}

export interface PointsSystem {
  win: number;
  tie: number;
  noResult: number;
  loss: number;
}

export interface SeasonMeta {
  id: string;
  number: number;
  year: number;
  label: string;
  status: "active" | "completed" | "upcoming";
  oversPerInnings: number;
  ballsPerInnings: number;
  totalMatches: number;
  leagueMatches: number;
  playoffMatches: number;
  finalMatches: number;
  topQualifiers: number;
  pointsSystem: PointsSystem;
  nrrRule: string;
  mvpWeights?: MvpWeights;
  championTeamId?: string;
  runnerUpTeamId?: string;
  archivedAt?: string;
  archiveNotes?: string;
}

export interface Player {
  playerId?: string;
  name: string;
  role?: string;
  isCaptain?: boolean;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  logo?: string;
  captain: string;
  captainBn: string;
  captainPlayerId?: string;
  colors: {
    primary: string;
    secondary: string;
  };
  squad: Player[];
}

export interface BattingEntry {
  playerId?: string;
  name: string;
  runs: number;
  balls?: number;
  notOut?: boolean;
  fours?: number;
  sixes?: number;
  ones?: number;
  reached50AtBall?: number;
  dismissal?: string;
  notes?: string;
}

export interface BowlingEntry {
  playerId?: string;
  name: string;
  overs?: string;
  maidens?: number;
  wickets: number;
  runs?: number;
  wides?: number;
  noBalls?: number;
  economy?: number;
}

export interface Innings {
  teamId: string;
  runs: number;
  wickets: number;
  overs: string;
  balls: number;
  allOut: boolean;
  extras?: number;
  batting: BattingEntry[];
  bowlingByOpponent: BowlingEntry[];
  fieldingCredits?: FieldingCredit[];
  partnerships?: PartnershipRecord[];
  events?: BallEventRecord[];
  scorecardPartial?: boolean;
}

export interface MotmInfo {
  playerId?: string;
  player: string;
  teamId: string;
  performance: string;
}

export interface Match {
  id: string;
  matchNumber: number;
  stage: MatchStage;
  leg: string;
  date: string;
  time: string;
  isoDateTime?: string;
  venue: string;
  status: MatchStatus;
  team1Id?: string;
  team2Id?: string;
  team1Label?: string;
  team2Label?: string;
  winnerId?: string;
  tie?: boolean;
  noResult?: boolean;
  resultSummary?: string;
  highlightTag?: string;
  notes?: string;
  motm?: MotmInfo;
  innings?: Innings[];
}

export interface TournamentData {
  schemaVersion: string;
  league: LeagueInfo;
  season: SeasonMeta;
  teams: Team[];
  players?: CentralPlayer[];
  matches: Match[];
  liveMatches?: Record<string, LiveMatchState>;
}

export interface StandingRow {
  rank: number;
  team: Team;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  runsFor: number;
  ballsFor: number;
  oversFor: string;
  runsAgainst: number;
  ballsAgainst: number;
  oversAgainst: string;
  runRateFor: number;
  runRateAgainst: number;
  nrr: number;
  nrrFormatted: string;
  qualified: boolean;
  inPlayoffZone: boolean;
  form: ("W" | "L" | "T" | "NR")[];
}

export interface SeasonRegistryEntry {
  id: string;
  label: string;
  year: number;
  status: "active" | "completed" | "upcoming";
  available: boolean;
}
