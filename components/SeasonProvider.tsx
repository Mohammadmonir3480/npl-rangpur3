"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_SEASON_ID,
  SEASON_REGISTRY,
  getTournamentData,
} from "@/lib/seasons";
import { computeStandings } from "@/lib/standings";
import { migrateTournamentToCentralPlayers } from "@/lib/playerRegistry";
import {
  loadBackupSnapshots,
  saveBackupSnapshot,
} from "@/lib/backupService";
import {
  isFirebaseConfigured,
  saveSeasonToCloud,
  subscribeSeasonFromCloud,
} from "@/lib/dataService";
import { DICTIONARY, type Dictionary, type Lang } from "@/lib/i18n";
import type {
  AdminRole,
  BackupSnapshot,
  CentralPlayer,
  LiveMatchState,
  MvpWeights,
} from "@/types/cricket";
import type {
  Match,
  SeasonRegistryEntry,
  StandingRow,
  TournamentData,
} from "@/types/tournament";

const STORAGE_LANG_KEY = "npl_lang";
const STORAGE_REGISTRY_KEY = "npl_season_registry_v1";
const storageDataKey = (seasonId: string) => `npl_custom_data_${seasonId}`;

interface SeasonContextValue {
  seasonId: string;
  setSeasonId: (id: string) => void;
  seasons: SeasonRegistryEntry[];
  data: TournamentData;
  standings: StandingRow[];
  lang: Lang;
  t: Dictionary;
  toggleLang: () => void;
  hasCustomEdits: boolean;
  cloudConfigured: boolean;
  cloudSynced: boolean;
  cloudMessage: string | null;
  backups: BackupSnapshot[];
  activeLiveMatch: LiveMatchState | null;
  updateMatch: (updatedMatch: Match, actorRole?: AdminRole | "system") => void;
  saveLiveMatchState: (state: LiveMatchState) => void;
  clearLiveMatchState: (matchId: string) => void;
  updateMvpWeights: (weights: MvpWeights) => void;
  upsertCentralPlayer: (player: CentralPlayer, actorRole?: AdminRole | "system") => void;
  deleteCentralPlayer: (playerId: string, actorRole?: AdminRole | "system") => void;
  replaceSeasonData: (nextData: TournamentData, reason?: string, actorRole?: AdminRole | "system") => void;
  restoreSnapshot: (snapshotId: string) => boolean;
  resetSeasonData: () => void;
  seedCloudFromJson: () => Promise<{ ok: boolean; error?: string }>;
  archiveCurrentSeasonAndInitNext: (opts: {
    championTeamId?: string;
    runnerUpTeamId?: string;
    notes?: string;
  }) => { ok: boolean; newSeasonId: string };
  unarchiveSeason: (targetSeasonId: string) => void;
  getSeasonSnapshot: (targetSeasonId: string) => TournamentData | null;
  upcomingSeasonNotice: string | null;
  dismissNotice: () => void;
}

const SeasonContext = createContext<SeasonContextValue | null>(null);

