import { DEFAULT_MVP_WEIGHTS, type CentralPlayer, type MvpWeights } from "@/types/cricket";
import type { Match, Team, TournamentData } from "@/types/tournament";
import { buildPlayerId, findPlayerIdInTeam, getPlayerById } from "./playerRegistry";
import { computeAdvancedStats, type MvpRow } from "./statsEngine";

export interface PlayerMatchLogEntry {
  matchId: string;
  matchNumber: number;
  date: string;
  leg: string;
  opponent: Team;
  resultSummary: string;
  didWin: boolean;
  batting?: {
    runs: number;
    balls?: number;
    notOut: boolean;
    fours: number;
    sixes: number;
    dismissal?: string;
  };
  bowling?: {
    overs?: string;
    maidens: number;
    runs?: number;
    wickets: number;
    economy?: number;
  };
  fielding: {
    catches: number;
    runOuts: number;
    stumpings: number;
  };
  isMotm: boolean;
  motmPerformance?: string;
  mvpPointsEarned: number;
}

export interface PlayerProfileData {
  player: CentralPlayer;
  team: Team;
  mvpRank: number | null;
  mvpRow: MvpRow | null;
  weights: MvpWeights;
  batting: {
    matches: number;
    innings: number;
    notOuts: number;
    runs: number;
    balls: number;
    hasBallsData: boolean;
    highestScore: number;
    highestNotOut: boolean;
    average: number | null;
    strikeRate: number | null;
    fours: number;
    sixes: number;
    fifties: number;
  };
  bowling: {
    matches: number;
    innings: number;
    oversBowled: string;
    hasOversData: boolean;
    maidens: number;
    runsConceded: number;
    hasRunsData: boolean;
    wickets: number;
    bestWickets: number;
    bestRuns?: number;
    economy: number | null;
    average: number | null;
  };
  fielding: {
    catches: number;
    runOuts: number;
    stumpings: number;
    totalDismissals: number;
  };
  motmAwards: number;
  matchLog: PlayerMatchLogEntry[];
}

function matchesPlayer(
  players: CentralPlayer[],
  teamId: string,
  targetPlayerId: string,
  entryPlayerId: string | undefined,
  entryName: string
): boolean {
  if (entryPlayerId) return entryPlayerId === targetPlayerId;
  const resolved =
    findPlayerIdInTeam(players, teamId, entryName) ??
    buildPlayerId(entryName, teamId);
  return resolved === targetPlayerId;
}

