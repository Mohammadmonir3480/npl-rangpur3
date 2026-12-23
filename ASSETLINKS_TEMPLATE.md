# Android TWA Digital Asset Links Setup (`assetlinks.json`)

Once you generate your Android release signing keystore (Phase C), create **`public/.well-known/assetlinks.json`** in this repo with your **real** package name and SHA-256 fingerprint(s):

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.nourish.nplrangpur3",
      "sha256_cert_fingerprints": [
        "AA:BB:CC:...:YOUR_UPLOAD_KEY_SHA256",
        "11:22:33:...:YOUR_PLAY_APP_SIGNING_SHA256_IF_PUBLISHED"
      ]
    }
  }
]
```

## Notes
- `vercel.json` is already configured to serve `/.well-known/assetlinks.json` with `Content-Type: application/json; charset=utf-8`.
- `public/sw.js` (`v7`) already bypasses `/.well-known/*` so verification checks are never intercepted by cache.
- Do **not** commit placeholder fingerprints — wait until your keystore is created.
- After deploying to Vercel, verify:
  ```bash
  curl -i https://npl-rangpur3.vercel.app/.well-known/assetlinks.json
  ```
  It must return `HTTP 200` and valid JSON before testing the signed Android TWA APK/AAB.
