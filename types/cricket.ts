export type PlayerRole = "Batter" | "Bowler" | "All-Rounder" | "Wicketkeeper";

export type AdminRole = "super_admin" | "live_scorer";

export interface CentralPlayer {
  playerId: string;
  fullName: string;
  aliases: string[];
  teamId: string;
  jerseyNumber?: number;
  photoUrl?: string;
  role: PlayerRole;
  battingStyle?: string;
  bowlingStyle?: string;
  isCaptain: boolean;
}

export interface AdminSession {
  authenticated: boolean;
  role: AdminRole | null;
  email?: string;
  mode: "firebase" | "env_session" | "demo";
}

export interface BackupSnapshot {
  id: string;
  createdAt: string;
  reason: string;
  actorRole: AdminRole | "system";
  matchSummary?: string;
  data: import("./tournament").TournamentData;
}

export interface ScorecardValidationIssue {
  severity: "error" | "warning";
  inningsIndex: number;
  field: string;
  message: string;
}

export interface ScorecardValidationResult {
  valid: boolean;
  errors: ScorecardValidationIssue[];
  warnings: ScorecardValidationIssue[];
}

export interface HeadToHeadRecord {
  team1Id: string;
  team1Name: string;
  team2Id: string;
  team2Name: string;
  played: number;
  wins: number;
  losses: number;
  ties: number;
}

export interface PlayoffMatchup {
  matchId: string;
  matchNumber: number;
  leg: string;
  stage: "playoff" | "final";
  team1Id?: string;
  team2Id?: string;
  team1Label: string;
  team2Label: string;
  description: string;
}
