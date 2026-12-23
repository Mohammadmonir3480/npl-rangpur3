import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  type Firestore,
  type Unsubscribe,
} from "firebase/firestore";
import type { TournamentData } from "@/types/tournament";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;

function getDb(): Firestore | null {
  if (!isFirebaseConfigured()) return null;
  if (!cachedApp) {
    cachedApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!cachedDb) {
    cachedDb = getFirestore(cachedApp);
  }
  return cachedDb;
}

const COLLECTION = "npl_tournaments";

export async function fetchSeasonFromCloud(
  seasonId: string
): Promise<TournamentData | null> {
  const db = getDb();
  if (!db) return null;
  try {
    const snap = await getDoc(doc(db, COLLECTION, seasonId));
    if (!snap.exists()) return null;
    const payload = snap.data() as TournamentData;
    if (!Array.isArray(payload.teams) || !Array.isArray(payload.matches)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function saveSeasonToCloud(
  seasonId: string,
  data: TournamentData
): Promise<{ ok: boolean; error?: string }> {
  const db = getDb();
  if (!db) return { ok: false, error: "Firebase not configured" };
  try {
    // Strip undefined fields so Firestore accepts the payload cleanly
    const sanitized = JSON.parse(JSON.stringify(data)) as TournamentData;
    await setDoc(doc(db, COLLECTION, seasonId), {
      ...sanitized,
      updatedAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save to Firestore",
    };
  }
}

export function subscribeSeasonFromCloud(
  seasonId: string,
  onData: (data: TournamentData) => void
): Unsubscribe | null {
  const db = getDb();
  if (!db) return null;
  try {
    return onSnapshot(
      doc(db, COLLECTION, seasonId),
      (snap) => {
        if (!snap.exists()) return;
        const payload = snap.data() as TournamentData;
        if (Array.isArray(payload.teams) && Array.isArray(payload.matches)) {
          onData(payload);
        }
      },
      () => {
        // Ignore transient offline errors; fallback data stays visible
      }
    );
  } catch {
    return null;
  }
}
