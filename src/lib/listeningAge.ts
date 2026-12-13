/**
 * Listening age, modeled on Spotify's "Listening Age".
 *
 * Spotify looks for the five release years whose music you play much more
 * than people your age, and assumes those were your formative years
 * ("reminiscence bump": the music you hear around 15 sticks). Your listening
 * age is how old you would be today if you were 15 back then.
 *
 * We don't have Spotify's comparison with people your age. Instead, "normal"
 * means music gets played less as it ages: a song HALF_LIFE years old plays
 * half as often as a new one. That's an assumption, not a measurement, so the
 * result approximates Spotify's number. It needs release years, which this
 * version doesn't have, so it returns null for now.
 */

const WINDOW = 5;
const HALF_LIFE = 8;
/** Age in the middle of the formative years */
const FORMATIVE_AGE = 15;
/** A window only counts with at least this many different songs (like Spotify) ... */
const MIN_TRACKS = 5;
/** ... and one percent of your streams */
const MIN_SHARE = 0.01;

export interface ReleaseYearPlays {
  release_year: number;
  plays: number;
  tracks: number;
}

export interface ListeningAge {
  age: number;
  /** The window you played more than expected */
  from: number;
  to: number;
  /** How many times more than expected, e.g. 4.2 */
  factor: number;
}

export function listeningAge(year: number, rows: ReleaseYearPlays[]): ListeningAge | null {
  const plays = new Map(rows.map((r) => [r.release_year, r.plays]));
  const tracks = new Map(rows.map((r) => [r.release_year, r.tracks]));
  const total = rows.reduce((sum, r) => sum + r.plays, 0);
  if (total === 0) return null;

  const first = Math.min(...rows.map((r) => r.release_year));
  const weight = (y: number) => 0.5 ** (Math.max(0, year - y) / HALF_LIFE);
  let weights = 0;
  for (let y = first; y <= year; y++) weights += weight(y);

  let best: ListeningAge | null = null;
  for (let from = first; from <= year - WINDOW + 1; from++) {
    let observed = 0;
    let distinct = 0;
    let expected = 0;
    for (let y = from; y < from + WINDOW; y++) {
      observed += plays.get(y) ?? 0;
      distinct += tracks.get(y) ?? 0;
      expected += (total * weight(y)) / weights;
    }
    if (observed < total * MIN_SHARE || distinct < MIN_TRACKS) continue;
    const factor = observed / expected;
    if (!best || factor > best.factor) {
      const middle = from + (WINDOW - 1) / 2;
      best = { age: Math.round(year - middle + FORMATIVE_AGE), from, to: from + WINDOW - 1, factor };
    }
  }
  if (best) best.factor = Math.round(best.factor * 10) / 10;
  return best;
}
