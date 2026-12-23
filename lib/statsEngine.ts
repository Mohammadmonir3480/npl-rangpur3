import { DEFAULT_MVP_WEIGHTS, type CentralPlayer, type MvpWeights } from "@/types/cricket";
import type { Team, TournamentData } from "@/types/tournament";
import { buildPlayerId, findPlayerIdInTeam, resolvePlayerName } from "./playerRegistry";
import { replayInnings } from "./liveScoringEngine";

export interface AdvancedBatterStat {
  playerId: string;
  name: string;
  team: Team;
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
}

export interface AdvancedBowlerStat {
  playerId: string;
  name: string;
  team: Team;
  matches: number;
  innings: number;
  totalBallsBowled: number;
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
}

export interface FielderStat {
  playerId: string;
  name: string;
  team: Team;
  catches: number;
  runOuts: number;
  stumpings: number;
  totalDismissals: number;
}

export interface MvpRow {
  rank: number;
  playerId: string;
  name: string;
  team: Team;
  runs: number;
  wickets: number;
  fieldingDismissals: number;
  motmAwards: number;
  battingPts: number;
  bowlingPts: number;
  fieldingPts: number;
  motmBonus: number;
  totalMvpPts: number;
}

export interface MotmLeaderRow {
  playerId: string;
  player: string;
  team: Team;
  awards: number;
  performances: string[];
}

export interface AdvancedRecordsWall {
  mostSixes: { player: string; team: Team; sixes: number } | null;
  mostFours: { player: string; team: Team; fours: number } | null;
  fastest50: {
    player: string;
    team: Team;
    runs: number;
    balls?: number;
    matchNumber: number;
    note: string;
  } | null;
  bestBowling: {
    player: string;
    team: Team;
    wickets: number;
    runs?: number;
    overs?: string;
    matchNumber: number;
  } | null;
  highestPartnership: {
    team: Team;
    runs: number;
    balls: number;
    batter1: string;
    batter2: string;
    matchNumber: number;
  } | null;
  mostConsecutiveWins: {
    team: Team;
    streak: number;
  } | null;
}

export interface AdvancedStatsBundle {
  weights: MvpWeights;
  batters: AdvancedBatterStat[];
  bowlers: AdvancedBowlerStat[];
  fielders: FielderStat[];
  allRounders: MvpRow[];
  mvpTable: MvpRow[];
  motmLeaders: MotmLeaderRow[];
  awards: {
    orangeCap: AdvancedBatterStat | null;
    purpleCap: AdvancedBowlerStat | null;
    bestAllRounder: MvpRow | null;
    bestFielder: FielderStat | null;
    playerOfTournament: MvpRow | null;
  };
  records: AdvancedRecordsWall;
}

function oversStrToBalls(overs?: string): number {
  if (!overs) return 0;
  const clean = overs.trim();
  if (!clean) return 0;
  if (!clean.includes(".")) {
    const o = Number(clean);
    return Number.isFinite(o) && o >= 0 ? o * 6 : 0;
  }
  const [oPart, bPart] = clean.split(".");
  const o = Number(oPart);
  const b = Number(bPart);
  if (!Number.isFinite(o) || !Number.isFinite(b) || o < 0 || b < 0) return 0;
  return o * 6 + Math.min(5, b);
}

function ballsToOvers(balls: number): string {
  const safe = Math.max(0, Math.round(balls));
  return `${Math.floor(safe / 6)}.${safe % 6}`;
}

function getPlayerIdSafe(
  players: CentralPlayer[],
  teamId: string,
  explicitId: string | undefined,
  fallbackName: string
): string {
  if (explicitId) return explicitId;
  return (
    findPlayerIdInTeam(players, teamId, fallbackName) ??
    buildPlayerId(fallbackName, teamId)
  );
}

