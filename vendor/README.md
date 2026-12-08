# Vendored Spicy Lyrics SDK

This folder holds the official Spicy Lyrics client SDK global build used by the
extension. It is **not committed** to the public source repository.

- **File:** `sdk.global.js`
- **Source:** <https://cdn.spicylyrics.org/sdk.global.js>
- **Downloaded:** 2026-12-07
- **Size:** 7,202 bytes
- **SHA-256:** `c4413f49ce96d2877898634d0d264a31b31f4684d5f1cb5b53bcc986ab140648`
- **Licence:** Spicy Lyrics Client SDK License; the full text ships in
  [`../THIRD-PARTY-NOTICES.txt`](../THIRD-PARTY-NOTICES.txt).

The licence allows a browser extension to include the unchanged global build in
its own package, but does not allow keeping that copy in a public source
repository. The file is therefore gitignored and must be fetched locally before
loading the unpacked extension or packaging a release:

```sh
node scripts/fetch-spicy-sdk.mjs
```

Re-download it for every release. The SDK does not update itself, and Spicy may
retire older builds with `sdk_outdated`.
