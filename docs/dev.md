# dev notes

## run it

No API keys or accounts: the site is static and everything runs in the browser.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in out/
```

`scripts/copy-duckdb.mjs` runs before both and copies the DuckDB-WASM engine from `node_modules` into `public/duckdb/`, so the site serves it itself and never asks a CDN.

## how the data flows

| step | file | what happens |
|---|---|---|
| upload | `src/components/DataGate.tsx` | welcome screen: drop the zip, or generate the sample history |
| parse | `src/lib/data/parse.ts` | unzips with fflate, reads `Streaming_History_Audio_*.json`, keeps 8 fields, drops podcasts and audiobooks, converts UTC to the browser's time zone, removes duplicates |
| store | `src/lib/data/store.ts` | keeps the parsed columns in IndexedDB; "delete" in the top bar removes them |
| query | `src/lib/db.ts` | starts DuckDB-WASM in a worker, builds `streams`, `artists`, `albums`, `track_metadata`; extension autoloading is off |
| answer | `src/lib/local-api/` | the former Next.js API routes, unchanged SQL, called through `apiFetch("/api/…")` instead of `fetch` |

Detail pages are `/track?id=`, `/artist?name=`, `/album?id=`, so every page can be prerendered.

## not in this version

My own version signs in to Spotify. Through the Spotify Web API it shows covers and artist images, fills in genres and release years, and has a player that starts a song on one of your devices and shows what is playing. A public site can't offer that:

- since 8 December 2026 an app in development mode allows its owner plus five users, and the owner needs Spotify Premium
- the batch endpoints that fetched covers and artists for many songs in one request are gone, so a history of thousands of songs means thousands of single requests
- the player remote-controls Spotify Connect, which works only for Premium accounts

So here `track_metadata` and the image and genre columns stay empty, and the UI hides what depends on them.

If you clone it and have Premium, you could register your own app in the Spotify developer dashboard and sign in with your own client ID; for one person those limits hardly matter. This version doesn't contain that code yet. Bringing your own client ID (sign-in, player, covers) is planned, not built.

The lab (audio map) is also missing: the README shows it from the private version. The public one is next, with an open reference catalog built from AcousticBrainz (CC0) data.

## deploy

`.github/workflows/pages.yml` builds on every push to `main` with `PAGES_BASE_PATH=/<repo>` and publishes `out/` to GitHub Pages (Settings, Pages, Source: GitHub Actions).
