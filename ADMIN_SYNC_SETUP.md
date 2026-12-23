# Live Cloud Sync Setup (3-Minute Free Firebase Firestore Guide)

By default, the NPL Rangpur-3 app works **out of the box** using the verified dataset in `data/npl_season4_data.json` plus automatic `localStorage` persistence for edits made in `/admin`.

To make every match update saved from `/admin` appear **instantly on every user's phone** on `npl-rangpur3.vercel.app`, connect a free **Firebase Firestore** database:

## Step 1: Create a Free Firebase Project (1 min)
1. Go to [console.firebase.google.com](https://console.firebase.google.com) and click **Add project** (e.g., `npl-rangpur3`).
2. Skip Google Analytics (optional) and click **Create project**.
3. Open **Build → Firestore Database → Create database**, choose **Start in production mode** (or test mode temporarily), and pick the closest region (e.g., `asia-south1` Mumbai or `asia-southeast1` Singapore).

## Step 2: Copy Your Web App Config (1 min)
1. Click the gear icon → **Project settings → General → Your apps → Web (`</>`)**.
2. Register the app name (`npl-web`) and copy the 6 config values:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`

## Step 3: Add Environment Variables to Vercel & Seed Data (1 min)
1. In your Vercel project (`npl-rangpur3`) → **Settings → Environment Variables**, paste all 6 variables and **Redeploy**.
2. Open `/admin → Data & Backup` on the live site. The badge will show **Firebase Cloud Live Sync Active**.
3. Click **Seed DB from JSON** once to push the verified Season 4 dataset (`data/npl_season4_data.json`) into Firestore collection `npl_tournaments/season-4`.

## Firestore Rules Tip
For public read and admin-only writes later, configure Firestore Security Rules (or enable Firebase Auth for your scorer email):
```txt
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /npl_tournaments/{seasonId} {
      allow read: if true;
      allow write: if request.auth != null; // Or restrict to your admin UID/email
    }
  }
}
```
> During a single match day without Auth configured yet, only enable open write temporarily while entering scores, then lock write rules back down after saving.

## Fallback & Export
If Firebase variables are absent or the ground has poor internet, `/admin` keeps working locally in `localStorage`, and **Export JSON** downloads a clean updated `npl_season4_data.json` you can commit straight back to GitHub.
