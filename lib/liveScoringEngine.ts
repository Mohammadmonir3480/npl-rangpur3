import type {
  BallEventRecord,
  CentralPlayer,
  ComputedInningsState,
  DismissalType,
  FallOfWicket,
  FieldingCredit,
  LiveBatterLine,
  LiveBowlerLine,
  LiveInningsConfig,
  LiveMatchState,
  PartnershipRecord,
  ShotZone,
} from "@/types/cricket";
import type { BattingEntry, BowlingEntry, Innings, Match, Team } from "@/types/tournament";

export const SHOT_ZONES: ShotZone[] = [
  "Straight",
  "Mid-Off",
  "Cover",
  "Point",
  "Third Man",
  "Fine Leg",
  "Mid-Wicket",
  "Mid-On",
];

export const DISMISSAL_TYPES: DismissalType[] = [
  "Bowled",
  "Caught",
  "LBW",
  "Run Out",
  "Stumped",
  "Hit Wicket",
];

export function ballsToOversFormat(balls: number): string {
  const safe = Math.max(0, Math.round(balls));
  return `${Math.floor(safe / 6)}.${safe % 6}`;
}

function getName(players: CentralPlayer[], playerId?: string): string {
  if (!playerId) return "Unknown";
  return players.find((p) => p.playerId === playerId)?.fullName ?? playerId;
}

export function buildBallChip(ev: BallEventRecord): string {
  if (ev.type === "wicket") {
    return ev.totalRuns > 0 ? `W+${ev.totalRuns}` : "W";
  }
  if (ev.type === "wide") return ev.totalRuns > 1 ? `WD+${ev.totalRuns - 1}` : "WD";
  if (ev.type === "noball") return ev.totalRuns > 1 ? `NB+${ev.totalRuns - 1}` : "NB";
  if (ev.type === "bye") return `B${ev.extraRuns}`;
  if (ev.type === "legbye") return `LB${ev.extraRuns}`;
  return String(ev.batRuns);
}

const ZONE_PHRASE: Record<ShotZone, string> = {
  Straight: "down the ground",
  "Mid-Off": "past mid-off",
  Cover: "through the covers",
  Point: "past backward point",
  "Third Man": "down to third man",
  "Fine Leg": "down to fine leg",
  "Mid-Wicket": "through mid-wicket",
  "Mid-On": "past mid-on",
};

export function generateCommentary(
  overLabel: string,
  ev: BallEventRecord,
  players: CentralPlayer[]
): string {
  const bowler = getName(players, ev.bowlerId);
  const striker = getName(players, ev.strikerId);
  const zoneText = ev.shotZone ? ` ${ZONE_PHRASE[ev.shotZone]}` : "";

  if (ev.type === "wicket") {
    const outName = getName(players, ev.outBatterId ?? ev.strikerId);
    const fielderName = ev.fielderId ? getName(players, ev.fielderId) : undefined;
    const dType = ev.dismissalType ?? "Bowled";
    if (dType === "Caught" && fielderName) {
      return `${overLabel}: ${bowler} to ${striker} — OUT! ${outName} caught by ${fielderName}${zoneText}!`;
    }
    if (dType === "Run Out" && fielderName) {
      return `${overLabel}: ${bowler} to ${striker} — WICKET! ${outName} run out (${fielderName})!`;
    }
    if (dType === "Stumped" && fielderName) {
      return `${overLabel}: ${bowler} to ${striker} — OUT! ${outName} stumped by ${fielderName}!`;
    }
    return `${overLabel}: ${bowler} to ${striker} — WICKET! ${outName} ${dType}!`;
  }

  if (ev.type === "wide") {
    return `${overLabel}: ${bowler} to ${striker} — Wide ball (+${ev.totalRuns} extra${ev.totalRuns > 1 ? "s" : ""}).`;
  }
  if (ev.type === "noball") {
    const batNote = ev.batRuns > 0 ? ` and ${ev.batRuns} off the bat${zoneText}` : "";
    return `${overLabel}: ${bowler} to ${striker} — NO BALL! (+${ev.extraRuns} extra${batNote}).`;
  }
  if (ev.type === "bye") {
    return `${overLabel}: ${bowler} to ${striker} — ${ev.extraRuns} bye${ev.extraRuns > 1 ? "s" : ""}.`;
  }
  if (ev.type === "legbye") {
    return `${overLabel}: ${bowler} to ${striker} — ${ev.extraRuns} leg bye${ev.extraRuns > 1 ? "s" : ""}.`;
  }

  if (ev.batRuns === 6) {
    return `${overLabel}: ${bowler} to ${striker} — SIX! Launched massively${zoneText || " over the ropes"}!`;
  }
  if (ev.batRuns === 4) {
    return `${overLabel}: ${bowler} to ${striker} — FOUR! Cracked cleanly${zoneText || " to the boundary"}!`;
  }
  if (ev.batRuns === 0) {
    return `${overLabel}: ${bowler} to ${striker} — Dot ball. Solid defense${zoneText}.`;
  }
  return `${overLabel}: ${bowler} to ${striker} — ${ev.batRuns} run${ev.batRuns > 1 ? "s" : ""}${zoneText}.`;
}

