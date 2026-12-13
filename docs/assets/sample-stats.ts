// Prints numbers from the sample history for the README hero, as JSON.
// npx tsx docs/assets/sample-stats.ts
import { makeSampleHistory } from "../../src/lib/data/sample";

const YEAR = "2025";
const { ts, ms, artist, uri } = makeSampleHistory().columns;
const byMonth = new Array(12).fill(0);
let valid = 0;
ts.forEach((t, i) => {
  if (ms[i] < 30_000) return;
  valid++;
  if (t.startsWith(YEAR)) byMonth[Number(t.slice(5, 7)) - 1] += ms[i] / 3_600_000;
});
console.log(
  JSON.stringify({
    streams: valid,
    artists: new Set(artist).size,
    songs: new Set(uri).size,
    from: ts.reduce((a, b) => (a < b ? a : b)).slice(0, 7),
    to: ts.reduce((a, b) => (a > b ? a : b)).slice(0, 7),
    year: YEAR,
    hoursByMonth: byMonth.map(Math.round),
  }),
);
