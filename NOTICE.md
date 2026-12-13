# notice

**Your data.** real wrapped reads the "Extended streaming history" that Spotify sends you on request. The file is read in your browser; only time, milliseconds played, track, artist, album, track URI, shuffle and skipped are kept, and they are stored in your browser's IndexedDB until you delete them. Nothing is uploaded. The site loads only its own files.

**Sample data.** The sample history is generated in the browser from a fixed seed (`src/lib/data/sample.ts`). Artist, album and song names are well-known music, used only as placeholders. Play counts, timestamps, durations, skips and shuffle are synthetic. It contains no cover art, audio or lyrics.

**Spotify.** real wrapped is not affiliated with, endorsed or sponsored by Spotify. Spotify is a trademark of Spotify AB. The site does not use the Spotify API.

**Software.** real wrapped uses DuckDB-WASM (MIT), Apache Arrow (Apache-2.0), fflate (MIT), Next.js (MIT), React (MIT), Recharts (MIT), Framer Motion (MIT), lucide icons (ISC), clsx, tailwind-merge, date-fns and fast-average-color (all MIT).

**Fonts.** The README pictures draw their text as outlines of Geist (`docs/assets/fonts/`), SIL Open Font License 1.1, see `docs/assets/fonts/OFL.txt`.
