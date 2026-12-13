/**
 * Musik-Alter, nachgebaut nach Spotifys „Listening Age“.
 *
 * Spotify sucht die fünf Erscheinungsjahre, deren Musik du deutlich öfter
 * hörst als Gleichaltrige, und nimmt an, dass das deine prägenden Jahre
 * waren („reminiscence bump“: die Musik, die man mit etwa 15 hört, bleibt).
 * Das Musik-Alter ist dann, wie alt du heute wärst, wenn du damals 15 warst.
 *
 * Spotifys Vergleich mit Gleichaltrigen haben wir nicht. Stattdessen gilt
 * als „normal“, dass Musik mit dem Alter seltener gehört wird: Ein Song, der
 * HALF_LIFE Jahre alt ist, läuft halb so oft wie ein neuer. Das ist eine
 * Annahme, keine Messung — das Ergebnis ist eine Annäherung an Spotifys Wert
 * und wird mit jedem Import für jedes Jahr neu berechnet.
 */

const WINDOW = 5;
const HALF_LIFE = 8;
/** Alter in der Mitte der prägenden Jahre */
const FORMATIVE_AGE = 15;
/** Ein Zeitraum zählt erst ab so vielen verschiedenen Songs (wie bei Spotify) … */
const MIN_TRACKS = 5;
/** … und einem Prozent deiner Streams */
const MIN_SHARE = 0.01;

export interface ReleaseYearPlays {
  release_year: number;
  plays: number;
  tracks: number;
}

export interface ListeningAge {
  age: number;
  /** Der überdurchschnittlich gehörte Zeitraum */
  from: number;
  to: number;
  /** Wie viel öfter als erwartet, z. B. 4.2 */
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
