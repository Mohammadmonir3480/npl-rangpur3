import type {
  HeadToHeadRecord,
  PlayoffMatchup,
  ScorecardValidationIssue,
  ScorecardValidationResult,
} from "@/types/cricket";
import type {
  Innings,
  Match,
  StandingRow,
  TournamentData,
} from "@/types/tournament";
import { computeStandings, ballsToOvers } from "./standings";

export { computeStandings, ballsToOvers };

/**
 * Parse match start time in Bangladesh Standard Time (UTC+06:00).
 */
export function getMatchTimestampBST(match: Match): number | null {
  if (match.isoDateTime && match.isoDateTime !== "TBA") {
    const ms = new Date(match.isoDateTime).getTime();
    if (Number.isFinite(ms)) return ms;
  }
  if (!match.date || match.date === "TBA") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(match.date.trim())) return null;
  const timePart =
    match.time && match.time !== "TBA" && /^\d{1,2}:\d{2}$/.test(match.time.trim())
      ? match.time.trim().padStart(5, "0")
      : "15:30";
  const ms = new Date(`${match.date.trim()}T${timePart}:00+06:00`).getTime();
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Select the hero featured match for Home:
 * 1. Any `live` match takes top priority.
 * 2. Next chronological `upcoming` / `scheduled` match with a valid BST date.
 * 3. Fallback to first remaining `upcoming`/`scheduled` TBA match.
 */
export function selectFeaturedMatch(matches: Match[]): Match | undefined {
  const live = matches.find((m) => m.status === "live");
  if (live) return live;

  const pending = matches.filter(
    (m) => m.status === "upcoming" || m.status === "scheduled"
  );
  if (pending.length === 0) return undefined;

  const dated = pending
    .map((m) => ({ match: m, ms: getMatchTimestampBST(m) }))
    .filter((item): item is { match: Match; ms: number } => item.ms !== null)
    .sort((a, b) => a.ms - b.ms || a.match.matchNumber - b.match.matchNumber);

  if (dated.length > 0) return dated[0].match;
  return [...pending].sort((a, b) => a.matchNumber - b.matchNumber)[0];
}

/**
 * Validate cricket scorecard before saving:
 * - Hard errors block corrupt data (wickets > 10, overs > maxOvers, balls digit > 5).
 * - Non-blocking audit warnings alert when batting sum + extras != total runs.
 */
