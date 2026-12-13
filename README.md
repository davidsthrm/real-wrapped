<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.svg">
  <img src="docs/assets/hero-light.svg" alt="real wrapped: what does your music actually sound like?" width="100%">
</picture>

## real wrapped
**what does your music actually sound like?**<br>
all about listening, embeddings and design.

<img src="docs/assets/demo.gif" alt="the sample history turns into a dashboard and a year review" width="100%">

Spotify Wrapped looks at most of one year. Your full streaming history, which Spotify sends on request, goes back to the day you signed up. real wrapped turns it into a dashboard, rankings for every artist, song and album, and a year review for any year.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/how-dark.svg">
  <img src="docs/assets/how-light.svg" alt="the export is read in your browser, kept in IndexedDB and queried with DuckDB-WASM" width="100%">
</picture>

Everything happens in your browser. The zip is unpacked and queried there with DuckDB-WASM, IP addresses and other personal fields are dropped while reading, and nothing is uploaded. No export yet? It can take Spotify weeks to send one, so there is a sample history to try. The lab, a map of how your songs sound, comes next, built on the open AcousticBrainz catalog.

A real 7 MB export of about 110,000 streams is read in under half a second, and what gets stored holds eight fields per stream and no IP address.

<sub>v1, lab in progress, dev notes in docs/dev.md<br>
next.js, typescript, duckdb-wasm, apache arrow<br>
not affiliated with Spotify, third-party licences in NOTICE.md</sub>
