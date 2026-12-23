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
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
} from "firebase/auth";
import type { AdminRole } from "@/types/cricket";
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
let cachedAuth: Auth | null = null;

function ensureApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (!cachedApp) {
    cachedApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return cachedApp;
}

function getDb(): Firestore | null {
  const app = ensureApp();
  if (!app) return null;
  if (!cachedDb) cachedDb = getFirestore(app);
  return cachedDb;
}

function getFirebaseAuth(): Auth | null {
  const app = ensureApp();
  if (!app) return null;
  if (!cachedAuth) cachedAuth = getAuth(app);
  return cachedAuth;
}

export function resolveFirebaseRole(email?: string | null): AdminRole {
  if (!email) return "live_scorer";
  const lower = email.trim().toLowerCase();
  const superList = (process.env.NEXT_PUBLIC_SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (superList.length === 0 || superList.includes(lower)) {
    return "super_admin";
  }
  return "live_scorer";
}

export async function signInAdminFirebase(
  email: string,
  password: string
): Promise<{ ok: boolean; email?: string; role?: AdminRole; error?: string }> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: "Firebase Auth is not configured." };
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return {
      ok: true,
      email: cred.user.email ?? email.trim(),
      role: resolveFirebaseRole(cred.user.email),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Firebase sign-in failed.",
    };
  }
}

export async function signOutAdminFirebase(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  try {
    await signOut(auth);
  } catch {
    // Ignore sign-out errors
  }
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