export function validateScorecard(
  inningsList: Innings[],
  maxOvers: number = 12
): ScorecardValidationResult {
  const errors: ScorecardValidationIssue[] = [];
  const warnings: ScorecardValidationIssue[] = [];

  inningsList.forEach((inn, idx) => {
    const innLabel = `Innings ${idx + 1}`;
    if (!Number.isFinite(inn.runs) || inn.runs < 0) {
      errors.push({
        severity: "error",
        inningsIndex: idx,
        field: "runs",
        message: `${innLabel}: Total runs cannot be negative.`,
      });
    }
    if (!Number.isFinite(inn.wickets) || inn.wickets < 0 || inn.wickets > 10) {
      errors.push({
        severity: "error",
        inningsIndex: idx,
        field: "wickets",
        message: `${innLabel}: Wickets must be between 0 and 10.`,
      });
    }

    const oversStr = (inn.overs ?? "").trim();
    if (!/^\d+(\.\d+)?$/.test(oversStr)) {
      errors.push({
        severity: "error",
        inningsIndex: idx,
        field: "overs",
        message: `${innLabel}: Overs "${oversStr}" must be numeric (e.g. 12.0 or 10.4).`,
      });
    } else {
      const [ovPart, ballPart] = oversStr.split(".");
      const ov = Number(ovPart);
      const b = ballPart !== undefined ? Number(ballPart) : 0;
      if (b < 0 || b > 5 || (ballPart !== undefined && ballPart.length > 1)) {
        errors.push({
          severity: "error",
          inningsIndex: idx,
          field: "overs",
          message: `${innLabel}: Invalid balls digit in "${oversStr}" (must be .0 to .5).`,
        });
      }
      const totalBalls = ov * 6 + b;
      if (totalBalls > maxOvers * 6) {
        errors.push({
          severity: "error",
          inningsIndex: idx,
          field: "overs",
          message: `${innLabel}: Overs (${oversStr}) exceed the ${maxOvers}.0 over limit.`,
        });
      }
    }

    // Non-blocking audit warning: check batting sum + extras vs total runs
    if (inn.batting && inn.batting.length > 0) {
      const batSum = inn.batting.reduce((acc, b) => acc + (Number(b.runs) || 0), 0);
      const extras = Number(inn.extras) || 0;
      const computed = batSum + extras;
      if (computed !== inn.runs) {
        warnings.push({
          severity: "warning",
          inningsIndex: idx,
          field: "audit",
          message: `${innLabel} audit notice: Batting sum (${batSum}) + Extras (${extras}) = ${computed}, which differs from Total Runs (${inn.runs}). Save is still allowed for partial/historical cards.`,
        });
      }
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Full-name Head-to-Head calculation derived exclusively from central matches store.
 */
export function computeHeadToHeadMatrix(data: TournamentData): HeadToHeadRecord[] {
  const results: HeadToHeadRecord[] = [];
  const completedLeague = data.matches.filter(
    (m) => m.status === "completed" && m.stage === "league"
  );

  for (const t1 of data.teams) {
    for (const t2 of data.teams) {
      if (t1.id === t2.id) continue;
      const meetings = completedLeague.filter(
        (m) =>
          (m.team1Id === t1.id && m.team2Id === t2.id) ||
          (m.team1Id === t2.id && m.team2Id === t1.id)
      );
      const wins = meetings.filter((m) => m.winnerId === t1.id).length;
      const losses = meetings.filter((m) => m.winnerId === t2.id).length;
      const ties = meetings.filter((m) => m.tie).length;

      results.push({
        team1Id: t1.id,
        team1Name: t1.name,
        team2Id: t2.id,
        team2Name: t2.name,
        played: meetings.length,
        wins,
        losses,
        ties,
      });
    }
  }
  return results;
}

/**
 * Automatic Top-3 Playoff Qualification & Fixture Generation.
 * Once all 12 league matches finish (or when `previewMode` is true),
 * generates Playoffs (Matches 13–15) & Grand Final (Match 16) dynamically.
 */
export function generatePlayoffFixtures(
  standings: StandingRow[],
  matches: Match[],
  previewMode: boolean = false
): {
  leagueComplete: boolean;
  fixtures: PlayoffMatchup[];
} {
  const leagueMatches = matches.filter((m) => m.stage === "league");
  const leagueComplete =
    leagueMatches.length > 0 &&
    leagueMatches.every((m) => m.status === "completed");

  const active = leagueComplete || previewMode;
  const seed1 = standings[0]?.team;
  const seed2 = standings[1]?.team;
  const seed3 = standings[2]?.team;

  const findWinner = (num: number) =>
    matches.find((m) => m.matchNumber === num && m.status === "completed")?.winnerId;

  const m13Winner = findWinner(13);
  const m14Winner = findWinner(14);
  const teamNameById = (id?: string) =>
    standings.find((s) => s.team.id === id)?.team.name;

  const fixtures: PlayoffMatchup[] = [
    {
      matchId: "match-13",
      matchNumber: 13,
      leg: "Playoff 1 (Qualifier)",
      stage: "playoff",
      team1Id: active ? seed1?.id : undefined,
      team2Id: active ? seed2?.id : undefined,
      team1Label: active && seed1 ? `#1 ${seed1.name}` : "TBD (Seed #1)",
      team2Label: active && seed2 ? `#2 ${seed2.name}` : "TBD (Seed #2)",
      description: "Winner advances directly to the Grand Final.",
    },
    {
      matchId: "match-14",
      matchNumber: 14,
      leg: "Playoff 2 (Eliminator)",
      stage: "playoff",
      team1Id: active ? seed2?.id : undefined,
      team2Id: active ? seed3?.id : undefined,
      team1Label: active && seed2 ? `#2 ${seed2.name}` : "TBD (Seed #2)",
      team2Label: active && seed3 ? `#3 ${seed3.name}` : "TBD (Seed #3)",
      description: "Top-3 round clash to stay alive for the Grand Final.",
    },
    {
      matchId: "match-15",
      matchNumber: 15,
      leg: "Playoff 3 (Qualifier 2)",
      stage: "playoff",
      team1Id: active ? seed1?.id : undefined,
      team2Id: active ? seed3?.id : undefined,
      team1Label: active && seed1 ? `#1 ${seed1.name}` : "TBD (Seed #1)",
      team2Label: active && seed3 ? `#3 ${seed3.name}` : "TBD (Seed #3)",
      description: "Final league-playoff decider locking the Grand Finalists.",
    },
    {
      matchId: "match-16",
      matchNumber: 16,
      leg: "Grand Final",
      stage: "final",
      team1Id: m13Winner ?? (active ? seed1?.id : undefined),
      team2Id: m14Winner ?? (active ? seed2?.id : undefined),
      team1Label:
        teamNameById(m13Winner) ??
        (active && seed1 ? `Projected: ${seed1.name}` : "Finalist 1"),
      team2Label:
        teamNameById(m14Winner) ??
        (active && seed2 ? `Projected: ${seed2.name}` : "Finalist 2"),
      description: "NPL Season 4 (2026) Championship Trophy Match.",
    },
  ];

  return { leagueComplete, fixtures };
}