/**
 * Pure event-sourcing replay engine.
 * Recomputes the ENTIRE innings state deterministically from the immutable event log.
 * Guarantee: Undo Last Ball & Edit Previous Over can never leave corrupted totals or strike.
 */
export function replayInnings(
  config: LiveInningsConfig,
  players: CentralPlayer[],
  maxOvers: number = 12,
  targetRuns?: number
): ComputedInningsState {
  const maxBalls = maxOvers * 6;
  const manualSwaps = new Set(config.manualSwapsAtLength ?? []);
  const bowlerForOver = config.bowlerForOver ?? {};

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let extras = 0;
  let wides = 0;
  let noBalls = 0;
  let byes = 0;
  let legByes = 0;

  let currentStrikerId = config.openingStrikerId;
  let currentNonStrikerId = config.openingNonStrikerId;
  let currentBowlerId = bowlerForOver[0] ?? config.openingBowlerId;
  let lastOverBowlerId: string | undefined;

  const battersMap = new Map<string, LiveBatterLine>();
  const ensureBatter = (pid: string): LiveBatterLine => {
    let line = battersMap.get(pid);
    if (!line) {
      line = {
        playerId: pid,
        name: getName(players, pid),
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        dismissalText: "Not Out",
        strikeRate: 0,
      };
      battersMap.set(pid, line);
    }
    return line;
  };
  ensureBatter(currentStrikerId);
  ensureBatter(currentNonStrikerId);

  const bowlersMap = new Map<string, LiveBowlerLine & { overRuns: number[] }>();
  const ensureBowler = (pid: string) => {
    let line = bowlersMap.get(pid);
    if (!line) {
      line = {
        playerId: pid,
        name: getName(players, pid),
        legalBalls: 0,
        overs: "0.0",
        maidens: 0,
        runs: 0,
        wickets: 0,
        wides: 0,
        noBalls: 0,
        economy: 0,
        overRuns: [0],
      };
      bowlersMap.set(pid, line);
    }
    return line;
  };

  const fieldingMap = new Map<string, FieldingCredit>();
  const ensureFielder = (pid: string): FieldingCredit => {
    let fc = fieldingMap.get(pid);
    if (!fc) {
      fc = { playerId: pid, catches: 0, runOuts: 0, stumpings: 0 };
      fieldingMap.set(pid, fc);
    }
    return fc;
  };

  const partnerships: PartnershipRecord[] = [];
  let activePartnership: PartnershipRecord = {
    wicketNumber: 1,
    batter1Id: currentStrikerId,
    batter2Id: currentNonStrikerId,
    runs: 0,
    balls: 0,
    isActive: true,
  };

  const fallOfWickets: FallOfWicket[] = [];
  const enrichedEvents: BallEventRecord[] = [];

  for (let i = 0; i < config.events.length; i++) {
    // Apply manual swap triggered before this ball
    if (manualSwaps.has(i)) {
      const tmp = currentStrikerId;
      currentStrikerId = currentNonStrikerId;
      currentNonStrikerId = tmp;
    }

    const rawEv = config.events[i];
    const overIdxBefore = Math.floor(legalBalls / 6);
    const overBowler = bowlerForOver[overIdxBefore] ?? rawEv.bowlerId ?? currentBowlerId;
    currentBowlerId = overBowler;

    // Display over label: X.Y (legal deliveries count up to 6 per over)
    const ballNumberInOver = (legalBalls % 6) + 1;
    const overLabel = rawEv.legal
      ? `${overIdxBefore}.${ballNumberInOver}`
      : `${overIdxBefore}.${legalBalls % 6}`;

    const enriched: BallEventRecord = {
      ...rawEv,
      strikerId: currentStrikerId,
      nonStrikerId: currentNonStrikerId,
      bowlerId: currentBowlerId,
      overNumber: overIdxBefore,
      overLabel,
      ballChip: buildBallChip(rawEv),
    };
    enriched.commentary = generateCommentary(overLabel, enriched, players);
    enrichedEvents.push(enriched);

    // Update totals
    runs += rawEv.totalRuns;
    extras += rawEv.extraRuns;
    activePartnership.runs += rawEv.totalRuns;

    if (rawEv.type === "wide") wides += rawEv.extraRuns;
    if (rawEv.type === "noball") noBalls += rawEv.extraRuns;
    if (rawEv.type === "bye") byes += rawEv.extraRuns;
    if (rawEv.type === "legbye") legByes += rawEv.extraRuns;

    // Update striker batting line
    const strikerLine = ensureBatter(currentStrikerId);
    ensureBatter(currentNonStrikerId);

    const ballFacedByBatter = rawEv.type !== "wide";
    if (ballFacedByBatter) {
      strikerLine.balls += 1;
      activePartnership.balls += 1;
    }
    if (rawEv.batRuns > 0) {
      const prevRuns = strikerLine.runs;
      strikerLine.runs += rawEv.batRuns;
      if (rawEv.batRuns === 4) strikerLine.fours += 1;
      if (rawEv.batRuns === 6) strikerLine.sixes += 1;
      if (prevRuns < 50 && strikerLine.runs >= 50 && !strikerLine.reached50AtBall) {
        strikerLine.reached50AtBall = strikerLine.balls;
      }
    }
    strikerLine.strikeRate =
      strikerLine.balls > 0
        ? Number(((strikerLine.runs / strikerLine.balls) * 100).toFixed(2))
        : 0;

    // Update bowler line
    const bowlerLine = ensureBowler(currentBowlerId);
    const chargeBowlerRuns =
      rawEv.type === "bye" || rawEv.type === "legbye" ? 0 : rawEv.totalRuns;
    bowlerLine.runs += chargeBowlerRuns;
    bowlerLine.overRuns[bowlerLine.overRuns.length - 1] += chargeBowlerRuns;
    if (rawEv.type === "wide") bowlerLine.wides += 1;
    if (rawEv.type === "noball") bowlerLine.noBalls += 1;

    if (rawEv.legal) {
      legalBalls += 1;
      bowlerLine.legalBalls += 1;
      if (bowlerLine.legalBalls % 6 === 0) {
        bowlerLine.overRuns.push(0);
      }
    }

    // Handle Wicket
    if (rawEv.type === "wicket") {
      wickets += 1;
      const outId = rawEv.outBatterId ?? currentStrikerId;
      const outLine = ensureBatter(outId);
      const dType = rawEv.dismissalType ?? "Bowled";
      outLine.isOut = true;

      if (dType === "Caught") {
        const fName = rawEv.fielderId ? getName(players, rawEv.fielderId) : "";
        outLine.dismissalText = fName
          ? `c ${fName} b ${bowlerLine.name}`
          : `c & b ${bowlerLine.name}`;
        bowlerLine.wickets += 1;
        if (rawEv.fielderId) ensureFielder(rawEv.fielderId).catches += 1;
      } else if (dType === "Run Out") {
        const fName = rawEv.fielderId ? getName(players, rawEv.fielderId) : "";
        outLine.dismissalText = fName ? `run out (${fName})` : "Run Out";
        if (rawEv.fielderId) ensureFielder(rawEv.fielderId).runOuts += 1;
      } else if (dType === "Stumped") {
        const fName = rawEv.fielderId ? getName(players, rawEv.fielderId) : "";
        outLine.dismissalText = fName
          ? `st ${fName} b ${bowlerLine.name}`
          : `st b ${bowlerLine.name}`;
        bowlerLine.wickets += 1;
        if (rawEv.fielderId) ensureFielder(rawEv.fielderId).stumpings += 1;
      } else {
        outLine.dismissalText =
          dType === "Bowled"
            ? `b ${bowlerLine.name}`
            : dType === "LBW"
            ? `lbw b ${bowlerLine.name}`
            : `${dType} b ${bowlerLine.name}`;
        bowlerLine.wickets += 1;
      }

      fallOfWickets.push({
        wicketNumber: wickets,
        score: runs,
        overs: ballsToOversFormat(legalBalls),
        batterId: outId,
        batterName: outLine.name,
      });

      activePartnership.isActive = false;
      partnerships.push({ ...activePartnership });

      if (rawEv.nextBatterId && wickets < 10) {
        if (outId === currentStrikerId) {
          currentStrikerId = rawEv.nextBatterId;
        } else {
          currentNonStrikerId = rawEv.nextBatterId;
        }
        ensureBatter(rawEv.nextBatterId);
        activePartnership = {
          wicketNumber: wickets + 1,
          batter1Id: currentStrikerId,
          batter2Id: currentNonStrikerId,
          runs: 0,
          balls: 0,
          isActive: true,
        };
      }
    }

    // Automatic strike rotation on odd bat / bye / legbye runs
    // (For Wide/No Ball, extra penalty 1 does NOT rotate strike; extra running does!)
    const runningRuns =
      rawEv.type === "wide"
        ? Math.max(0, rawEv.extraRuns - 1)
        : rawEv.type === "noball"
        ? rawEv.batRuns + Math.max(0, rawEv.extraRuns - 1)
        : rawEv.type === "bye" || rawEv.type === "legbye"
        ? rawEv.extraRuns
        : rawEv.batRuns;

    const swapOnRun = runningRuns % 2 === 1;
    const completedOverNow = rawEv.legal && legalBalls % 6 === 0 && legalBalls < maxBalls;

    if (swapOnRun !== completedOverNow) {
      const tmp = currentStrikerId;
      currentStrikerId = currentNonStrikerId;
      currentNonStrikerId = tmp;
    }

    if (completedOverNow) {
      lastOverBowlerId = currentBowlerId;
    }
  }

  // Handle manual swap triggered after the last ball
  if (manualSwaps.has(config.events.length)) {
    const tmp = currentStrikerId;
    currentStrikerId = currentNonStrikerId;
    currentNonStrikerId = tmp;
  }

  // Finalize bowler overs, maidens & economy
  const bowlers: LiveBowlerLine[] = Array.from(bowlersMap.values()).map(
    ({ overRuns, ...rest }) => {
      const fullOvers = Math.floor(rest.legalBalls / 6);
      const maidens = overRuns.slice(0, fullOvers).filter((r) => r === 0).length;
      const economy =
        rest.legalBalls > 0
          ? Number((rest.runs / (rest.legalBalls / 6)).toFixed(2))
          : 0;
      return {
        ...rest,
        overs: ballsToOversFormat(rest.legalBalls),
        maidens,
        economy,
      };
    }
  );

  // Innings completion checks
  const allOut = wickets >= 10;
  const targetReached = targetRuns !== undefined && runs >= targetRuns;
  const oversDone = legalBalls >= maxBalls;
  const inningsComplete = allOut || targetReached || oversDone;
  const completionReason = targetReached
    ? "target_reached"
    : allOut
    ? "all_out"
    : oversDone
    ? "overs"
    : undefined;

  const currentOverNumber = Math.floor(legalBalls / 6);
  const completedOverIndex = currentOverNumber - 1;
  const currentOverEvents = enrichedEvents.filter(
    (e) => e.overNumber === currentOverNumber
  );
  const previousOverEvents =
    completedOverIndex >= 0
      ? enrichedEvents.filter((e) => e.overNumber === completedOverIndex)
      : [];

  const needsNewBowler =
    !inningsComplete &&
    legalBalls > 0 &&
    legalBalls % 6 === 0 &&
    !bowlerForOver[currentOverNumber];

  const lastEv = config.events[config.events.length - 1];
  const needsNewBatter =
    !inningsComplete && lastEv?.type === "wicket" && !lastEv.nextBatterId;

  const allPartnerships = activePartnership.runs > 0 || activePartnership.balls > 0
    ? [...partnerships, activePartnership]
    : partnerships;

  return {
    teamId: config.teamId,
    bowlingTeamId: config.bowlingTeamId,
    runs,
    wickets,
    legalBalls,
    overs: ballsToOversFormat(legalBalls),
    extras,
    wides,
    noBalls,
    byes,
    legByes,
    allOut,
    inningsComplete,
    completionReason,
    currentStrikerId,
    currentNonStrikerId,
    currentBowlerId: bowlerForOver[currentOverNumber] ?? currentBowlerId,
    lastOverBowlerId,
    needsNewBowler,
    needsNewBatter,
    currentOverNumber,
    currentOverEvents,
    previousOverEvents,
    batters: Array.from(battersMap.values()),
    bowlers,
    partnerships: allPartnerships,
    activePartnership: inningsComplete ? null : activePartnership,
    fallOfWickets,
    fieldingCredits: Array.from(fieldingMap.values()),
    events: enrichedEvents,
    commentaryFeed: [...enrichedEvents].reverse(),
  };
}

