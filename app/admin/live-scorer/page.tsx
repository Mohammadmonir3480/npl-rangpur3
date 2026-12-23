"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowLeftRight,
  Award,
  CheckCircle2,
  Compass,
  Edit3,
  Play,
  Radio,
  RotateCcw,
  Save,
  Sun,
  Undo2,
  X,
} from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { TeamBadge } from "@/components/TeamBadge";
import { getTeamById } from "@/lib/seasons";
import { getPlayersForTeam } from "@/lib/playerRegistry";
import { padMatchNumber } from "@/lib/format";
import {
  DISMISSAL_TYPES,
  SHOT_ZONES,
  buildMatchResultFromLive,
  replayInnings,
} from "@/lib/liveScoringEngine";
import type {
  BallEventRecord,
  BallEventType,
  DismissalType,
  LiveInningsConfig,
  LiveMatchState,
  ShotZone,
} from "@/types/cricket";

function triggerHaptic(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported devices
    }
  }
}

export default function ProLiveScorerPage() {
  const {
    data,
    activeLiveMatch,
    saveLiveMatchState,
    clearLiveMatchState,
    updateMatch,
  } = useSeason();

  const [keepAwake, setKeepAwake] = useState(true);
  const [wakeLockSupported, setWakeLockSupported] = useState(false);

  useEffect(() => {
    const supported =
      typeof navigator !== "undefined" && "wakeLock" in navigator;
    const initTimer = window.setTimeout(() => setWakeLockSupported(supported), 0);
    if (!supported || !keepAwake) {
      return () => window.clearTimeout(initTimer);
    }

    let sentinel: { release: () => Promise<void> } | null = null;
    const requestLock = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock && document.visibilityState === "visible") {
          sentinel = await nav.wakeLock.request("screen");
        }
      } catch {
        // Ignore wake lock rejections (low battery / background tab)
      }
    };

    void requestLock();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void requestLock();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearTimeout(initTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      if (sentinel) void sentinel.release().catch(() => {});
    };
  }, [keepAwake]);

  const maxOvers = data.season.oversPerInnings;
  const players = useMemo(() => data.players ?? [], [data.players]);

  const scorableMatches = useMemo(
    () => data.matches.filter((m) => m.team1Id && m.team2Id),
    [data.matches]
  );

  const defaultMatch =
    (activeLiveMatch &&
      scorableMatches.find((m) => m.id === activeLiveMatch.matchId)) ||
    scorableMatches.find(
      (m) => m.status === "upcoming" || m.status === "scheduled"
    ) ||
    scorableMatches[0];

  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    defaultMatch?.id ?? ""
  );
  const [tossWinnerId, setTossWinnerId] = useState<string>(
    activeLiveMatch?.tossWinnerId ?? defaultMatch?.team1Id ?? ""
  );
  const [tossDecision, setTossDecision] = useState<"bat" | "field">(
    activeLiveMatch?.tossDecision ?? "bat"
  );

  // Resume active live match automatically once localStorage/Firestore hydrates
  const [manualLiveState, setManualLiveState] = useState<LiveMatchState | null>(null);
  const liveState =
    manualLiveState ??
    (activeLiveMatch && (!selectedMatchId || activeLiveMatch.matchId === selectedMatchId)
      ? activeLiveMatch
      : null);
  const setLiveState = setManualLiveState;

  const selectedMatch = scorableMatches.find((m) => m.id === selectedMatchId);
  const team1 = selectedMatch ? getTeamById(data, selectedMatch.team1Id) : undefined;
  const team2 = selectedMatch ? getTeamById(data, selectedMatch.team2Id) : undefined;

  const batFirstId =
    tossWinnerId === team1?.id
      ? tossDecision === "bat"
        ? team1?.id
        : team2?.id
      : tossDecision === "bat"
      ? team2?.id
      : team1?.id;
  const bowlFirstId = batFirstId === team1?.id ? team2?.id : team1?.id;

  const openBatRoster = getPlayersForTeam(players, batFirstId ?? "");
  const openBowlRoster = getPlayersForTeam(players, bowlFirstId ?? "");

  const [openStrikerId, setOpenStrikerId] = useState<string>("");
  const [openNonStrikerId, setOpenNonStrikerId] = useState<string>("");
  const [openBowlerId, setOpenBowlerId] = useState<string>("");

  // Optional Shot Zone tagger (skippable with 1 tap)
  const [showShotZones, setShowShotZones] = useState(false);
  const [selectedZone, setSelectedZone] = useState<ShotZone | undefined>(undefined);
  const [customRuns, setCustomRuns] = useState("");

  // Modals
  const [extraModal, setExtraModal] = useState<"wide" | "noball" | "bye" | "legbye" | null>(null);
  const [extraRunsInput, setExtraRunsInput] = useState("1");
  const [noBallBatRuns, setNoBallBatRuns] = useState("0");

  const [showWicketModal, setShowWicketModal] = useState(false);
  const [wDismissal, setWDismissal] = useState<DismissalType>("Bowled");
  const [wOutBatterId, setWOutBatterId] = useState<string>("");
  const [wFielderId, setWFielderId] = useState<string>("");
  const [wNextBatterId, setWNextBatterId] = useState<string>("");

  const [showEditOverModal, setShowEditOverModal] = useState(false);
  const [editingBall, setEditingBall] = useState<BallEventRecord | null>(null);
  const [editType, setEditType] = useState<BallEventType>("run");
  const [editRuns, setEditRuns] = useState("0");

  const [motmPlayerId, setMotmPlayerId] = useState("");
  const [motmPerf, setMotmPerf] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const persistLive = (next: LiveMatchState) => {
    const stamped: LiveMatchState = { ...next, updatedAt: new Date().toISOString() };
    setLiveState(stamped);
    saveLiveMatchState(stamped);
  };

  // Computed current innings state (pure replay!)
  const inn1Computed = useMemo(
    () => (liveState ? replayInnings(liveState.inn1, players, maxOvers) : null),
    [liveState, players, maxOvers]
  );

  const inn2Computed = useMemo(
    () =>
      liveState?.inn2 && inn1Computed
        ? replayInnings(liveState.inn2, players, maxOvers, inn1Computed.runs + 1)
        : null,
    [liveState, inn1Computed, players, maxOvers]
  );

  const activeComputed =
    liveState?.currentInnings === 2 ? inn2Computed : inn1Computed;
  const activeConfig: LiveInningsConfig | undefined =
    liveState?.currentInnings === 2 ? liveState.inn2 : liveState?.inn1;

  const activeBatTeam = activeComputed
    ? getTeamById(data, activeComputed.teamId)
    : undefined;
  const activeBowlTeam = activeComputed
    ? getTeamById(data, activeComputed.bowlingTeamId)
    : undefined;

  const activeBatRoster = activeComputed
    ? getPlayersForTeam(players, activeComputed.teamId)
    : [];
  const activeBowlRoster = activeComputed
    ? getPlayersForTeam(players, activeComputed.bowlingTeamId)
    : [];

  // Start Match (1st Innings)
  const handleStartMatch = () => {
    if (!selectedMatch || !batFirstId || !bowlFirstId) return;
    const sId = openStrikerId || openBatRoster[0]?.playerId;
    const nsId =
      openNonStrikerId && openNonStrikerId !== sId
        ? openNonStrikerId
        : openBatRoster.find((p) => p.playerId !== sId)?.playerId;
    const bwId = openBowlerId || openBowlRoster[0]?.playerId;
    if (!sId || !nsId || !bwId) {
      showToast("Please select opening batters and bowler.");
      return;
    }

    const newState: LiveMatchState = {
      matchId: selectedMatch.id,
      matchNumber: selectedMatch.matchNumber,
      tossWinnerId: tossWinnerId || batFirstId,
      tossDecision,
      currentInnings: 1,
      inn1: {
        teamId: batFirstId,
        bowlingTeamId: bowlFirstId,
        openingStrikerId: sId,
        openingNonStrikerId: nsId,
        openingBowlerId: bwId,
        events: [],
        manualSwapsAtLength: [],
        bowlerForOver: { 0: bwId },
      },
      status: "live",
      updatedAt: new Date().toISOString(),
    };
    persistLive(newState);
    showToast(`Match ${padMatchNumber(selectedMatch.matchNumber)} is now LIVE!`);
  };

  // Append a ball event
  const pushBallEvent = (partial: Omit<BallEventRecord, "id" | "seq" | "timestamp" | "strikerId" | "nonStrikerId" | "bowlerId">) => {
    if (!liveState || !activeConfig || !activeComputed) return;
    if (activeComputed.inningsComplete) {
      showToast("Innings already complete.");
      return;
    }
    if (activeComputed.needsNewBowler) {
      showToast("Please select next over bowler (no consecutive overs).");
      return;
    }

    const ev: BallEventRecord = {
      ...partial,
      id:
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? `ev_${crypto.randomUUID()}`
          : `ev_${activeConfig.events.length + 1}`,
      seq: activeConfig.events.length + 1,
      strikerId: activeComputed.currentStrikerId,
      nonStrikerId: activeComputed.currentNonStrikerId,
      bowlerId: activeComputed.currentBowlerId,
      shotZone: partial.shotZone ?? selectedZone,
      timestamp: new Date().toISOString(),
    };

    const nextCfg: LiveInningsConfig = {
      ...activeConfig,
      events: [...activeConfig.events, ev],
    };

    const nextState: LiveMatchState =
      liveState.currentInnings === 1
        ? { ...liveState, inn1: nextCfg }
        : { ...liveState, inn2: nextCfg };

    persistLive(nextState);
    setSelectedZone(undefined);
  };

  const handleRunTap = (runs: number) => {
    triggerHaptic(runs >= 4 ? 35 : 18);
    pushBallEvent({
      type: "run",
      batRuns: runs,
      extraRuns: 0,
      totalRuns: runs,
      legal: true,
    });
  };

  const handleConfirmExtra = () => {
    if (!extraModal) return;
    const extraVal = Math.max(1, Number(extraRunsInput) || 1);
    if (extraModal === "wide") {
      pushBallEvent({
        type: "wide",
        batRuns: 0,
        extraRuns: extraVal,
        totalRuns: extraVal,
        legal: false,
      });
    } else if (extraModal === "noball") {
      const batVal = Math.max(0, Number(noBallBatRuns) || 0);
      pushBallEvent({
        type: "noball",
        batRuns: batVal,
        extraRuns: 1,
        totalRuns: 1 + batVal,
        legal: false,
      });
    } else {
      pushBallEvent({
        type: extraModal,
        batRuns: 0,
        extraRuns: extraVal,
        totalRuns: extraVal,
        legal: true,
      });
    }
    setExtraModal(null);
    setExtraRunsInput("1");
    setNoBallBatRuns("0");
  };

  const openWicketDialog = () => {
    if (!activeComputed) return;
    const alreadyUsed = new Set(activeComputed.batters.map((b) => b.playerId));
    const nextSuggested =
      activeBatRoster.find((p) => !alreadyUsed.has(p.playerId))?.playerId ?? "";
    setWDismissal("Bowled");
    setWOutBatterId(activeComputed.currentStrikerId);
    setWFielderId(activeBowlRoster[0]?.playerId ?? "");
    setWNextBatterId(nextSuggested);
    setShowWicketModal(true);
  };

  const handleConfirmWicket = () => {
    if (!activeComputed) return;
    triggerHaptic([45, 35, 65]);
    pushBallEvent({
      type: "wicket",
      batRuns: 0,
      extraRuns: 0,
      totalRuns: 0,
      legal: true,
      dismissalType: wDismissal,
      outBatterId: wOutBatterId || activeComputed.currentStrikerId,
      fielderId:
        wDismissal === "Caught" || wDismissal === "Run Out" || wDismissal === "Stumped"
          ? wFielderId || undefined
          : undefined,
      nextBatterId:
        activeComputed.wickets + 1 < 10 ? wNextBatterId || undefined : undefined,
    });
    setShowWicketModal(false);
  };

  const handleSwapStrike = () => {
    if (!liveState || !activeConfig) return;
    const len = activeConfig.events.length;
    const existing = activeConfig.manualSwapsAtLength ?? [];
    const nextSwaps = existing.includes(len)
      ? existing.filter((x) => x !== len)
      : [...existing, len];
    const nextCfg: LiveInningsConfig = {
      ...activeConfig,
      manualSwapsAtLength: nextSwaps,
    };
    persistLive(
      liveState.currentInnings === 1
        ? { ...liveState, inn1: nextCfg }
        : { ...liveState, inn2: nextCfg }
    );
  };

  const handleUndo = () => {
    if (!liveState || !activeConfig || activeConfig.events.length === 0) return;
    const nextEvents = activeConfig.events.slice(0, -1);
    const nextSwaps = (activeConfig.manualSwapsAtLength ?? []).filter(
      (x) => x <= nextEvents.length
    );
    const nextCfg: LiveInningsConfig = {
      ...activeConfig,
      events: nextEvents,
      manualSwapsAtLength: nextSwaps,
    };
    persistLive(
      liveState.currentInnings === 1
        ? { ...liveState, inn1: nextCfg }
        : { ...liveState, inn2: nextCfg }
    );
    showToast("Undid last delivery (full innings replayed).");
  };

  const handleSelectNewBowler = (bowlerId: string) => {
    if (!liveState || !activeConfig || !activeComputed) return;
    if (bowlerId === activeComputed.lastOverBowlerId) {
      showToast("Same bowler cannot bowl consecutive overs!");
      return;
    }
    const overIdx = activeComputed.currentOverNumber;
    const nextCfg: LiveInningsConfig = {
      ...activeConfig,
      bowlerForOver: {
        ...(activeConfig.bowlerForOver ?? {}),
        [overIdx]: bowlerId,
      },
    };
    persistLive(
      liveState.currentInnings === 1
        ? { ...liveState, inn1: nextCfg }
        : { ...liveState, inn2: nextCfg }
    );
  };

  const handleSaveEditedBall = () => {
    if (!liveState || !activeConfig || !editingBall) return;
    const val = Math.max(0, Number(editRuns) || 0);
    const nextEvents = activeConfig.events.map((ev) => {
      if (ev.id !== editingBall.id) return ev;
      if (editType === "wide") {
        return { ...ev, type: "wide" as const, batRuns: 0, extraRuns: Math.max(1, val), totalRuns: Math.max(1, val), legal: false };
      }
      if (editType === "noball") {
        return { ...ev, type: "noball" as const, batRuns: val, extraRuns: 1, totalRuns: 1 + val, legal: false };
      }
      if (editType === "bye" || editType === "legbye") {
        return { ...ev, type: editType, batRuns: 0, extraRuns: Math.max(1, val), totalRuns: Math.max(1, val), legal: true };
      }
      if (editType === "wicket") {
        return { ...ev, type: "wicket" as const, batRuns: 0, extraRuns: 0, totalRuns: 0, legal: true, dismissalType: ev.dismissalType ?? "Bowled" };
      }
      return { ...ev, type: "run" as const, batRuns: val, extraRuns: 0, totalRuns: val, legal: true };
    });

    const nextCfg: LiveInningsConfig = { ...activeConfig, events: nextEvents };
    persistLive(
      liveState.currentInnings === 1
        ? { ...liveState, inn1: nextCfg }
        : { ...liveState, inn2: nextCfg }
    );
    setEditingBall(null);
    showToast("Updated ball & recalculated entire innings!");
  };

  const handleStart2ndInnings = () => {
    if (!liveState || !inn1Computed) return;
    const chasers = getPlayersForTeam(players, inn1Computed.bowlingTeamId);
    const defenders = getPlayersForTeam(players, inn1Computed.teamId);
    if (chasers.length < 2 || defenders.length < 1) {
      showToast("Need squad players registered for both teams.");
      return;
    }
    const inn2Cfg: LiveInningsConfig = {
      teamId: inn1Computed.bowlingTeamId,
      bowlingTeamId: inn1Computed.teamId,
      openingStrikerId: chasers[0].playerId,
      openingNonStrikerId: chasers[1].playerId,
      openingBowlerId: defenders[0].playerId,
      events: [],
      manualSwapsAtLength: [],
      bowlerForOver: { 0: defenders[0].playerId },
    };
    persistLive({
      ...liveState,
      currentInnings: 2,
      target: inn1Computed.runs + 1,
      inn2: inn2Cfg,
    });
    showToast(`2nd Innings started! Target: ${inn1Computed.runs + 1}`);
  };

  const handleFinalizeMatch = () => {
    if (!liveState || !selectedMatch) return;
    const finalMatch = buildMatchResultFromLive(
      liveState,
      selectedMatch,
      data.teams,
      players,
      maxOvers,
      motmPlayerId ? { playerId: motmPlayerId, performance: motmPerf } : undefined
    );
    updateMatch(finalMatch, "live_scorer");
    clearLiveMatchState(liveState.matchId);
    setLiveState(null);
    showToast("Match finalized! Points Table, NRR, Stats & MVP updated.");
  };

  const target = inn1Computed ? inn1Computed.runs + 1 : 0;
  const runsNeeded =
    liveState?.currentInnings === 2 && inn2Computed
      ? Math.max(0, target - inn2Computed.runs)
      : 0;
  const ballsRemaining =
    liveState?.currentInnings === 2 && inn2Computed
      ? Math.max(0, maxOvers * 6 - inn2Computed.legalBalls)
      : maxOvers * 6;
  const crr =
    activeComputed && activeComputed.legalBalls > 0
      ? (activeComputed.runs / (activeComputed.legalBalls / 6)).toFixed(2)
      : "0.00";
  const rrr =
    liveState?.currentInnings === 2 && ballsRemaining > 0
      ? (runsNeeded / (ballsRemaining / 6)).toFixed(2)
      : "0.00";

  const editableBalls = activeComputed
    ? [...activeComputed.previousOverEvents, ...activeComputed.currentOverEvents]
    : [];

  return (
    <div className="space-y-4 select-none">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href="/admin"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#FAF7F0]/15 bg-[#081426] text-[#FAF7F0]/80 hover:border-[#D4A017]"
            aria-label="Back to Admin"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
              Sprint 2 • Pro Live Scoring Engine
            </p>
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-2xl">
              Ball-by-Ball Scorer
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {wakeLockSupported && (
            <button
              type="button"
              id="live-scorer-wakelock-toggle"
              onClick={() => setKeepAwake((prev) => !prev)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider transition-colors ${
                keepAwake
                  ? "border-[#4ADE80]/50 bg-[#1E6B3A]/25 text-[#86EFAC]"
                  : "border-[#FAF7F0]/15 bg-[#081426] text-[#FAF7F0]/60"
              }`}
              title="Keep phone screen awake while scoring"
            >
              <Sun className="h-3.5 w-3.5" />
              <span>{keepAwake ? "Awake" : "Sleep OK"}</span>
            </button>
          )}
          <Link
            href="/live"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#C81D25]/60 bg-[#C81D25]/20 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0] hover:bg-[#C81D25]/35"
          >
            <Radio className="h-3.5 w-3.5 text-[#FF6B72]" />
            Open /live View
          </Link>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#4ADE80]/50 bg-[#1E6B3A]/35 px-4 py-2 text-xs font-semibold text-[#FAF7F0]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ADE80]" />
          <span>{toast}</span>
        </div>
      )}

      {/* SETUP VIEW */}
      {!liveState && (
        <div className="glass-card-elevated space-y-5 rounded-2xl p-5">
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#D4A017]">
              Select Match
            </label>
            <select
              id="pro-scorer-match-select"
              value={selectedMatchId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedMatchId(id);
                const m = scorableMatches.find((x) => x.id === id);
                if (m?.team1Id) setTossWinnerId(m.team1Id);
              }}
              className="w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2.5 text-sm font-semibold text-[#FAF7F0]"
            >
              {scorableMatches.map((m) => {
                const tA = getTeamById(data, m.team1Id);
                const tB = getTeamById(data, m.team2Id);
                return (
                  <option key={m.id} value={m.id} className="bg-[#081426]">
                    Match {padMatchNumber(m.matchNumber)} ({m.status}): {tA?.name} vs {tB?.name}
                  </option>
                );
              })}
            </select>
          </div>

          {team1 && team2 && (
            <>
              <div className="flex items-center justify-center gap-5 py-1">
                <TeamBadge team={team1} size="lg" />
                <span className="font-display text-lg font-bold tracking-[0.2em] text-[#D4A017]">
                  VS
                </span>
                <TeamBadge team={team2} size="lg" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#FAF7F0]/70">
                  Toss Winner
                  <select
                    value={tossWinnerId}
                    onChange={(e) => setTossWinnerId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs font-semibold text-[#FAF7F0]"
                  >
                    <option value={team1.id} className="bg-[#081426]">
                      {team1.name}
                    </option>
                    <option value={team2.id} className="bg-[#081426]">
                      {team2.name}
                    </option>
                  </select>
                </label>

                <label className="text-[11px] font-bold uppercase tracking-wider text-[#FAF7F0]/70">
                  Decision
                  <select
                    value={tossDecision}
                    onChange={(e) => setTossDecision(e.target.value as "bat" | "field")}
                    className="mt-1 w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs font-semibold text-[#FAF7F0]"
                  >
                    <option value="bat" className="bg-[#081426]">
                      Bat First
                    </option>
                    <option value="field" className="bg-[#081426]">
                      Bowl / Field First
                    </option>
                  </select>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
                  Opening Striker *
                  <select
                    value={openStrikerId || openBatRoster[0]?.playerId || ""}
                    onChange={(e) => setOpenStrikerId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-2 text-xs text-[#FAF7F0]"
                  >
                    {openBatRoster.map((p) => (
                      <option key={p.playerId} value={p.playerId} className="bg-[#081426]">
                        {p.fullName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/70">
                  Opening Non-Striker
                  <select
                    value={openNonStrikerId || openBatRoster[1]?.playerId || ""}
                    onChange={(e) => setOpenNonStrikerId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-2 text-xs text-[#FAF7F0]"
                  >
                    {openBatRoster.map((p) => (
                      <option key={p.playerId} value={p.playerId} className="bg-[#081426]">
                        {p.fullName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]">
                  Opening Bowler
                  <select
                    value={openBowlerId || openBowlRoster[0]?.playerId || ""}
                    onChange={(e) => setOpenBowlerId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-2 text-xs text-[#FAF7F0]"
                  >
                    {openBowlRoster.map((p) => (
                      <option key={p.playerId} value={p.playerId} className="bg-[#081426]">
                        {p.fullName}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                type="button"
                id="pro-start-live-btn"
                onClick={handleStartMatch}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-4 py-3.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-[#081426] hover:bg-[#F2C14E]"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Live Ball-by-Ball Scoring
              </button>
            </>
          )}
        </div>
      )}

      {/* LIVE SCORING CONSOLE */}
      {liveState && activeComputed && activeBatTeam && activeBowlTeam && (
        <div className="space-y-3.5">
          {/* Scoreboard Banner */}
          <div className="glass-card-elevated overflow-hidden rounded-2xl">
            <div className="h-[2px] w-full broadcast-gold-rule" />
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <TeamBadge team={activeBatTeam} size="md" />
                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#D4A017]">
                      <span className="h-2 w-2 rounded-full bg-[#C81D25]" />
                      LIVE • Innings {liveState.currentInnings}
                    </div>
                    <p className="font-display text-lg font-bold uppercase text-[#FAF7F0]">
                      {activeBatTeam.name}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p
                    id="pro-live-score"
                    className="font-display text-4xl font-bold leading-none tabular-nums text-[#F2C14E]"
                  >
                    {activeComputed.runs}/{activeComputed.wickets}
                  </p>
                  <p className="mt-1 font-display text-xs tabular-nums text-[#FAF7F0]/75">
                    ({activeComputed.overs} / {maxOvers}.0 ov) • CRR {crr}
                  </p>
                </div>
              </div>

              {liveState.currentInnings === 2 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4A017]/35 bg-[#081426]/85 px-3 py-2 text-xs font-semibold">
                  <span>
                    Target: <strong className="text-[#F2C14E]">{target}</strong>
                  </span>
                  <span className="text-[#4ADE80]">
                    {activeComputed.completionReason === "target_reached"
                      ? "TARGET CHASED!"
                      : `Need ${runsNeeded} off ${ballsRemaining} balls • RRR ${rrr}`}
                  </span>
                </div>
              )}

              {/* Active Striker / Non-Striker / Bowler strip */}
              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                {[activeComputed.currentStrikerId, activeComputed.currentNonStrikerId].map(
                  (pid, idx) => {
                    const line = activeComputed.batters.find((b) => b.playerId === pid);
                    return (
                      <div
                        key={`cre-${idx}-${pid}`}
                        className={`rounded-xl border px-3 py-2 ${
                          idx === 0
                            ? "border-[#D4A017]/50 bg-[#D4A017]/10"
                            : "border-[#FAF7F0]/10 bg-[#081426]/65"
                        }`}
                      >
                        <p className="truncate font-bold text-[#FAF7F0]">
                          {line?.name ?? "—"}
                          {idx === 0 ? " *" : ""}
                        </p>
                        <p className="font-display text-sm font-bold tabular-nums text-[#F2C14E]">
                          {line?.runs ?? 0}
                          <span className="ml-1 text-[11px] font-normal text-[#FAF7F0]/65">
                            ({line?.balls ?? 0})
                          </span>
                        </p>
                      </div>
                    );
                  }
                )}
                {(() => {
                  const bw = activeComputed.bowlers.find(
                    (b) => b.playerId === activeComputed.currentBowlerId
                  );
                  return (
                    <div className="col-span-2 rounded-xl border border-[#4ADE80]/30 bg-[#1E6B3A]/15 px-3 py-2 sm:col-span-1">
                      <p className="truncate font-bold text-[#4ADE80]">
                        Bowler: {bw?.name ?? activeBowlRoster.find((p) => p.playerId === activeComputed.currentBowlerId)?.fullName ?? "—"}
                      </p>
                      <p className="font-display text-sm font-bold tabular-nums text-[#FAF7F0]">
                        {bw ? `${bw.wickets}/${bw.runs} (${bw.overs})` : "0/0 (0.0)"}
                      </p>
                    </div>
                  );
                })()}
              </div>

              {/* Current Over Ball Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <span className="mr-1 shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]/55">
                  Over {activeComputed.currentOverNumber + 1}:
                </span>
                {activeComputed.currentOverEvents.map((ev) => (
                  <span
                    key={ev.id}
                    className={`inline-flex h-7 min-w-[28px] shrink-0 items-center justify-center rounded-full px-1.5 font-display text-xs font-bold ${
                      ev.type === "wicket"
                        ? "bg-[#C81D25] text-[#FAF7F0]"
                        : ev.batRuns === 4 || ev.batRuns === 6
                        ? "bg-[#D4A017] text-[#081426]"
                        : ev.type === "wide" || ev.type === "noball"
                        ? "border border-[#D4A017]/50 bg-[#102542] text-[#F2C14E]"
                        : "bg-[#FAF7F0]/15 text-[#FAF7F0]"
                    }`}
                  >
                    {ev.ballChip}
                  </span>
                ))}
                {activeComputed.currentOverEvents.length === 0 && (
                  <span className="text-[11px] text-[#FAF7F0]/45">Ready for first ball</span>
                )}
              </div>
            </div>
          </div>

          {/* OVER END BOWLER PROMPT (no consecutive overs enforced) */}
          {activeComputed.needsNewBowler && (
            <div className="glass-card-elevated space-y-2.5 rounded-2xl border-[#4ADE80]/60 p-4">
              <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#4ADE80]">
                Over Complete — Select Next Bowler (No Consecutive Overs)
              </p>
              <div className="flex flex-wrap gap-2">
                {activeBowlRoster.map((p) => {
                  const blocked = p.playerId === activeComputed.lastOverBowlerId;
                  return (
                    <button
                      key={p.playerId}
                      type="button"
                      disabled={blocked}
                      onClick={() => handleSelectNewBowler(p.playerId)}
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                        blocked
                          ? "cursor-not-allowed border-[#FAF7F0]/10 bg-[#081426]/50 text-[#FAF7F0]/30 line-through"
                          : "border-[#4ADE80]/50 bg-[#1E6B3A]/25 text-[#FAF7F0] hover:bg-[#1E6B3A]"
                      }`}
                    >
                      {p.fullName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Shot Zone Pitch Selector (skippable with 1 tap) */}
          {showShotZones && (
            <div className="glass-card space-y-2 rounded-2xl p-3">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
                <span>Optional Shot Zone (Next Ball)</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedZone(undefined);
                    setShowShotZones(false);
                  }}
                  className="text-[#FAF7F0]/60 hover:text-[#FAF7F0]"
                >
                  Skip
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {SHOT_ZONES.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setSelectedZone(selectedZone === z ? undefined : z)}
                    className={`cursor-pointer rounded-lg border px-1.5 py-1.5 text-[10px] font-bold ${
                      selectedZone === z
                        ? "border-[#D4A017] bg-[#D4A017] text-[#081426]"
                        : "border-[#FAF7F0]/15 bg-[#081426] text-[#FAF7F0]/80"
                    }`}
                  >
                    {z}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* PRO SCORING KEYPAD */}
          <div className="glass-card space-y-2.5 rounded-2xl p-3.5 sm:p-4 touch-manipulation select-none">
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={activeComputed.inningsComplete || activeComputed.needsNewBowler}
                  onClick={() => handleRunTap(r)}
                  className="h-14 cursor-pointer touch-manipulation rounded-xl border border-[#FAF7F0]/15 bg-[#102542]/95 font-display text-2xl font-bold text-[#FAF7F0] active:scale-95 disabled:opacity-40"
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={activeComputed.inningsComplete || activeComputed.needsNewBowler}
                onClick={() => handleRunTap(4)}
                className="h-14 cursor-pointer touch-manipulation rounded-xl border border-[#D4A017]/60 bg-[#D4A017]/20 font-display text-xl font-bold text-[#F2C14E] active:scale-95 disabled:opacity-40"
              >
                4 FOUR
              </button>
              <button
                type="button"
                disabled={activeComputed.inningsComplete || activeComputed.needsNewBowler}
                onClick={() => handleRunTap(6)}
                className="h-14 cursor-pointer touch-manipulation rounded-xl border border-[#1E6B3A] bg-[#1E6B3A]/50 font-display text-xl font-bold text-[#FAF7F0] active:scale-95 disabled:opacity-40"
              >
                6 SIX
              </button>
              <button
                type="button"
                disabled={activeComputed.inningsComplete || activeComputed.needsNewBowler}
                onClick={openWicketDialog}
                className="h-14 cursor-pointer touch-manipulation rounded-xl border border-[#C81D25] bg-[#C81D25]/85 font-display text-xl font-bold text-[#FAF7F0] active:scale-95 disabled:opacity-40"
              >
                WICKET
              </button>
            </div>

            {/* Extras */}
            <div className="grid grid-cols-4 gap-2">
              {(["wide", "noball", "bye", "legbye"] as const).map((ex) => (
                <button
                  key={ex}
                  type="button"
                  disabled={activeComputed.inningsComplete || activeComputed.needsNewBowler}
                  onClick={() => {
                    setExtraModal(ex);
                    setExtraRunsInput("1");
                    setNoBallBatRuns("0");
                  }}
                  className="h-11 cursor-pointer touch-manipulation rounded-xl border border-[#D4A017]/35 bg-[#081426] font-display text-[11px] font-bold uppercase text-[#F2C14E] active:scale-95 hover:border-[#D4A017] disabled:opacity-40"
                >
                  {ex === "noball" ? "No Ball" : ex === "legbye" ? "Leg Bye" : ex}
                </button>
              ))}
            </div>

            {/* Custom runs + Utility Controls */}
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2">
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={10}
                  placeholder="Custom"
                  value={customRuns}
                  onChange={(e) => setCustomRuns(e.target.value)}
                  className="w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-2.5 text-xs text-[#FAF7F0]"
                />
                <button
                  type="button"
                  disabled={!customRuns || activeComputed.inningsComplete || activeComputed.needsNewBowler}
                  onClick={() => {
                    handleRunTap(Math.max(0, Number(customRuns) || 0));
                    setCustomRuns("");
                  }}
                  className="cursor-pointer touch-manipulation rounded-xl border border-[#FAF7F0]/20 bg-[#102542] px-3 font-display text-xs font-bold uppercase text-[#FAF7F0] active:scale-95 disabled:opacity-40"
                >
                  Add
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowShotZones((v) => !v)}
                className={`inline-flex h-10 cursor-pointer touch-manipulation items-center justify-center rounded-xl border px-2.5 active:scale-95 ${
                  showShotZones || selectedZone
                    ? "border-[#D4A017] bg-[#D4A017]/20 text-[#F2C14E]"
                    : "border-[#FAF7F0]/15 bg-[#081426] text-[#FAF7F0]/75"
                }`}
                title="Tag Shot Zone"
              >
                <Compass className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleSwapStrike}
                className="inline-flex h-10 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-2.5 text-[#FAF7F0]/80 active:scale-95 hover:border-[#D4A017]"
                title="Swap Strike"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={activeConfig?.events.length === 0}
                className="inline-flex h-10 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-[#C81D25]/45 bg-[#C81D25]/15 px-2.5 text-[#FCA5A5] active:scale-95 disabled:opacity-35"
                title="Undo Last Ball"
              >
                <Undo2 className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowEditOverModal(true)}
                disabled={editableBalls.length === 0}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#FAF7F0]/15 bg-[#081426] py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0]/80 hover:border-[#D4A017] disabled:opacity-35"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Previous Over ({editableBalls.length})
              </button>

              <button
                type="button"
                onClick={() => {
                  clearLiveMatchState(liveState.matchId);
                  setLiveState(null);
                  showToast("Discarded live draft (historical data untouched).");
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#C81D25]/40 px-3 py-2.5 font-display text-xs font-bold uppercase text-[#F87171]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Discard
              </button>
            </div>
          </div>

          {/* INNINGS TRANSITION / FINALIZE */}
          {liveState.currentInnings === 1 && (
            <button
              type="button"
              id="pro-start-inn2-btn"
              onClick={handleStart2ndInnings}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-[#081426] hover:bg-[#F2C14E]"
            >
              <Play className="h-4 w-4 fill-current" />
              End 1st Innings &amp; Start 2nd Innings (Target {inn1Computed!.runs + 1})
            </button>
          )}

          {liveState.currentInnings === 2 && (
            <div className="glass-card space-y-3 rounded-2xl p-4">
              <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#F2C14E]">
                <Award className="h-4 w-4" />
                Man of the Match &amp; Publish Final Result
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  value={motmPlayerId}
                  onChange={(e) => setMotmPlayerId(e.target.value)}
                  className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
                >
                  <option value="">Select Man of the Match...</option>
                  {[...activeBatRoster, ...activeBowlRoster].map((p) => (
                    <option key={p.playerId} value={p.playerId} className="bg-[#081426]">
                      {p.fullName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Highlight (e.g. 42* & 2/8)"
                  value={motmPerf}
                  onChange={(e) => setMotmPerf(e.target.value)}
                  className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
                />
              </div>
              <button
                type="button"
                id="pro-finalize-match-btn"
                onClick={handleFinalizeMatch}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1E6B3A] px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0] hover:bg-[#258247]"
              >
                <Save className="h-4 w-4" />
                Finalize &amp; Update Standings / MVP
              </button>
            </div>
          )}

          {/* Live Commentary Feed */}
          <div className="glass-card rounded-2xl p-4">
            <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-[0.1em] text-[#D4A017]">
              Live Ball-by-Ball Commentary
            </h3>
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1 text-xs">
              {activeComputed.commentaryFeed.slice(0, 18).map((ev) => (
                <div
                  key={`c-${ev.id}`}
                  className="rounded-lg border border-[#FAF7F0]/8 bg-[#081426]/65 px-3 py-2 text-[#FAF7F0]/85"
                >
                  {ev.commentary}
                </div>
              ))}
              {activeComputed.commentaryFeed.length === 0 && (
                <p className="text-[#FAF7F0]/45">Commentary generates automatically on every delivery.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* EXTRA MODAL */}
      {extraModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030914]/80 p-4 backdrop-blur-sm">
          <div className="glass-card-elevated w-full max-w-sm space-y-4 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold uppercase text-[#F2C14E]">
                Record {extraModal === "noball" ? "No Ball" : extraModal === "legbye" ? "Leg Bye" : extraModal}
              </h3>
              <button type="button" onClick={() => setExtraModal(null)} className="text-[#FAF7F0]/60">
                <X className="h-4 w-4" />
              </button>
            </div>
            {extraModal === "noball" ? (
              <label className="block text-xs text-[#FAF7F0]/75">
                Bat Runs off the No Ball (+1 NB penalty auto-added):
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={noBallBatRuns}
                  onChange={(e) => setNoBallBatRuns(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-sm text-[#FAF7F0]"
                />
              </label>
            ) : (
              <label className="block text-xs text-[#FAF7F0]/75">
                Total Extra Runs ({extraModal === "wide" ? "no legal ball consumed" : "consumes legal ball"}):
                <input
                  type="number"
                  min={1}
                  max={7}
                  value={extraRunsInput}
                  onChange={(e) => setExtraRunsInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-sm text-[#FAF7F0]"
                />
              </label>
            )}
            <button
              type="button"
              onClick={handleConfirmExtra}
              className="w-full cursor-pointer rounded-xl bg-[#D4A017] py-2.5 font-display text-sm font-bold uppercase text-[#081426]"
            >
              Confirm {extraModal}
            </button>
          </div>
        </div>
      )}

      {/* WICKET MODAL */}
      {showWicketModal && activeComputed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030914]/80 p-4 backdrop-blur-sm">
          <div className="glass-card-elevated w-full max-w-md space-y-4 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold uppercase text-[#FF6B72]">
                Wicket Details
              </h3>
              <button type="button" onClick={() => setShowWicketModal(false)} className="text-[#FAF7F0]/60">
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block text-xs text-[#FAF7F0]/75">
              Dismissal Type
              <select
                value={wDismissal}
                onChange={(e) => setWDismissal(e.target.value as DismissalType)}
                className="mt-1 w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
              >
                {DISMISSAL_TYPES.map((d) => (
                  <option key={d} value={d} className="bg-[#081426]">
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs text-[#FAF7F0]/75">
              Batter Out
              <select
                value={wOutBatterId}
                onChange={(e) => setWOutBatterId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
              >
                <option value={activeComputed.currentStrikerId} className="bg-[#081426]">
                  {activeComputed.batters.find((b) => b.playerId === activeComputed.currentStrikerId)?.name} (Striker)
                </option>
                <option value={activeComputed.currentNonStrikerId} className="bg-[#081426]">
                  {activeComputed.batters.find((b) => b.playerId === activeComputed.currentNonStrikerId)?.name} (Non-Striker)
                </option>
              </select>
            </label>
            {(wDismissal === "Caught" || wDismissal === "Run Out" || wDismissal === "Stumped") && (
              <label className="block text-xs text-[#FAF7F0]/75">
                Fielder / Wicketkeeper (credits fielding MVP pts)
                <select
                  value={wFielderId}
                  onChange={(e) => setWFielderId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
                >
                  <option value="">None / Self</option>
                  {activeBowlRoster.map((p) => (
                    <option key={p.playerId} value={p.playerId} className="bg-[#081426]">
                      {p.fullName}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {activeComputed.wickets + 1 < 10 && (
              <label className="block text-xs text-[#FAF7F0]/75">
                Next Incoming Batter
                <select
                  value={wNextBatterId}
                  onChange={(e) => setWNextBatterId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs text-[#FAF7F0]"
                >
                  <option value="">Select later...</option>
                  {activeBatRoster.map((p) => (
                    <option key={p.playerId} value={p.playerId} className="bg-[#081426]">
                      {p.fullName}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="button"
              onClick={handleConfirmWicket}
              className="w-full cursor-pointer rounded-xl bg-[#C81D25] py-2.5 font-display text-sm font-bold uppercase text-[#FAF7F0]"
            >
              Confirm Wicket
            </button>
          </div>
        </div>
      )}

      {/* EDIT PREVIOUS OVER MODAL */}
      {showEditOverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030914]/80 p-4 backdrop-blur-sm">
          <div className="glass-card-elevated max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold uppercase text-[#F2C14E]">
                Edit Current / Previous Over
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowEditOverModal(false);
                  setEditingBall(null);
                }}
                className="text-[#FAF7F0]/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {editableBalls.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#FAF7F0]/10 bg-[#081426]/75 px-3 py-2 text-xs"
                >
                  <span className="truncate text-[#FAF7F0]/85">
                    <strong className="text-[#F2C14E]">{ev.overLabel}</strong>: {ev.ballChip}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBall(ev);
                      setEditType(ev.type);
                      setEditRuns(
                        ev.type === "run" || ev.type === "noball"
                          ? String(ev.batRuns)
                          : String(ev.extraRuns)
                      );
                    }}
                    className="cursor-pointer rounded bg-[#D4A017]/20 px-2.5 py-1 font-display text-[10px] font-bold uppercase text-[#F2C14E]"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>

            {editingBall && (
              <div className="space-y-2.5 border-t border-[#FAF7F0]/12 pt-3">
                <p className="text-xs font-bold text-[#F2C14E]">
                  Editing Ball {editingBall.overLabel}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as BallEventType)}
                    className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-2 text-xs text-[#FAF7F0]"
                  >
                    <option value="run">Run</option>
                    <option value="wide">Wide</option>
                    <option value="noball">No Ball</option>
                    <option value="bye">Bye</option>
                    <option value="legbye">Leg Bye</option>
                    <option value="wicket">Wicket</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    max={7}
                    value={editRuns}
                    onChange={(e) => setEditRuns(e.target.value)}
                    className="rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-2.5 py-2 text-xs text-[#FAF7F0]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveEditedBall}
                  className="w-full cursor-pointer rounded-xl bg-[#1E6B3A] py-2 font-display text-xs font-bold uppercase text-[#FAF7F0]"
                >
                  Apply &amp; Recalculate Innings
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
