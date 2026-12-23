import type { Team, TournamentData } from "@/types/tournament";

export interface BatterStat {
  key: string;
  name: string;
  team: Team;
  runs: number;
  innings: number;
  notOuts: number;
  highestScore: number;
  highestNotOut: boolean;
  fifties: number;
}

export interface BowlerStat {
  key: string;
  name: string;
  team: Team;
  wickets: number;
  runsConceded: number;
  hasRunsData: boolean;
  maidens: number;
  innings: number;
  bestWickets: number;
  bestRuns?: number;
}

export interface MotmStat {
  key: string;
  player: string;
  team: Team;
  awards: number;
  performances: string[];
}

export interface TournamentRecords {
  highestTotal: {
    team: Team;
    score: string;
    overs: string;
    matchNumber: number;
    opponent: Team;
  } | null;
  lowestTotal: {
    team: Team;
    score: string;
    overs: string;
    matchNumber: number;
    opponent: Team;
  } | null;
  highestIndividual: {
    player: string;
    team: Team;
    runs: number;
    notOut: boolean;
    matchNumber: number;
  } | null;
  bestBowling: {
    player: string;
    team: Team;
    wickets: number;
    runs?: number;
    overs?: string;
    matchNumber: number;
  } | null;
  biggestRunWin: {
    team: Team;
    margin: number;
    matchNumber: number;
    summary: string;
  } | null;
}

export interface ComputedStats {
  topBatters: BatterStat[];
  topBowlers: BowlerStat[];
  motmLeaders: MotmStat[];
  records: TournamentRecords;
}

/**
 * Normalize player names across slight scorecard spelling variations
 * e.g. "Masud (Egg)" / "Masud" inside the same team stay scoped by teamId.
 */
function canonicalName(name: string, teamId: string): string {
  const cleaned = name.trim().toLowerCase();
  if (cleaned === "masud" && teamId === "super-kings") return "masud (egg)";
  if (cleaned === "masud" && teamId === "royals") return "masud (sec.)";
  if (cleaned === "roton" && teamId === "royals") return "raton";
  return cleaned;
}

function displayPlayerName(name: string, teamId: string): string {
  const key = canonicalName(name, teamId);
  if (key === "masud (egg)") return "Masud (Egg)";
  if (key === "masud (sec.)") return "Masud (Sec.)";
  if (key === "raton") return "Raton";
  return name.trim();
}