export function buildMatchResultFromLive(
  state: LiveMatchState,
  baseMatch: Match,
  teams: Team[],
  players: CentralPlayer[],
  maxOvers: number = 12,
  motm?: { playerId: string; performance: string }
): Match {
  const inn1State = replayInnings(state.inn1, players, maxOvers);
  const inn2State = state.inn2
    ? replayInnings(state.inn2, players, maxOvers, inn1State.runs + 1)
    : undefined;

  const toInningsObj = (st: ComputedInningsState): Innings => {
    const batting: BattingEntry[] = st.batters.map((b) => ({
      playerId: b.playerId,
      name: b.name,
      runs: b.runs,
      balls: b.balls,
      notOut: !b.isOut,
      fours: b.fours,
      sixes: b.sixes,
      reached50AtBall: b.reached50AtBall,
      dismissal: b.dismissalText,
    }));
    const bowlingByOpponent: BowlingEntry[] = st.bowlers.map((bw) => ({
      playerId: bw.playerId,
      name: bw.name,
      overs: bw.overs,
      maidens: bw.maidens,
      wickets: bw.wickets,
      runs: bw.runs,
      wides: bw.wides,
      noBalls: bw.noBalls,
      economy: bw.economy,
    }));
    return {
      teamId: st.teamId,
      runs: st.runs,
      wickets: st.wickets,
      overs: st.overs,
      balls: st.legalBalls,
      allOut: st.allOut,
      extras: st.extras,
      batting,
      bowlingByOpponent,
      fieldingCredits: st.fieldingCredits,
      partnerships: st.partnerships,
      events: st.events,
    };
  };

  const t1 = teams.find((t) => t.id === inn1State.teamId);
  const t2 = inn2State ? teams.find((t) => t.id === inn2State.teamId) : undefined;

  let winnerId: string | undefined;
  let tie = false;
  let resultSummary = "Match In Progress";

  if (inn2State) {
    if (inn1State.runs > inn2State.runs) {
      winnerId = inn1State.teamId;
      const diff = inn1State.runs - inn2State.runs;
      resultSummary = `${t1?.name ?? "Team 1"} won by ${diff} run${diff === 1 ? "" : "s"}`;
    } else if (inn2State.runs > inn1State.runs) {
      winnerId = inn2State.teamId;
      const wktsLeft = Math.max(1, 10 - inn2State.wickets);
      resultSummary = `${t2?.name ?? "Team 2"} won by ${wktsLeft} wicket${wktsLeft === 1 ? "" : "s"}`;
    } else {
      tie = true;
      resultSummary = "Match Tied";
    }
  }

  const motmPlayer = motm
    ? players.find((p) => p.playerId === motm.playerId)
    : undefined;

  return {
    ...baseMatch,
    status: "completed",
    winnerId,
    tie,
    resultSummary,
    motm: motmPlayer
      ? {
          playerId: motmPlayer.playerId,
          player: motmPlayer.fullName,
          teamId: motmPlayer.teamId,
          performance: motm?.performance.trim() || "Match-winning performance",
        }
      : baseMatch.motm,
    innings: inn2State
      ? [toInningsObj(inn1State), toInningsObj(inn2State)]
      : [toInningsObj(inn1State)],
  };
}
