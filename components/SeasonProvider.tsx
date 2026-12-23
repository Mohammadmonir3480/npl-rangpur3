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
  upcomingSeasonNotice: string | null;
  dismissNotice: () => void;
}

const SeasonContext = createContext<SeasonContextValue | null>(null);

export function SeasonProvider({ children }: { children: React.ReactNode }) {
  const [seasonId, setSeasonIdState] = useState<string>(DEFAULT_SEASON_ID);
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

  // Hydrate saved language, custom edits (auto-migrated to v2 playerId schema), and rolling snapshots
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedLang = window.localStorage.getItem(STORAGE_LANG_KEY);
        if (savedLang === "en" || savedLang === "bn") {
          setLang(savedLang);
        }
        const raw = window.localStorage.getItem(storageDataKey(DEFAULT_SEASON_ID));
        if (raw) {
          const parsed = JSON.parse(raw) as TournamentData;
          if (parsed && Array.isArray(parsed.teams) && Array.isArray(parsed.matches)) {
            const migrated = migrateTournamentToCentralPlayers(parsed);
            setCustomDataMap((prev) => ({
              ...prev,
              [DEFAULT_SEASON_ID]: migrated,
            }));
          }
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

  const setSeasonId = useCallback((nextId: string) => {
    const entry = SEASON_REGISTRY.find((s) => s.id === nextId);
    if (!entry) return;
    if (!entry.available) {
      setUpcomingSeasonNotice(
        `${entry.label.replace(" — Upcoming", "")} archive slot is ready. Showing active Season 4 (2026) data.`
      );
      return;
    }
    setUpcomingSeasonNotice(null);
    setSeasonIdState(nextId);
  }, []);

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
      seasons: SEASON_REGISTRY,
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
      upcomingSeasonNotice,
      dismissNotice: () => setUpcomingSeasonNotice(null),
    };
  }, [
    backupsMap,
    clearLiveMatchState,
    cloudConfigured,
    cloudMessage,
    cloudSynced,
    customDataMap,
    deleteCentralPlayer,
    lang,
    resetSeasonData,
    replaceSeasonData,
    restoreSnapshot,
    saveLiveMatchState,
    seasonId,
    seedCloudFromJson,
    setSeasonId,
    toggleLang,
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
