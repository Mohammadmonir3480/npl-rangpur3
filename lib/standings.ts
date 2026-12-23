import type { Innings, Match, StandingRow, Team, TournamentData } from "@/types/tournament";

export function ballsToOvers(balls: number): string {
  const safeBalls = Math.max(0, Math.round(balls));
  const completedOvers = Math.floor(safeBalls / 6);
  const remBalls = safeBalls % 6;
  return `${completedOvers}.${remBalls}`;
}

export function formatNRR(nrr: number): string {
  if (!Number.isFinite(nrr)) return "0.000";
  const sign = nrr > 0 ? "+" : nrr < 0 ? "-" : "";
  return `${sign}${Math.abs(nrr).toFixed(3)}`;
}

/**
 * Strict cricket Net Run Rate rule:
 * If a team is all out, full quota of overs (ballsPerInnings, e.g. 72 balls = 12.0 ov)
 * is counted instead of actual balls faced.
 */
export function getEffectiveBallsForNRR(innings: Innings, maxBallsPerInnings: number): number {
  if (innings.allOut) {
    return maxBallsPerInnings;
  }
  return innings.balls;
}

interface TeamAccumulator {
  team: Team;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  runsFor: number;
  ballsFor: number;
  runsAgainst: number;
  ballsAgainst: number;
  remainingLeagueMatches: number;
  form: ("W" | "L" | "T" | "NR")[];
}

export function computeStandings(data: TournamentData): StandingRow[] {
  const { season, teams, matches } = data;
  const maxBalls = season.ballsPerInnings;
  const { win: winPts, tie: tiePts, noResult: nrPts, loss: lossPts } = season.pointsSystem;

  const accumulators = new Map<string, TeamAccumulator>();
  for (const team of teams) {
    accumulators.set(team.id, {
      team,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      noResult: 0,
      points: 0,
      runsFor: 0,
      ballsFor: 0,
      runsAgainst: 0,
      ballsAgainst: 0,
      remainingLeagueMatches: 0,
      form: [],
    });
  }

  // Strictly compute league-stage matches in chronological match order
  const leagueMatches: Match[] = [...matches]
    .filter((m) => m.stage === "league")
    .sort((a, b) => a.matchNumber - b.matchNumber);

  for (const match of leagueMatches) {
    if (match.status === "upcoming" || match.status === "live") {
      if (match.team1Id && accumulators.has(match.team1Id)) {
        accumulators.get(match.team1Id)!.remainingLeagueMatches += 1;
      }
      if (match.team2Id && accumulators.has(match.team2Id)) {
        accumulators.get(match.team2Id)!.remainingLeagueMatches += 1;
      }
      continue;
    }

    if (match.status !== "completed" || !match.team1Id || !match.team2Id) {
      continue;
    }

    const t1 = accumulators.get(match.team1Id);
    const t2 = accumulators.get(match.team2Id);
    if (!t1 || !t2) continue;

    t1.played += 1;
    t2.played += 1;

    if (match.noResult) {
      t1.noResult += 1;
      t2.noResult += 1;
      t1.points += nrPts;
      t2.points += nrPts;
      t1.form.push("NR");
      t2.form.push("NR");
      continue;
    }

    if (match.tie) {
      t1.tied += 1;
      t2.tied += 1;
      t1.points += tiePts;
      t2.points += tiePts;
      t1.form.push("T");
      t2.form.push("T");
    } else if (match.winnerId === t1.team.id) {
      t1.won += 1;
      t2.lost += 1;
      t1.points += winPts;
      t2.points += lossPts;
      t1.form.push("W");
      t2.form.push("L");
    } else if (match.winnerId === t2.team.id) {
      t2.won += 1;
      t1.lost += 1;
      t2.points += winPts;
      t1.points += lossPts;
      t2.form.push("W");
      t1.form.push("L");
    }

    if (match.innings && match.innings.length === 2) {
      const inn1 = match.innings[0];
      const inn2 = match.innings[1];
      const a = accumulators.get(inn1.teamId);
      const b = accumulators.get(inn2.teamId);
      if (a && b) {
        const effBalls1 = getEffectiveBallsForNRR(inn1, maxBalls);
        const effBalls2 = getEffectiveBallsForNRR(inn2, maxBalls);

        a.runsFor += inn1.runs;
        a.ballsFor += effBalls1;
        a.runsAgainst += inn2.runs;
        a.ballsAgainst += effBalls2;

        b.runsFor += inn2.runs;
        b.ballsFor += effBalls2;
        b.runsAgainst += inn1.runs;
        b.ballsAgainst += effBalls1;
      }
    }
  }

  const allAccs = Array.from(accumulators.values());

  const rows: Omit<StandingRow, "rank" | "inPlayoffZone">[] = allAccs.map((acc) => {
    const runRateFor = acc.ballsFor > 0 ? acc.runsFor / (acc.ballsFor / 6) : 0;
    const runRateAgainst = acc.ballsAgainst > 0 ? acc.runsAgainst / (acc.ballsAgainst / 6) : 0;
    const nrr = runRateFor - runRateAgainst;

    // Mathematical Top-N qualification check:
    // A team has clinched qualification if fewer than `topQualifiers` other teams
    // can possibly finish with equal or more points.
    const teamsThatCanReachOrPass = allAccs.filter(
      (other) =>
        other.team.id !== acc.team.id &&
        other.points + other.remainingLeagueMatches * winPts >= acc.points
    ).length;

    const qualified = acc.played > 0 && teamsThatCanReachOrPass < season.topQualifiers;

    return {
      team: acc.team,
      played: acc.played,
      won: acc.won,
      lost: acc.lost,
      tied: acc.tied,
      noResult: acc.noResult,
      points: acc.points,
      runsFor: acc.runsFor,
      ballsFor: acc.ballsFor,
      oversFor: ballsToOvers(acc.ballsFor),
      runsAgainst: acc.runsAgainst,
      ballsAgainst: acc.ballsAgainst,
      oversAgainst: ballsToOvers(acc.ballsAgainst),
      runRateFor,
      runRateAgainst,
      nrr,
      nrrFormatted: formatNRR(nrr),
      qualified,
      form: acc.form,
    };
  });

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (Math.abs(b.nrr - a.nrr) > 1e-9) return b.nrr - a.nrr;
    if (b.won !== a.won) return b.won - a.won;
    return a.team.name.localeCompare(b.team.name);
  });

  return rows.map((row, index) => ({
    ...row,
    rank: index + 1,
    inPlayoffZone: index < season.topQualifiers,
  }));
}
