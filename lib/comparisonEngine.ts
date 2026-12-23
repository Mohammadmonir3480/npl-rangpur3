import type { StandingRow, Team, TournamentData } from "@/types/tournament";

export interface TeamComparisonMetrics {
  team: Team;
  standing?: StandingRow;
  played: number;
  won: number;
  lost: number;
  tied: number;
  winPct: number;
  nrr: number;
  nrrFormatted: string;
  highestTotal: number | null;
  lowestTotal: number | null;
  battingRunRate: number;
  bowlingEconomy: number;
  totalRunsFor: number;
  totalRunsAgainst: number;
}

export function computeTeamComparisonMetrics(
  data: TournamentData,
  standings: StandingRow[],
  teamId: string
): TeamComparisonMetrics | null {
  const team = data.teams.find((t) => t.id === teamId);
  if (!team) return null;

  const standing = standings.find((s) => s.team.id === teamId);
  const completed = data.matches.filter(
    (m) =>
      m.status === "completed" &&
      (m.team1Id === teamId || m.team2Id === teamId)
  );

  const totals: number[] = [];
  for (const m of completed) {
    const inn = m.innings?.find((i) => i.teamId === teamId);
    if (inn) totals.push(inn.runs);
  }

  const played = standing?.played ?? completed.length;
  const won = standing?.won ?? completed.filter((m) => m.winnerId === teamId).length;
  const lost = standing?.lost ?? completed.filter((m) => m.winnerId && m.winnerId !== teamId).length;
  const tied = standing?.tied ?? completed.filter((m) => m.tie).length;

  return {
    team,
    standing,
    played,
    won,
    lost,
    tied,
    winPct: played > 0 ? (won / played) * 100 : 0,
    nrr: standing?.nrr ?? 0,
    nrrFormatted: standing?.nrrFormatted ?? "0.000",
    highestTotal: totals.length > 0 ? Math.max(...totals) : null,
    lowestTotal: totals.length > 0 ? Math.min(...totals) : null,
    battingRunRate: standing?.runRateFor ?? 0,
    bowlingEconomy: standing?.runRateAgainst ?? 0,
    totalRunsFor: standing?.runsFor ?? 0,
    totalRunsAgainst: standing?.runsAgainst ?? 0,
  };
}

export function computePairHeadToHead(
  data: TournamentData,
  teamAId: string,
  teamBId: string
) {
  const meetings = data.matches.filter(
    (m) =>
      m.status === "completed" &&
      ((m.team1Id === teamAId && m.team2Id === teamBId) ||
        (m.team1Id === teamBId && m.team2Id === teamAId))
  );
  return {
    played: meetings.length,
    winsA: meetings.filter((m) => m.winnerId === teamAId).length,
    winsB: meetings.filter((m) => m.winnerId === teamBId).length,
    ties: meetings.filter((m) => m.tie).length,
    meetings,
  };
}
