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

- covers, artist images, genres, release years: they came from the Spotify Web API, which a static site without a server can't use (development mode is limited to the app owner plus five users). `track_metadata` and the image and genre columns stay empty; the UI hides what depends on them.
- the lab (audio map): the README shows it from the private version; the public one is next, with an open reference catalog built from AcousticBrainz (CC0) data.

## deploy

`.github/workflows/pages.yml` builds on every push to `main` with `PAGES_BASE_PATH=/<repo>` and publishes `out/` to GitHub Pages (Settings, Pages, Source: GitHub Actions).
