# Digital Asset Links Directory (`.well-known`)

Place your real **`assetlinks.json`** file in this folder **after** generating your Android signing keystore (upload key / Google Play App Signing SHA-256 fingerprint).

Do **not** commit placeholder or fake fingerprints here.

Expected file path once ready:
`public/.well-known/assetlinks.json`

Live verification URL after Vercel deployment:
`https://npl-rangpur3.vercel.app/.well-known/assetlinks.json`

See [`ASSETLINKS_TEMPLATE.md`](../../ASSETLINKS_TEMPLATE.md) for the exact JSON structure and `curl` verification command.