export function buildPlayerProfile(
  data: TournamentData,
  playerId: string
): PlayerProfileData | null {
  const players = data.players ?? [];
  const player = getPlayerById(players, playerId);
  if (!player) return null;

  const team = data.teams.find((t) => t.id === player.teamId);
  if (!team) return null;

  const bundle = computeAdvancedStats(data, true);
  const weights: MvpWeights = {
    ...DEFAULT_MVP_WEIGHTS,
    ...(data.season.mvpWeights ?? {}),
  };

  const batStat = bundle.batters.find((b) => b.playerId === playerId);
  const bowlStat = bundle.bowlers.find((bw) => bw.playerId === playerId);
  const fieldStat = bundle.fielders.find((f) => f.playerId === playerId);
  const mvpRow = bundle.mvpTable.find((r) => r.playerId === playerId) ?? null;

  const completedMatches: Match[] = [...data.matches]
    .filter((m) => m.status === "completed")
    .sort((a, b) => a.matchNumber - b.matchNumber);

  const matchLog: PlayerMatchLogEntry[] = [];
  let motmAwards = 0;

  for (const match of completedMatches) {
    if (!match.team1Id || !match.team2Id) continue;
    const isTeamInMatch =
      match.team1Id === team.id || match.team2Id === team.id;
    if (!isTeamInMatch) continue;

    const oppId = match.team1Id === team.id ? match.team2Id : match.team1Id;
    const opponent = data.teams.find((t) => t.id === oppId);
    if (!opponent) continue;

    let batEntry: PlayerMatchLogEntry["batting"] = undefined;
    let bowlEntry: PlayerMatchLogEntry["bowling"] = undefined;
    const fielding = { catches: 0, runOuts: 0, stumpings: 0 };

    for (const inn of match.innings ?? []) {
      if (inn.teamId === team.id) {
        const b = inn.batting.find((x) =>
          matchesPlayer(players, team.id, playerId, x.playerId, x.name)
        );
        if (b) {
          let fours = b.fours ?? 0;
          if (!b.fours && b.notes) {
            const fm = b.notes.match(/(\d+)\s*(?:fours|x4)/i);
            if (fm) fours = Number(fm[1]);
          }
          batEntry = {
            runs: b.runs,
            balls: b.balls,
            notOut: Boolean(b.notOut),
            fours,
            sixes: b.sixes ?? 0,
            dismissal: b.dismissal,
          };
        }
      } else {
        const bw = inn.bowlingByOpponent.find((x) =>
          matchesPlayer(players, team.id, playerId, x.playerId, x.name)
        );
        if (bw) {
          bowlEntry = {
            overs: bw.overs,
            maidens: bw.maidens ?? 0,
            runs: bw.runs,
            wickets: bw.wickets,
            economy: bw.economy,
          };
        }
        const fc = inn.fieldingCredits?.find((x) => x.playerId === playerId);
        if (fc) {
          fielding.catches += fc.catches;
          fielding.runOuts += fc.runOuts;
          fielding.stumpings += fc.stumpings;
        }
      }
    }

    const isMotm = Boolean(
      match.motm &&
        match.motm.teamId === team.id &&
        matchesPlayer(
          players,
          team.id,
          playerId,
          match.motm.playerId,
          match.motm.player
        )
    );
    if (isMotm) motmAwards += 1;

    if (!batEntry && !bowlEntry && fielding.catches + fielding.runOuts + fielding.stumpings === 0 && !isMotm) {
      continue;
    }

    const mvpPointsEarned =
      (batEntry?.runs ?? 0) * weights.runPts +
      (bowlEntry?.wickets ?? 0) * weights.wicketPts +
      (fielding.catches + fielding.runOuts + fielding.stumpings) *
        weights.fieldingPts +
      (isMotm ? weights.motmBonus : 0);

    matchLog.push({
      matchId: match.id,
      matchNumber: match.matchNumber,
      date: match.date,
      leg: match.leg,
      opponent,
      resultSummary: match.resultSummary ?? "Completed",
      didWin: match.winnerId === team.id,
      batting: batEntry,
      bowling: bowlEntry,
      fielding,
      isMotm,
      motmPerformance: isMotm ? match.motm?.performance : undefined,
      mvpPointsEarned,
    });
  }

  return {
    player,
    team,
    mvpRank: mvpRow?.rank ?? null,
    mvpRow,
    weights,
    batting: {
      matches: batStat?.matches ?? matchLog.length,
      innings: batStat?.innings ?? 0,
      notOuts: batStat?.notOuts ?? 0,
      runs: batStat?.runs ?? 0,
      balls: batStat?.balls ?? 0,
      hasBallsData: batStat?.hasBallsData ?? false,
      highestScore: batStat?.highestScore ?? 0,
      highestNotOut: batStat?.highestNotOut ?? false,
      average: batStat?.average ?? null,
      strikeRate: batStat?.strikeRate ?? null,
      fours: batStat?.fours ?? 0,
      sixes: batStat?.sixes ?? 0,
      fifties: batStat?.fifties ?? 0,
    },
    bowling: {
      matches: bowlStat?.matches ?? 0,
      innings: bowlStat?.innings ?? 0,
      oversBowled: bowlStat?.oversBowled ?? "0.0",
      hasOversData: bowlStat?.hasOversData ?? false,
      maidens: bowlStat?.maidens ?? 0,
      runsConceded: bowlStat?.runsConceded ?? 0,
      hasRunsData: bowlStat?.hasRunsData ?? false,
      wickets: bowlStat?.wickets ?? 0,
      bestWickets: bowlStat?.bestWickets ?? -1,
      bestRuns: bowlStat?.bestRuns,
      economy: bowlStat?.economy ?? null,
      average: bowlStat?.average ?? null,
    },
    fielding: {
      catches: fieldStat?.catches ?? 0,
      runOuts: fieldStat?.runOuts ?? 0,
      stumpings: fieldStat?.stumpings ?? 0,
      totalDismissals: fieldStat?.totalDismissals ?? 0,
    },
    motmAwards,
    matchLog,
  };
}
