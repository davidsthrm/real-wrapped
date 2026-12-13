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

<img src="docs/assets/lab-demo.gif" alt="The lab in my own version: a map of every song I have played, colored by genre. One song is picked, lines run to the songs that sound most like it, and hovering shows their covers." width="100%">

The lab so far exists only in my own version, shown here with my history: every song is a point placed by how it sounds, and each song lists the ones that sound closest to it. The public lab is next and will use the open AcousticBrainz catalog. Until then the public version has the dashboard, the year review and the sample history, without covers. Covers and the player come from Spotify's API in my version; [docs/dev.md](docs/dev.md#build-the-spotify-part-yourself) says why this one can't and how to add them yourself.

<img src="docs/assets/lab-covers.png" alt="One song's panel in my own version: the sound tags the model hears in it and the eight songs from my library that sound most like it, with covers and play counts." width="100%">

A real 7 MB export of about 110,000 streams is read in under half a second, and what gets stored holds eight fields per stream and no IP address.

**answer:** in the sample history, 2025 holds 25,501 minutes of listening from January 1 to December 31, and 3,606 of them come after November 15, where Wrapped stops counting.

<sub>v1, lab next, dev notes in docs/dev.md<br>
next.js, typescript, duckdb-wasm, apache arrow<br>
not affiliated with Spotify, third-party licences in NOTICE.md</sub>
