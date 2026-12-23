# Admin Security, Roles & Live Cloud Sync Setup

The **NPL (Rangpur-3)** platform supports **zero-data-loss local operation out of the box** plus optional **role-based authentication** and **real-time Firebase Firestore sync** on Vercel (`npl-rangpur3.vercel.app`).

---

## 1. Admin Authentication & Roles (`super_admin` vs `live_scorer`)

Two permission tiers are supported inside `/admin`:
- **`live_scorer`:** Access to **Live Ball-by-Ball Scorer** and **Edit Match** (with automated scorecard validation & audit warnings).
- **`super_admin`:** Full access — everything above plus **Squads CRUD** (add/edit players, jersey numbers, roles, styles, captain badges) and **Backup & Restore** (10-snapshot rollback, Export/Import JSON, Seed DB).

### Option A — Quick Password Auth (Recommended for Vercel, 1 min)
Add these Environment Variables in **Vercel → Settings → Environment Variables** (or `.env.local` locally) and **Redeploy**:
```env
ADMIN_SUPER_PASSWORD=your-strong-super-admin-password
ADMIN_SCORER_PASSWORD=your-scorer-only-password
ADMIN_SESSION_SECRET=any-long-random-string-for-hmac-signing
```
Signing in issues a signed `HttpOnly`, `SameSite=Lax` cookie valid for 12 hours. Passwords are verified server-side using timing-safe comparison (`crypto.timingSafeEqual`).

### Option B — Firebase Auth (Email / Password, 2 min)
1. In **Firebase Console → Build → Authentication → Sign-in method**, enable **Email/Password**.
2. Create user accounts for your super admin and live scorer emails.
3. Add the Firebase Web App env vars below **plus**:
```env
NEXT_PUBLIC_SUPER_ADMIN_EMAILS=you@example.com,organizer@example.com
```
Any other authenticated Firebase user automatically receives the `live_scorer` role.

---

## 2. Live Cloud Sync via Firebase Firestore (3 min)
1. Open [console.firebase.google.com](https://console.firebase.google.com) → **Add project** (`npl-rangpur3`).
2. **Build → Firestore Database → Create database** (pick `asia-south1` Mumbai or `asia-southeast1` Singapore).
3. **Project Settings → General → Your apps → Web (`</>`)** → copy the 6 config keys into Vercel Environment Variables:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
   NEXT_PUBLIC_FIREBASE_APP_ID=
   ```
4. Redeploy Vercel, sign in as `super_admin` at `/admin → Backup`, and click **Seed DB from JSON** once to push the verified Season 4 (`schemaVersion: 2.0.0`, 45 central `players[]`, Matches 1–16) dataset into `npl_tournaments/season-4`.

### Recommended Firestore Security Rules
```txt
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /npl_tournaments/{seasonId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

---

## 3. Zero-Data-Loss Backup & Restore
- **Automatic Snapshots:** Every match save, player edit, or JSON import automatically captures a timestamped snapshot before writing (rolling history of last **10 snapshots** with 1-click **Rollback**).
- **Manual Export / Import:** Use **Export Full Backup** to save a dated JSON file (`npl_season-4_backup_YYYY-MM-DD.json`). **Import / Restore JSON** runs strict schema validation before replacing anything.