export function SeasonProvider({ children }: { children: React.ReactNode }) {
  const [seasonId, setSeasonIdState] = useState<string>(DEFAULT_SEASON_ID);
  const [seasonRegistry, setSeasonRegistry] =
    useState<SeasonRegistryEntry[]>(SEASON_REGISTRY);
  const [lang, setLang] = useState<Lang>("en");
  const [customDataMap, setCustomDataMap] = useState<
    Record<string, TournamentData>
  >({});
  const [backupsMap, setBackupsMap] = useState<Record<string, BackupSnapshot[]>>({});
  const [cloudSynced, setCloudSynced] = useState<boolean>(false);
  const [cloudMessage, setCloudMessage] = useState<string | null>(null);
  const [upcomingSeasonNotice, setUpcomingSeasonNotice] = useState<
    string | null
  >(null);

  const cloudConfigured = isFirebaseConfigured();

  // Hydrate saved language, custom season registry, custom edits, and rolling snapshots
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedLang = window.localStorage.getItem(STORAGE_LANG_KEY);
        if (savedLang === "en" || savedLang === "bn") {
          setLang(savedLang);
        }

        let activeRegistry = SEASON_REGISTRY;
        const savedRegRaw = window.localStorage.getItem(STORAGE_REGISTRY_KEY);
        if (savedRegRaw) {
          const parsedReg = JSON.parse(savedRegRaw) as SeasonRegistryEntry[];
          if (Array.isArray(parsedReg) && parsedReg.length > 0) {
            activeRegistry = parsedReg;
            setSeasonRegistry(parsedReg);
          }
        }

        const loadedMap: Record<string, TournamentData> = {};
        for (const entry of activeRegistry) {
          const raw = window.localStorage.getItem(storageDataKey(entry.id));
          if (raw) {
            const parsed = JSON.parse(raw) as TournamentData;
            if (parsed && Array.isArray(parsed.teams) && Array.isArray(parsed.matches)) {
              loadedMap[entry.id] = migrateTournamentToCentralPlayers(parsed);
            }
          }
        }
        if (Object.keys(loadedMap).length > 0) {
          setCustomDataMap((prev) => ({ ...prev, ...loadedMap }));
        }

        const snaps = loadBackupSnapshots(DEFAULT_SEASON_ID);
        setBackupsMap((prev) => ({ ...prev, [DEFAULT_SEASON_ID]: snaps }));
      } catch {
        // Ignore storage access errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Optional real-time Firestore listener when NEXT_PUBLIC_FIREBASE_* vars are set
  useEffect(() => {
    if (!cloudConfigured) return;
    const unsub = subscribeSeasonFromCloud(seasonId, (remoteData) => {
      const migrated = migrateTournamentToCentralPlayers(remoteData);
      setCustomDataMap((prev) => ({ ...prev, [seasonId]: migrated }));
      setCloudSynced(true);
      try {
        window.localStorage.setItem(
          storageDataKey(seasonId),
          JSON.stringify(migrated)
        );
      } catch {
        // Ignore storage errors
      }
    });
    return () => {
      if (unsub) unsub();
    };
  }, [cloudConfigured, seasonId]);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Lang = prev === "en" ? "bn" : "en";
      try {
        window.localStorage.setItem(STORAGE_LANG_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const setSeasonId = useCallback(
    (nextId: string) => {
      const entry = seasonRegistry.find((s) => s.id === nextId);
      if (!entry) return;
      if (!entry.available && !customDataMap[nextId]) {
        setUpcomingSeasonNotice(
          `${entry.label.replace(" — Upcoming", "")} archive slot is ready. Archive Season 4 in /archive to initialize it.`
        );
        return;
      }
      setUpcomingSeasonNotice(null);
      setSeasonIdState(nextId);
    },
    [seasonRegistry, customDataMap]
  );

  const persistData = useCallback(
    (
      sid: string,
      nextData: TournamentData,
      backupReason: string,
      actorRole: AdminRole | "system" = "system",
      matchSummary?: string
    ) => {
      const current =
        customDataMap[sid] ?? migrateTournamentToCentralPlayers(getTournamentData(sid));
      // Automatic timestamped snapshot BEFORE every save (keeps last 10)
      const nextSnaps = saveBackupSnapshot(
        sid,
        current,
        backupReason,
        actorRole,
        matchSummary
      );
      setBackupsMap((prev) => ({ ...prev, [sid]: nextSnaps }));

      const migrated = migrateTournamentToCentralPlayers(nextData);
      setCustomDataMap((prev) => ({ ...prev, [sid]: migrated }));
      try {
        window.localStorage.setItem(storageDataKey(sid), JSON.stringify(migrated));
      } catch {
        // Ignore storage errors
      }
      if (cloudConfigured) {
        void saveSeasonToCloud(sid, migrated).then((res) => {
          if (res.ok) {
            setCloudSynced(true);
            setCloudMessage("Synced live to Firebase Firestore.");
          } else {
            setCloudMessage(res.error ?? "Cloud sync failed; saved locally.");
          }
        });
      }
    },
    [cloudConfigured, customDataMap]
  );

  const updateMatch = useCallback(
    (updatedMatch: Match, actorRole: AdminRole | "system" = "live_scorer") => {
      const base =
        customDataMap[seasonId] ??
        migrateTournamentToCentralPlayers(getTournamentData(seasonId));
      const exists = base.matches.some((m) => m.id === updatedMatch.id);
      const nextMatches = exists
        ? base.matches.map((m) => (m.id === updatedMatch.id ? updatedMatch : m))
        : [...base.matches, updatedMatch];
      persistData(
        seasonId,
        { ...base, matches: nextMatches },
        `Before saving Match ${String(updatedMatch.matchNumber).padStart(2, "0")}`,
        actorRole,
        updatedMatch.resultSummary
      );
    },
    [customDataMap, persistData, seasonId]
  );

  const upsertCentralPlayer = useCallback(
    (player: CentralPlayer, actorRole: AdminRole | "system" = "super_admin") => {
      const base =
        customDataMap[seasonId] ??
        migrateTournamentToCentralPlayers(getTournamentData(seasonId));
      const currentPlayers = base.players ?? [];
      const exists = currentPlayers.some((p) => p.playerId === player.playerId);

      // If marked captain, clear isCaptain on other players in the SAME team
      let nextPlayers = exists
        ? currentPlayers.map((p) => (p.playerId === player.playerId ? player : p))
        : [...currentPlayers, player];

      if (player.isCaptain) {
        nextPlayers = nextPlayers.map((p) =>
          p.teamId === player.teamId && p.playerId !== player.playerId
            ? { ...p, isCaptain: false }
            : p
        );
      }

      persistData(
        seasonId,
        { ...base, players: nextPlayers },
        exists
          ? `Before editing player ${player.fullName}`
          : `Before adding player ${player.fullName}`,
        actorRole
      );
    },
    [customDataMap, persistData, seasonId]
  );

  const deleteCentralPlayer = useCallback(
    (playerId: string, actorRole: AdminRole | "system" = "super_admin") => {
      const base =
        customDataMap[seasonId] ??
        migrateTournamentToCentralPlayers(getTournamentData(seasonId));
      const target = (base.players ?? []).find((p) => p.playerId === playerId);
      if (!target) return;
      // Do NOT delete historical match references — only remove from active squad registry
      const nextPlayers = (base.players ?? []).filter(
        (p) => p.playerId !== playerId
      );
      persistData(
        seasonId,
        { ...base, players: nextPlayers },
        `Before removing player ${target.fullName}`,
        actorRole
      );
    },
    [customDataMap, persistData, seasonId]
  );

  const replaceSeasonData = useCallback(
    (
      nextData: TournamentData,
      reason: string = "Before JSON restore/import",
      actorRole: AdminRole | "system" = "super_admin"
    ) => {
      persistData(seasonId, nextData, reason, actorRole);
    },
    [persistData, seasonId]
  );

  const restoreSnapshot = useCallback(
    (snapshotId: string): boolean => {
      const list = backupsMap[seasonId] ?? [];
      const found = list.find((s) => s.id === snapshotId);
      if (!found) return false;
      persistData(
        seasonId,
        found.data,
        `Before rollback to ${new Date(found.createdAt).toLocaleString()}`,
        "super_admin"
      );
      return true;
    },
    [backupsMap, persistData, seasonId]
  );

  const resetSeasonData = useCallback(() => {
    const current =
      customDataMap[seasonId] ??
      migrateTournamentToCentralPlayers(getTournamentData(seasonId));
    const nextSnaps = saveBackupSnapshot(
      seasonId,
      current,
      "Before Reset to Default Season 4 JSON",
      "super_admin"
    );
    setBackupsMap((prev) => ({ ...prev, [seasonId]: nextSnaps }));
    setCustomDataMap((prev) => {
      const copy = { ...prev };
      delete copy[seasonId];
      return copy;
    });
    setCloudMessage(null);
    try {
      window.localStorage.removeItem(storageDataKey(seasonId));
    } catch {
      // Ignore storage errors
    }
  }, [customDataMap, seasonId]);

  const seedCloudFromJson = useCallback(async () => {
    const baseData = migrateTournamentToCentralPlayers(getTournamentData(seasonId));
    const res = await saveSeasonToCloud(seasonId, baseData);
    if (res.ok) {
      setCloudSynced(true);
      setCustomDataMap((prev) => ({ ...prev, [seasonId]: baseData }));
      setCloudMessage("Seeded Firestore directly from npl_season4_data.json.");
    }
    return res;
  }, [seasonId]);

  const saveLiveMatchState = useCallback(
    (state: LiveMatchState) => {
      const base =
        customDataMap[seasonId] ??
        migrateTournamentToCentralPlayers(getTournamentData(seasonId));
      const nextLive = { ...(base.liveMatches ?? {}), [state.matchId]: state };
      const nextMatches = base.matches.map((m) =>
        m.id === state.matchId && state.status === "live"
          ? { ...m, status: "live" as const }
          : m
      );
      const nextData: TournamentData = {
        ...base,
        matches: nextMatches,
        liveMatches: nextLive,
      };
      setCustomDataMap((prev) => ({ ...prev, [seasonId]: nextData }));
      try {
        window.localStorage.setItem(
          storageDataKey(seasonId),
          JSON.stringify(nextData)
        );
      } catch {
        // Ignore storage errors
      }
      if (cloudConfigured) {
        void saveSeasonToCloud(seasonId, nextData).then((res) => {
          if (res.ok) setCloudSynced(true);
        });
      }
    },
    [cloudConfigured, customDataMap, seasonId]
  );

  const clearLiveMatchState = useCallback(
    (matchId: string) => {
      const base =
        customDataMap[seasonId] ??
        migrateTournamentToCentralPlayers(getTournamentData(seasonId));
      const nextLive = { ...(base.liveMatches ?? {}) };
      delete nextLive[matchId];
      const nextMatches = base.matches.map((m) =>
        m.id === matchId && m.status === "live"
          ? { ...m, status: "upcoming" as const }
          : m
      );
      const nextData: TournamentData = {
        ...base,
        matches: nextMatches,
        liveMatches: nextLive,
      };
      setCustomDataMap((prev) => ({ ...prev, [seasonId]: nextData }));
      try {
        window.localStorage.setItem(
          storageDataKey(seasonId),
          JSON.stringify(nextData)
        );
      } catch {
        // Ignore storage errors
      }
      if (cloudConfigured) {
        void saveSeasonToCloud(seasonId, nextData);
      }
    },
    [cloudConfigured, customDataMap, seasonId]
  );

  const updateMvpWeights = useCallback(
    (weights: MvpWeights) => {
      const base =
        customDataMap[seasonId] ??
        migrateTournamentToCentralPlayers(getTournamentData(seasonId));
      persistData(
        seasonId,
        {
          ...base,
          season: {
            ...base.season,
            mvpWeights: weights,
          },
        },
        "Before updating MVP ranking weights",
        "super_admin"
      );
    },
    [customDataMap, persistData, seasonId]
  );

  const archiveCurrentSeasonAndInitNext = useCallback(
    (opts: { championTeamId?: string; runnerUpTeamId?: string; notes?: string }) => {
      const current =
        customDataMap[seasonId] ??
        migrateTournamentToCentralPlayers(getTournamentData(seasonId));
      const nextNum = current.season.number + 1;
      const nextYear = current.season.year + 1;
      const nextSeasonId = `season-${nextNum}`;

      // Auto-snapshot before archiving
      const nextSnaps = saveBackupSnapshot(
        seasonId,
        current,
        `Before archiving ${current.season.label} and initializing Season ${nextNum}`,
        "super_admin"
      );
      setBackupsMap((prev) => ({ ...prev, [seasonId]: nextSnaps }));

      const archivedData: TournamentData = {
        ...current,
        season: {
          ...current.season,
          status: "completed",
          championTeamId: opts.championTeamId ?? current.season.championTeamId,
          runnerUpTeamId: opts.runnerUpTeamId ?? current.season.runnerUpTeamId,
          archivedAt: new Date().toISOString(),
          archiveNotes: opts.notes,
        },
      };

      const existingNext = customDataMap[nextSeasonId];
      const nextSeasonData: TournamentData = existingNext ?? {
        schemaVersion: "2.0.0",
        league: current.league,
        season: {
          ...current.season,
          id: nextSeasonId,
          number: nextNum,
          year: nextYear,
          label: `Season ${nextNum} (${nextYear})`,
          status: "active",
          championTeamId: undefined,
          runnerUpTeamId: undefined,
          archivedAt: undefined,
          archiveNotes: undefined,
        },
        teams: current.teams,
        players: current.players,
        matches: [],
        liveMatches: {},
      };

      const updatedReg: SeasonRegistryEntry[] = seasonRegistry.map((s) =>
        s.id === seasonId
          ? { ...s, status: "completed" as const, available: true }
          : s.id === nextSeasonId
          ? {
              ...s,
              label: `Season ${nextNum} (${nextYear})`,
              status: "active" as const,
              available: true,
            }
          : s
      );
      if (!updatedReg.some((s) => s.id === nextSeasonId)) {
        updatedReg.push({
          id: nextSeasonId,
          label: `Season ${nextNum} (${nextYear})`,
          year: nextYear,
          status: "active",
          available: true,
        });
      }

      setSeasonRegistry(updatedReg);
      setCustomDataMap((prev) => ({
        ...prev,
        [seasonId]: archivedData,
        [nextSeasonId]: nextSeasonData,
      }));
      try {
        window.localStorage.setItem(STORAGE_REGISTRY_KEY, JSON.stringify(updatedReg));
        window.localStorage.setItem(storageDataKey(seasonId), JSON.stringify(archivedData));
        window.localStorage.setItem(storageDataKey(nextSeasonId), JSON.stringify(nextSeasonData));
      } catch {
        // Ignore storage errors
      }
      setUpcomingSeasonNotice(null);
      return { ok: true, newSeasonId: nextSeasonId };
    },
    [customDataMap, seasonId, seasonRegistry]
  );

  const unarchiveSeason = useCallback(
    (targetSeasonId: string) => {
      const current =
        customDataMap[targetSeasonId] ??
        migrateTournamentToCentralPlayers(getTournamentData(targetSeasonId));
      const restored: TournamentData = {
        ...current,
        season: { ...current.season, status: "active", archivedAt: undefined },
      };
      const updatedReg = seasonRegistry.map((s) =>
        s.id === targetSeasonId ? { ...s, status: "active" as const, available: true } : s
      );
      setSeasonRegistry(updatedReg);
      setCustomDataMap((prev) => ({ ...prev, [targetSeasonId]: restored }));
      try {
        window.localStorage.setItem(STORAGE_REGISTRY_KEY, JSON.stringify(updatedReg));
        window.localStorage.setItem(storageDataKey(targetSeasonId), JSON.stringify(restored));
      } catch {
        // Ignore storage errors
      }
    },
    [customDataMap, seasonRegistry]
  );

  const getSeasonSnapshot = useCallback(
    (targetSeasonId: string): TournamentData | null => {
      if (customDataMap[targetSeasonId]) return customDataMap[targetSeasonId];
      const entry = seasonRegistry.find((s) => s.id === targetSeasonId);
      if (!entry || !entry.available) return null;
      return migrateTournamentToCentralPlayers(getTournamentData(targetSeasonId));
    },
    [customDataMap, seasonRegistry]
  );

  const value = useMemo<SeasonContextValue>(() => {
    const raw = customDataMap[seasonId] ?? getTournamentData(seasonId);
    const data = raw.players?.length
      ? raw
      : migrateTournamentToCentralPlayers(raw);
    const standings = computeStandings(data);
    const activeLiveMatch =
      Object.values(data.liveMatches ?? {}).find((lm) => lm.status === "live") ??
      null;
    return {
      seasonId,
      setSeasonId,
      seasons: seasonRegistry,
      data,
      standings,
      lang,
      t: DICTIONARY[lang],
      toggleLang,
      hasCustomEdits: Boolean(customDataMap[seasonId]),
      cloudConfigured,
      cloudSynced,
      cloudMessage,
      backups: backupsMap[seasonId] ?? [],
      activeLiveMatch,
      updateMatch,
      saveLiveMatchState,
      clearLiveMatchState,
      updateMvpWeights,
      upsertCentralPlayer,
      deleteCentralPlayer,
      replaceSeasonData,
      restoreSnapshot,
      resetSeasonData,
      seedCloudFromJson,
      archiveCurrentSeasonAndInitNext,
      unarchiveSeason,
      getSeasonSnapshot,
      upcomingSeasonNotice,
      dismissNotice: () => setUpcomingSeasonNotice(null),
    };
  }, [
    archiveCurrentSeasonAndInitNext,
    backupsMap,
    clearLiveMatchState,
    cloudConfigured,
    cloudMessage,
    cloudSynced,
    customDataMap,
    deleteCentralPlayer,
    getSeasonSnapshot,
    lang,
    resetSeasonData,
    replaceSeasonData,
    restoreSnapshot,
    saveLiveMatchState,
    seasonId,
    seasonRegistry,
    seedCloudFromJson,
    setSeasonId,
    toggleLang,
    unarchiveSeason,
    upcomingSeasonNotice,
    updateMatch,
    updateMvpWeights,
    upsertCentralPlayer,
  ]);

  return (
    <SeasonContext.Provider value={value}>{children}</SeasonContext.Provider>
  );
}

export function useSeason() {
  const ctx = useContext(SeasonContext);
  if (!ctx) {
    throw new Error("useSeason must be used inside a SeasonProvider");
  }
  return ctx;
}
