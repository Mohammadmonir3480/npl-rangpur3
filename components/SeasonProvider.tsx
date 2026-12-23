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
import {
  isFirebaseConfigured,
  saveSeasonToCloud,
  subscribeSeasonFromCloud,
} from "@/lib/dataService";
import { DICTIONARY, type Dictionary, type Lang } from "@/lib/i18n";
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
  updateMatch: (updatedMatch: Match) => void;
  replaceSeasonData: (nextData: TournamentData) => void;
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
  const [cloudSynced, setCloudSynced] = useState<boolean>(false);
  const [cloudMessage, setCloudMessage] = useState<string | null>(null);
  const [upcomingSeasonNotice, setUpcomingSeasonNotice] = useState<
    string | null
  >(null);

  const cloudConfigured = isFirebaseConfigured();

  // Hydrate saved language and localStorage edits after mount (avoids SSR mismatch)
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
            setCustomDataMap((prev) => ({
              ...prev,
              [DEFAULT_SEASON_ID]: parsed,
            }));
          }
        }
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
      setCustomDataMap((prev) => ({ ...prev, [seasonId]: remoteData }));
      setCloudSynced(true);
      try {
        window.localStorage.setItem(
          storageDataKey(seasonId),
          JSON.stringify(remoteData)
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
    (sid: string, nextData: TournamentData) => {
      setCustomDataMap((prev) => ({ ...prev, [sid]: nextData }));
      try {
        window.localStorage.setItem(storageDataKey(sid), JSON.stringify(nextData));
      } catch {
        // Ignore storage errors
      }
      if (cloudConfigured) {
        void saveSeasonToCloud(sid, nextData).then((res) => {
          if (res.ok) {
            setCloudSynced(true);
            setCloudMessage("Synced live to Firebase Firestore.");
          } else {
            setCloudMessage(res.error ?? "Cloud sync failed; saved locally.");
          }
        });
      }
    },
    [cloudConfigured]
  );

  const updateMatch = useCallback(
    (updatedMatch: Match) => {
      const base = customDataMap[seasonId] ?? getTournamentData(seasonId);
      const exists = base.matches.some((m) => m.id === updatedMatch.id);
      const nextMatches = exists
        ? base.matches.map((m) => (m.id === updatedMatch.id ? updatedMatch : m))
        : [...base.matches, updatedMatch];
      persistData(seasonId, { ...base, matches: nextMatches });
    },
    [customDataMap, persistData, seasonId]
  );

  const replaceSeasonData = useCallback(
    (nextData: TournamentData) => {
      persistData(seasonId, nextData);
    },
    [persistData, seasonId]
  );

  const resetSeasonData = useCallback(() => {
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
  }, [seasonId]);

  const seedCloudFromJson = useCallback(async () => {
    const baseData = getTournamentData(seasonId);
    const res = await saveSeasonToCloud(seasonId, baseData);
    if (res.ok) {
      setCloudSynced(true);
      setCustomDataMap((prev) => ({ ...prev, [seasonId]: baseData }));
      setCloudMessage("Seeded Firestore directly from npl_season4_data.json.");
    }
    return res;
  }, [seasonId]);

  const value = useMemo<SeasonContextValue>(() => {
    const data = customDataMap[seasonId] ?? getTournamentData(seasonId);
    const standings = computeStandings(data);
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
      updateMatch,
      replaceSeasonData,
      resetSeasonData,
      seedCloudFromJson,
      upcomingSeasonNotice,
      dismissNotice: () => setUpcomingSeasonNotice(null),
    };
  }, [
    cloudConfigured,
    cloudMessage,
    cloudSynced,
    customDataMap,
    lang,
    resetSeasonData,
    replaceSeasonData,
    seasonId,
    seedCloudFromJson,
    setSeasonId,
    toggleLang,
    upcomingSeasonNotice,
    updateMatch,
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