export function computeAdvancedStats(
  data: TournamentData,
  includeLive: boolean = false
): AdvancedStatsBundle {
  const players = data.players ?? [];
  const teamMap = new Map<string, Team>(data.teams.map((t) => [t.id, t]));
  const weights: MvpWeights = {
    ...DEFAULT_MVP_WEIGHTS,
    ...(data.season.mvpWeights ?? {}),
  };

  const batterMatches = new Map<string, Set<string>>();
  const bowlerMatches = new Map<string, Set<string>>();

  const batMap = new Map<string, AdvancedBatterStat>();
  const bowlMap = new Map<
    string,
    AdvancedBowlerStat & { econRuns: number; econBalls: number }
  >();
  const fieldMap = new Map<string, FielderStat>();
  const motmMap = new Map<string, MotmLeaderRow>();

  let bestBowling: AdvancedRecordsWall["bestBowling"] = null;
  let fastest50: AdvancedRecordsWall["fastest50"] = null;
  let highestPartnership: AdvancedRecordsWall["highestPartnership"] = null;

  const ensureBatter = (pid: string, team: Team, fallback: string) => {
    let b = batMap.get(pid);
    if (!b) {
      b = {
        playerId: pid,
        name: resolvePlayerName(players, pid, fallback),
        team,
        matches: 0,
        innings: 0,
        notOuts: 0,
        runs: 0,
        balls: 0,
        hasBallsData: false,
        highestScore: 0,
        highestNotOut: false,
        average: null,
        strikeRate: null,
        fours: 0,
        sixes: 0,
        fifties: 0,
      };
      batMap.set(pid, b);
      batterMatches.set(pid, new Set());
    }
    return b;
  };

  const ensureBowler = (pid: string, team: Team, fallback: string) => {
    let bw = bowlMap.get(pid);
    if (!bw) {
      bw = {
        playerId: pid,
        name: resolvePlayerName(players, pid, fallback),
        team,
        matches: 0,
        innings: 0,
        totalBallsBowled: 0,
        oversBowled: "0.0",
        hasOversData: false,
        maidens: 0,
        runsConceded: 0,
        hasRunsData: false,
        wickets: 0,
        bestWickets: -1,
        bestRuns: undefined,
        economy: null,
        average: null,
        econRuns: 0,
        econBalls: 0,
      };
      bowlMap.set(pid, bw);
      bowlerMatches.set(pid, new Set());
    }
    return bw;
  };

  const ensureFielder = (pid: string, team: Team) => {
    let f = fieldMap.get(pid);
    if (!f) {
      f = {
        playerId: pid,
        name: resolvePlayerName(players, pid),
        team,
        catches: 0,
        runOuts: 0,
        stumpings: 0,
        totalDismissals: 0,
      };
      fieldMap.set(pid, f);
    }
    return f;
  };

  const processInningsData = (
    matchId: string,
    matchNumber: number,
    batTeam: Team,
    bowlTeam: Team,
    batting: Array<{
      playerId?: string;
      name: string;
      runs: number;
      balls?: number;
      notOut?: boolean;
      fours?: number;
      sixes?: number;
      reached50AtBall?: number;
      notes?: string;
    }>,
    bowling: Array<{
      playerId?: string;
      name: string;
      overs?: string;
      maidens?: number;
      wickets: number;
      runs?: number;
    }>,
    fieldingCredits?: Array<{
      playerId: string;
      catches: number;
      runOuts: number;
      stumpings: number;
    }>,
    partnerships?: Array<{
      batter1Id: string;
      batter2Id: string;
      runs: number;
      balls: number;
    }>
  ) => {
    for (const entry of batting) {
      const pid = getPlayerIdSafe(players, batTeam.id, entry.playerId, entry.name);
      const b = ensureBatter(pid, batTeam, entry.name);
      b.innings += 1;
      batterMatches.get(pid)?.add(matchId);
      b.runs += entry.runs;
      if (entry.notOut) b.notOuts += 1;
      if (entry.balls !== undefined && entry.balls > 0) {
        b.balls += entry.balls;
        b.hasBallsData = true;
      }
      if (entry.fours) {
        b.fours += entry.fours;
      } else if (entry.notes) {
        const fm = entry.notes.match(/(\d+)\s*(?:fours|x4)/i);
        if (fm) b.fours += Number(fm[1]);
      }
      if (entry.sixes) b.sixes += entry.sixes;
      if (entry.runs >= 50) {
        b.fifties += 1;
        const fiftyBalls = entry.reached50AtBall;
        const candidateNote =
          fiftyBalls !== undefined
            ? `Reached 50 in ${fiftyBalls} balls`
            : entry.notes ?? "Ball count not archived (historical match)";
        if (
          !fastest50 ||
          (fiftyBalls !== undefined &&
            (fastest50.balls === undefined || fiftyBalls < fastest50.balls)) ||
          (fiftyBalls === undefined &&
            fastest50.balls === undefined &&
            entry.runs > fastest50.runs)
        ) {
          fastest50 = {
            player: b.name,
            team: batTeam,
            runs: entry.runs,
            balls: fiftyBalls,
            matchNumber,
            note: candidateNote,
          };
        }
      }
      if (
        entry.runs > b.highestScore ||
        (entry.runs === b.highestScore && entry.notOut)
      ) {
        b.highestScore = entry.runs;
        b.highestNotOut = Boolean(entry.notOut);
      }
    }

    for (const entry of bowling) {
      const pid = getPlayerIdSafe(players, bowlTeam.id, entry.playerId, entry.name);
      const bw = ensureBowler(pid, bowlTeam, entry.name);
      bw.innings += 1;
      bowlerMatches.get(pid)?.add(matchId);
      bw.wickets += entry.wickets;
      bw.maidens += entry.maidens ?? 0;

      const balls = oversStrToBalls(entry.overs);
      if (balls > 0) {
        bw.totalBallsBowled += balls;
        bw.hasOversData = true;
        bw.oversBowled = ballsToOvers(bw.totalBallsBowled);
      }
      if (entry.runs !== undefined) {
        bw.runsConceded += entry.runs;
        bw.hasRunsData = true;
        if (balls > 0) {
          bw.econRuns += entry.runs;
          bw.econBalls += balls;
        }
      }
      if (
        entry.wickets > bw.bestWickets ||
        (entry.wickets === bw.bestWickets &&
          entry.runs !== undefined &&
          (bw.bestRuns === undefined || entry.runs < bw.bestRuns))
      ) {
        bw.bestWickets = entry.wickets;
        bw.bestRuns = entry.runs;
      }

      if (
        !bestBowling ||
        entry.wickets > bestBowling.wickets ||
        (entry.wickets === bestBowling.wickets &&
          entry.runs !== undefined &&
          (bestBowling.runs === undefined || entry.runs < bestBowling.runs))
      ) {
        bestBowling = {
          player: bw.name,
          team: bowlTeam,
          wickets: entry.wickets,
          runs: entry.runs,
          overs: entry.overs,
          matchNumber,
        };
      }
    }

    if (fieldingCredits) {
      for (const fc of fieldingCredits) {
        const total = fc.catches + fc.runOuts + fc.stumpings;
        if (total === 0) continue;
        const f = ensureFielder(fc.playerId, bowlTeam);
        f.catches += fc.catches;
        f.runOuts += fc.runOuts;
        f.stumpings += fc.stumpings;
        f.totalDismissals += total;
      }
    }

    if (partnerships) {
      for (const p of partnerships) {
        if (!highestPartnership || p.runs > highestPartnership.runs) {
          highestPartnership = {
            team: batTeam,
            runs: p.runs,
            balls: p.balls,
            batter1: resolvePlayerName(players, p.batter1Id),
            batter2: resolvePlayerName(players, p.batter2Id),
            matchNumber,
          };
        }
      }
    }
  };

  // Process all completed matches chronologically
  const completedMatches = [...data.matches]
    .filter((m) => m.status === "completed")
    .sort((a, b) => a.matchNumber - b.matchNumber);

  // Also calculate most consecutive wins per team
  const currentStreak = new Map<string, number>();
  const bestStreak = new Map<string, number>();

  for (const match of completedMatches) {
    const t1 = match.team1Id ? teamMap.get(match.team1Id) : undefined;
    const t2 = match.team2Id ? teamMap.get(match.team2Id) : undefined;

    if (t1 && t2) {
      if (match.winnerId === t1.id) {
        currentStreak.set(t1.id, (currentStreak.get(t1.id) ?? 0) + 1);
        currentStreak.set(t2.id, 0);
      } else if (match.winnerId === t2.id) {
        currentStreak.set(t2.id, (currentStreak.get(t2.id) ?? 0) + 1);
        currentStreak.set(t1.id, 0);
      }
      for (const id of [t1.id, t2.id]) {
        const s = currentStreak.get(id) ?? 0;
        if (s > (bestStreak.get(id) ?? 0)) bestStreak.set(id, s);
      }
    }

    if (match.motm) {
      const mTeam = teamMap.get(match.motm.teamId);
      if (mTeam) {
        const pid = getPlayerIdSafe(
          players,
          mTeam.id,
          match.motm.playerId,
          match.motm.player
        );
        const existing = motmMap.get(pid) ?? {
          playerId: pid,
          player: resolvePlayerName(players, pid, match.motm.player),
          team: mTeam,
          awards: 0,
          performances: [],
        };
        existing.awards += 1;
        existing.performances.push(
          `M${String(match.matchNumber).padStart(2, "0")}: ${match.motm.performance}`
        );
        motmMap.set(pid, existing);
      }
    }

    if (!match.innings || !t1 || !t2) continue;
    for (const inn of match.innings) {
      const batTeam = teamMap.get(inn.teamId);
      const bowlTeam = inn.teamId === t1.id ? t2 : t1;
      if (!batTeam) continue;
      processInningsData(
        match.id,
        match.matchNumber,
        batTeam,
        bowlTeam,
        inn.batting,
        inn.bowlingByOpponent,
        inn.fieldingCredits,
        inn.partnerships
      );
    }
  }

  // Optionally include currently LIVE scored matches
  if (includeLive && data.liveMatches) {
    for (const live of Object.values(data.liveMatches)) {
      if (live.status !== "live") continue;
      const alreadyDone = completedMatches.some((m) => m.id === live.matchId);
      if (alreadyDone) continue;

      const inn1State = replayInnings(
        live.inn1,
        players,
        data.season.oversPerInnings
      );
      const b1 = teamMap.get(inn1State.teamId);
      const bw1 = teamMap.get(inn1State.bowlingTeamId);
      if (b1 && bw1) {
        processInningsData(
          live.matchId,
          live.matchNumber,
          b1,
          bw1,
          inn1State.batters.map((b) => ({
            playerId: b.playerId,
            name: b.name,
            runs: b.runs,
            balls: b.balls,
            notOut: !b.isOut,
            fours: b.fours,
            sixes: b.sixes,
            reached50AtBall: b.reached50AtBall,
          })),
          inn1State.bowlers,
          inn1State.fieldingCredits,
          inn1State.partnerships
        );
      }

      if (live.inn2) {
        const inn2State = replayInnings(
          live.inn2,
          players,
          data.season.oversPerInnings,
          inn1State.runs + 1
        );
        const b2 = teamMap.get(inn2State.teamId);
        const bw2 = teamMap.get(inn2State.bowlingTeamId);
        if (b2 && bw2) {
          processInningsData(
            live.matchId,
            live.matchNumber,
            b2,
            bw2,
            inn2State.batters.map((b) => ({
              playerId: b.playerId,
              name: b.name,
              runs: b.runs,
              balls: b.balls,
              notOut: !b.isOut,
              fours: b.fours,
              sixes: b.sixes,
              reached50AtBall: b.reached50AtBall,
            })),
            inn2State.bowlers,
            inn2State.fieldingCredits,
            inn2State.partnerships
          );
        }
      }
    }
  }

  // Finalize derived batting averages & strike rates
  const batters = Array.from(batMap.values())
    .map((b) => {
      const dismissals = Math.max(0, b.innings - b.notOuts);
      return {
        ...b,
        matches: batterMatches.get(b.playerId)?.size ?? b.innings,
        average: dismissals > 0 ? Number((b.runs / dismissals).toFixed(2)) : null,
        strikeRate:
          b.hasBallsData && b.balls > 0
            ? Number(((b.runs / b.balls) * 100).toFixed(1))
            : null,
      };
    })
    .sort((a, b) => {
      if (b.runs !== a.runs) return b.runs - a.runs;
      if (b.highestScore !== a.highestScore) return b.highestScore - a.highestScore;
      return a.name.localeCompare(b.name);
    });

  // Finalize derived bowling economies & averages
  const bowlers: AdvancedBowlerStat[] = Array.from(bowlMap.values())
    .map(({ econRuns, econBalls, ...rest }) => ({
      ...rest,
      matches: bowlerMatches.get(rest.playerId)?.size ?? rest.innings,
      economy: econBalls > 0 ? Number((econRuns / (econBalls / 6)).toFixed(2)) : null,
      average:
        rest.hasRunsData && rest.wickets > 0
          ? Number((rest.runsConceded / rest.wickets).toFixed(2))
          : null,
    }))
    .sort((a, b) => {
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;
      if (a.hasRunsData && b.hasRunsData) return a.runsConceded - b.runsConceded;
      return b.maidens - a.maidens;
    });

  const fielders = Array.from(fieldMap.values()).sort(
    (a, b) =>
      b.totalDismissals - a.totalDismissals ||
      b.catches - a.catches ||
      a.name.localeCompare(b.name)
  );

  const motmLeaders = Array.from(motmMap.values()).sort(
    (a, b) => b.awards - a.awards || a.player.localeCompare(b.player)
  );

  // Build unified MVP Ranking Table across every player with any recorded stat
  const allPids = new Set<string>([
    ...batMap.keys(),
    ...bowlMap.keys(),
    ...fieldMap.keys(),
    ...motmMap.keys(),
  ]);

  const rawMvp: Omit<MvpRow, "rank">[] = [];
  for (const pid of allPids) {
    const b = batMap.get(pid);
    const bw = bowlMap.get(pid);
    const f = fieldMap.get(pid);
    const m = motmMap.get(pid);
    const team = b?.team ?? bw?.team ?? f?.team ?? m?.team;
    if (!team) continue;

    const runs = b?.runs ?? 0;
    const wickets = bw?.wickets ?? 0;
    const fieldingDismissals = f?.totalDismissals ?? 0;
    const motmAwards = m?.awards ?? 0;

    const battingPts = runs * weights.runPts;
    const bowlingPts = wickets * weights.wicketPts;
    const fieldingPts = fieldingDismissals * weights.fieldingPts;
    const motmBonus = motmAwards * weights.motmBonus;
    const totalMvpPts = battingPts + bowlingPts + fieldingPts + motmBonus;

    rawMvp.push({
      playerId: pid,
      name: b?.name ?? bw?.name ?? f?.name ?? m?.player ?? resolvePlayerName(players, pid),
      team,
      runs,
      wickets,
      fieldingDismissals,
      motmAwards,
      battingPts,
      bowlingPts,
      fieldingPts,
      motmBonus,
      totalMvpPts,
    });
  }

  rawMvp.sort(
    (a, b) =>
      b.totalMvpPts - a.totalMvpPts ||
      b.wickets - a.wickets ||
      b.runs - a.runs ||
      a.name.localeCompare(b.name)
  );

  const mvpTable: MvpRow[] = rawMvp.map((row, idx) => ({ ...row, rank: idx + 1 }));

  const allRounders = mvpTable.filter((r) => r.runs > 0 && r.wickets > 0);

  // Records wall
  const topSixes = [...batters].sort((a, b) => b.sixes - a.sixes)[0];
  const topFours = [...batters].sort((a, b) => b.fours - a.fours)[0];

  let mostConsecutiveWins: AdvancedRecordsWall["mostConsecutiveWins"] = null;
  for (const [tid, st] of bestStreak.entries()) {
    const team = teamMap.get(tid);
    if (team && st > 0 && (!mostConsecutiveWins || st > mostConsecutiveWins.streak)) {
      mostConsecutiveWins = { team, streak: st };
    }
  }

  return {
    weights,
    batters,
    bowlers,
    fielders,
    allRounders,
    mvpTable,
    motmLeaders,
    awards: {
      orangeCap: batters[0] ?? null,
      purpleCap: bowlers[0] ?? null,
      bestAllRounder: allRounders[0] ?? mvpTable[0] ?? null,
      bestFielder: fielders[0] ?? null,
      playerOfTournament: mvpTable[0] ?? null,
    },
    records: {
      mostSixes:
        topSixes && topSixes.sixes > 0
          ? { player: topSixes.name, team: topSixes.team, sixes: topSixes.sixes }
          : null,
      mostFours:
        topFours && topFours.fours > 0
          ? { player: topFours.name, team: topFours.team, fours: topFours.fours }
          : null,
      fastest50,
      bestBowling,
      highestPartnership,
      mostConsecutiveWins,
    },
  };
}