export function computeTournamentStats(data: TournamentData): ComputedStats {
  const teamMap = new Map<string, Team>(data.teams.map((t) => [t.id, t]));
  const battersMap = new Map<string, BatterStat>();
  const bowlersMap = new Map<string, BowlerStat>();
  const motmMap = new Map<string, MotmStat>();

  let highestTotalRuns = -1;
  let lowestTotalRuns = Number.POSITIVE_INFINITY;
  let highestTotal: TournamentRecords["highestTotal"] = null;
  let lowestTotal: TournamentRecords["lowestTotal"] = null;
  let highestIndividual: TournamentRecords["highestIndividual"] = null;
  let bestBowling: TournamentRecords["bestBowling"] = null;
  let biggestRunWin: TournamentRecords["biggestRunWin"] = null;

  const completedMatches = data.matches
    .filter((m) => m.status === "completed")
    .sort((a, b) => a.matchNumber - b.matchNumber);

  for (const match of completedMatches) {
    const t1 = match.team1Id ? teamMap.get(match.team1Id) : undefined;
    const t2 = match.team2Id ? teamMap.get(match.team2Id) : undefined;

    // MOTM
    if (match.motm) {
      const mTeam = teamMap.get(match.motm.teamId);
      if (mTeam) {
        const cName = canonicalName(match.motm.player, mTeam.id);
        const key = `${mTeam.id}::${cName}`;
        const existing = motmMap.get(key) ?? {
          key,
          player: displayPlayerName(match.motm.player, mTeam.id),
          team: mTeam,
          awards: 0,
          performances: [],
        };
        existing.awards += 1;
        existing.performances.push(
          `M${String(match.matchNumber).padStart(2, "0")}: ${match.motm.performance}`
        );
        motmMap.set(key, existing);
      }
    }

    // Biggest win margin by runs
    if (match.resultSummary && match.winnerId) {
      const wTeam = teamMap.get(match.winnerId);
      const runMatch = match.resultSummary.match(/by\s+(\d+)\s+run/i);
      if (wTeam && runMatch) {
        const margin = Number(runMatch[1]);
        if (!biggestRunWin || margin > biggestRunWin.margin) {
          biggestRunWin = {
            team: wTeam,
            margin,
            matchNumber: match.matchNumber,
            summary: match.resultSummary,
          };
        }
      }
    }

    if (!match.innings || !t1 || !t2) continue;

    for (const inn of match.innings) {
      const batTeam = teamMap.get(inn.teamId);
      const bowlTeam = inn.teamId === t1.id ? t2 : t1;
      if (!batTeam) continue;

      if (inn.runs > highestTotalRuns) {
        highestTotalRuns = inn.runs;
        highestTotal = {
          team: batTeam,
          score: `${inn.runs}/${inn.wickets}`,
          overs: inn.overs,
          matchNumber: match.matchNumber,
          opponent: bowlTeam,
        };
      }

      if (inn.runs < lowestTotalRuns) {
        lowestTotalRuns = inn.runs;
        lowestTotal = {
          team: batTeam,
          score: `${inn.runs}/${inn.wickets}`,
          overs: inn.overs,
          matchNumber: match.matchNumber,
          opponent: bowlTeam,
        };
      }

      // Batting entries
      for (const b of inn.batting) {
        const cName = canonicalName(b.name, batTeam.id);
        const key = `${batTeam.id}::${cName}`;
        const existing = battersMap.get(key) ?? {
          key,
          name: displayPlayerName(b.name, batTeam.id),
          team: batTeam,
          runs: 0,
          innings: 0,
          notOuts: 0,
          highestScore: 0,
          highestNotOut: false,
          fifties: 0,
        };
        existing.runs += b.runs;
        existing.innings += 1;
        if (b.notOut) existing.notOuts += 1;
        if (b.runs >= 50) existing.fifties += 1;
        if (
          b.runs > existing.highestScore ||
          (b.runs === existing.highestScore && b.notOut)
        ) {
          existing.highestScore = b.runs;
          existing.highestNotOut = Boolean(b.notOut);
        }
        battersMap.set(key, existing);

        if (
          !highestIndividual ||
          b.runs > highestIndividual.runs ||
          (b.runs === highestIndividual.runs && b.notOut && !highestIndividual.notOut)
        ) {
          highestIndividual = {
            player: displayPlayerName(b.name, batTeam.id),
            team: batTeam,
            runs: b.runs,
            notOut: Boolean(b.notOut),
            matchNumber: match.matchNumber,
          };
        }
      }

      // Bowling entries (by opposing team)
      for (const bw of inn.bowlingByOpponent) {
        const cName = canonicalName(bw.name, bowlTeam.id);
        const key = `${bowlTeam.id}::${cName}`;
        const existing = bowlersMap.get(key) ?? {
          key,
          name: displayPlayerName(bw.name, bowlTeam.id),
          team: bowlTeam,
          wickets: 0,
          runsConceded: 0,
          hasRunsData: false,
          maidens: 0,
          innings: 0,
          bestWickets: -1,
          bestRuns: undefined,
        };
        existing.wickets += bw.wickets;
        existing.innings += 1;
        existing.maidens += bw.maidens ?? 0;
        if (bw.runs !== undefined) {
          existing.runsConceded += bw.runs;
          existing.hasRunsData = true;
        }
        if (
          bw.wickets > existing.bestWickets ||
          (bw.wickets === existing.bestWickets &&
            bw.runs !== undefined &&
            (existing.bestRuns === undefined || bw.runs < existing.bestRuns))
        ) {
          existing.bestWickets = bw.wickets;
          existing.bestRuns = bw.runs;
        }
        bowlersMap.set(key, existing);

        if (
          !bestBowling ||
          bw.wickets > bestBowling.wickets ||
          (bw.wickets === bestBowling.wickets &&
            bw.runs !== undefined &&
            (bestBowling.runs === undefined || bw.runs < bestBowling.runs))
        ) {
          bestBowling = {
            player: displayPlayerName(bw.name, bowlTeam.id),
            team: bowlTeam,
            wickets: bw.wickets,
            runs: bw.runs,
            overs: bw.overs,
            matchNumber: match.matchNumber,
          };
        }
      }
    }
  }

  const topBatters = Array.from(battersMap.values()).sort((a, b) => {
    if (b.runs !== a.runs) return b.runs - a.runs;
    return b.highestScore - a.highestScore;
  });

  const topBowlers = Array.from(bowlersMap.values()).sort((a, b) => {
    if (b.wickets !== a.wickets) return b.wickets - a.wickets;
    if (a.hasRunsData && b.hasRunsData) return a.runsConceded - b.runsConceded;
    return b.maidens - a.maidens;
  });

  const motmLeaders = Array.from(motmMap.values()).sort((a, b) => {
    if (b.awards !== a.awards) return b.awards - a.awards;
    return a.player.localeCompare(b.player);
  });

  return {
    topBatters,
    topBowlers,
    motmLeaders,
    records: {
      highestTotal,
      lowestTotal,
      highestIndividual,
      bestBowling,
      biggestRunWin,
    },
  };
}
