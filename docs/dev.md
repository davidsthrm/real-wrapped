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

My own version signs in to Spotify, and it does quite a bit more than this one: covers, artist images, genres and release years from the Spotify Web API, a player that starts a song on one of your devices and shows what is playing, and the lab, where a CLAP audio model places every song by how it sounds. A public site can't offer the Spotify part:

- since 8 December 2026 an app in development mode allows its owner plus five users, and the owner needs Spotify Premium
- the batch endpoints that fetched covers and artists for many songs in one request are gone, so a history of thousands of songs means thousands of single requests
- the player remote-controls Spotify Connect, which works only for Premium accounts

So here `track_metadata` and the image and genre columns stay empty, and the UI hides what depends on them.

If you clone it and have Premium, you can add the Spotify part for yourself with your own client ID, as below; for one person those limits hardly matter.

The lab (audio map) is also missing: the README shows it from the private version. The public one is next, with an open reference catalog built from AcousticBrainz (CC0) data.

## build the spotify part yourself

This version doesn't contain this code yet; bringing your own client ID is planned. These are the steps my own version follows, adapted for a site without a server.

1. Register an app in the [Spotify developer dashboard](https://developer.spotify.com/dashboard) with the Web API. Add a redirect URI: `http://127.0.0.1:3000/callback/` for local work, `https://<you>.github.io/real-wrapped/callback/` for Pages. Spotify accepts HTTPS or a loopback IP, not `localhost`, so open the dev server at `127.0.0.1:3000`. You need the client ID, not the secret.
2. Sign in with Authorization Code and PKCE. Make a random verifier, send its SHA-256 hash as `code_challenge` with `code_challenge_method=S256` to `https://accounts.spotify.com/authorize`, then trade the returned `code` and the verifier for tokens at `https://accounts.spotify.com/api/token`. Refresh there with `grant_type=refresh_token` and your client ID. With PKCE neither step needs a secret, so it all runs in the browser: keep the verifier in `sessionStorage` until the callback page reads it. My version does this in server routes with cookies.
3. Ask for scopes. My version asks for `user-read-private user-read-email user-read-playback-state user-modify-playback-state user-read-currently-playing streaming playlist-modify-private playlist-modify-public`. Covers need none. The player needs the three playback scopes, and `user-read-private` lets `GET /v1/me` tell you whether the account is Premium (`product`). The playlist scopes belong to a playlist builder that isn't here.
4. Fetch metadata one song at a time. `GET /v1/tracks/{id}`, with the ID from `streams.track_id`, returns the cover (`album.images[0].url`), the release date (`album.release_date`) and the album and artist IDs. `GET /v1/artists/{id}` returns the artist image and `genres`, if Spotify still sends genres to your app. My version fetched 50 at a time with `?ids=`; development-mode apps lost those batch endpoints.
5. Run the player through Spotify Connect. `GET /v1/me/player/devices` finds a device, `PUT /v1/me/player/play?device_id=…` with `{"uris": ["spotify:track:…"]}` starts a song, `pause`, `next`, `previous` and `seek` under `/v1/me/player` do the rest, and `GET /v1/me/player` says what is playing. Spotify has to be open on one of your devices.
6. Stay inside the limits:
   - your app allows you plus five users, and you need Premium
   - one request per song: cache every answer by Spotify ID in IndexedDB and look up only what is on screen
   - on a `429`, wait the `Retry-After` seconds before the next request
7. Plug it in. `src/lib/db.ts` creates `track_metadata`, `artists` (`image_url`, `genres`) and `albums` (`image_url`) and leaves them empty. Fill them from your cache after the history loads; the routes in `src/lib/local-api/` already read `album_image_url`, `image_url` and `genres`. Album IDs here are hashes of album and artist name, so match albums by name or store the Spotify album ID from step 4.

## deploy

`.github/workflows/pages.yml` builds on every push to `main` with `PAGES_BASE_PATH=/<repo>` and publishes `out/` to GitHub Pages (Settings, Pages, Source: GitHub Actions).
