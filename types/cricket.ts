export type PlayerRole = "Batter" | "Bowler" | "All-Rounder" | "Wicketkeeper";

export type AdminRole = "super_admin" | "live_scorer";

export type DismissalType =
  | "Bowled"
  | "Caught"
  | "LBW"
  | "Run Out"
  | "Stumped"
  | "Hit Wicket";

export type ShotZone =
  | "Straight"
  | "Mid-Off"
  | "Cover"
  | "Point"
  | "Third Man"
  | "Fine Leg"
  | "Mid-Wicket"
  | "Mid-On";

export interface MvpWeights {
  runPts: number;
  wicketPts: number;
  fieldingPts: number;
  motmBonus: number;
}

export const DEFAULT_MVP_WEIGHTS: MvpWeights = {
  runPts: 1,
  wicketPts: 20,
  fieldingPts: 5,
  motmBonus: 15,
};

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

export type BallEventType = "run" | "wide" | "noball" | "bye" | "legbye" | "wicket";

export interface BallEventRecord {
  id: string;
  seq: number;
  type: BallEventType;
  /** Runs credited to the batter (0 on wide/bye/legbye). */
  batRuns: number;
  /** Extra runs (1+ for wide/noball, 1+ for bye/legbye). */
  extraRuns: number;
  /** Total runs added to team score (batRuns + extraRuns). */
  totalRuns: number;
  /** False for Wide and No Ball. */
  legal: boolean;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  dismissalType?: DismissalType;
  outBatterId?: string;
  fielderId?: string;
  nextBatterId?: string;
  shotZone?: ShotZone;
  manualOverStartBowlerId?: string;
  /** Computed during replay for display/edit */
  overLabel?: string;
  overNumber?: number;
  ballChip?: string;
  commentary?: string;
  timestamp: string;
}

export interface LiveBatterLine {
  playerId: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText: string;
  strikeRate: number;
  reached50AtBall?: number;
}

export interface LiveBowlerLine {
  playerId: string;
  name: string;
  legalBalls: number;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  wides: number;
  noBalls: number;
  economy: number;
}

export interface PartnershipRecord {
  wicketNumber: number;
  batter1Id: string;
  batter2Id: string;
  runs: number;
  balls: number;
  isActive: boolean;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  overs: string;
  batterId: string;
  batterName: string;
}

export interface FieldingCredit {
  playerId: string;
  catches: number;
  runOuts: number;
  stumpings: number;
}

export interface ComputedInningsState {
  teamId: string;
  bowlingTeamId: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  extras: number;
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  allOut: boolean;
  inningsComplete: boolean;
  completionReason?: "overs" | "all_out" | "target_reached";
  currentStrikerId: string;
  currentNonStrikerId: string;
  currentBowlerId: string;
  lastOverBowlerId?: string;
  needsNewBowler: boolean;
  needsNewBatter: boolean;
  currentOverNumber: number;
  currentOverEvents: BallEventRecord[];
  previousOverEvents: BallEventRecord[];
  batters: LiveBatterLine[];
  bowlers: LiveBowlerLine[];
  partnerships: PartnershipRecord[];
  activePartnership: PartnershipRecord | null;
  fallOfWickets: FallOfWicket[];
  fieldingCredits: FieldingCredit[];
  events: BallEventRecord[];
  commentaryFeed: BallEventRecord[];
}

export interface LiveInningsConfig {
  teamId: string;
  bowlingTeamId: string;
  openingStrikerId: string;
  openingNonStrikerId: string;
  openingBowlerId: string;
  events: BallEventRecord[];
  /** Tracks manual strike swaps indexed by event length (before that event). */
  manualSwapsAtLength?: number[];
  /** Tracks bowler override at completed-over boundaries (overIndex -> bowlerId). */
  bowlerForOver?: Record<number, string>;
}

export interface LiveMatchState {
  matchId: string;
  matchNumber: number;
  tossWinnerId: string;
  tossDecision: "bat" | "field";
  currentInnings: 1 | 2;
  inn1: LiveInningsConfig;
  inn2?: LiveInningsConfig;
  target?: number;
  status: "live" | "completed";
  updatedAt: string;
}
