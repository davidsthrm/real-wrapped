// Prints numbers from the sample history for the README hero, as JSON.
// npx tsx docs/assets/sample-stats.ts
import { makeSampleHistory } from "../../src/lib/data/sample";

const { ts, ms } = makeSampleHistory().columns;
const byHour = new Array(24).fill(0);
let valid = 0;
ts.forEach((t, i) => {
  if (ms[i] < 30_000) return;
  valid++;
  byHour[Number(t.slice(11, 13))] += ms[i] / 3_600_000;
});
console.log(
  JSON.stringify({
    streams: valid,
    from: ts.reduce((a, b) => (a < b ? a : b)).slice(0, 7),
    to: ts.reduce((a, b) => (a > b ? a : b)).slice(0, 7),
    hoursByHour: byHour.map(Math.round),
  }),
);
