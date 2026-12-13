<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.svg">
  <img src="docs/assets/hero-light.svg" alt="real wrapped: what did you really listen to all year? Bars show a sample year, January to December, and Wrapped's window ending before December." width="100%">
</picture>

## real wrapped
**what did you really listen to all year?**<br>
all about your own numbers, the whole year and latent space.

<img src="docs/assets/demo.gif" alt="The sample history turns into a dashboard and a year review." width="100%">

Spotify Wrapped comes out in early December, so the last weeks of the year never make it in, and it shows the numbers Spotify picked. Your full streaming history, which Spotify sends on request, goes back to the day you signed up. real wrapped turns it into rankings for every artist, song and album, listening by hour and weekday, skips and shuffle, and a review of any calendar year from January 1 to December 31 that also counts what Wrapped left out.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/how-dark.svg">
  <img src="docs/assets/how-light.svg" alt="Your export is read in your browser, eight fields are kept, and DuckDB-WASM answers the dashboard's queries. Nothing is uploaded." width="100%">
</picture>

Everything happens in your browser. The zip is unpacked and queried there with DuckDB-WASM, IP addresses and other personal fields are dropped while reading, and nothing is uploaded. No export yet? It can take Spotify weeks to send one, so there is a sample history to try, with well-known songs as placeholders and made-up plays.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/lab-dark.svg">
  <img src="docs/assets/lab-light.svg" alt="The plan for the lab: AcousticBrainz audio features become one vector per song, and songs that sound alike end up close together on a map." width="100%">
</picture>

Next is the lab, not built yet: every song as a point in a latent space made from how it sounds, so songs that sound alike sit close together. The sound data will come from the open AcousticBrainz catalog.

A real 7 MB export of about 110,000 streams is read in under half a second, and what gets stored holds eight fields per stream and no IP address.

<sub>v1, lab next, dev notes in docs/dev.md<br>
next.js, typescript, duckdb-wasm, apache arrow<br>
not affiliated with Spotify, third-party licences in NOTICE.md</sub>
