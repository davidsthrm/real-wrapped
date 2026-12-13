import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

/**
 * How your six most played genres shift over the years: per year, the share
 * of plays by artists with that genre (in %). Empty in this version.
 */
export async function GET() {
  const rows = await query<{ year: number; genre: string; share: number }>(`
    WITH artist_genres AS (
      SELECT name, UNNEST(genres) AS genre FROM artists
    ),
    by_genre AS (
      SELECT EXTRACT(YEAR FROM s.ts)::INTEGER AS year, g.genre, COUNT(*) AS plays
      FROM streams s
      JOIN artist_genres g ON g.name = s.artist_name
      WHERE s.ms_played >= 30000
      GROUP BY year, g.genre
    ),
    totals AS (
      SELECT EXTRACT(YEAR FROM ts)::INTEGER AS year, COUNT(*) AS plays
      FROM streams
      WHERE ms_played >= 30000
      GROUP BY year
    ),
    top AS (
      SELECT genre, SUM(plays) AS plays
      FROM by_genre
      GROUP BY genre
      ORDER BY plays DESC, genre
      LIMIT 6
    )
    SELECT t.year, top.genre, ROUND(100.0 * COALESCE(b.plays, 0) / t.plays, 1) AS share
    FROM totals t
    CROSS JOIN top
    LEFT JOIN by_genre b ON b.year = t.year AND b.genre = top.genre
    ORDER BY t.year, top.plays DESC, top.genre
  `);

  const genres: string[] = [];
  const byYear = new Map<number, Record<string, number | string>>();
  for (const r of rows) {
    if (!genres.includes(r.genre)) genres.push(r.genre);
    if (!byYear.has(r.year)) byYear.set(r.year, { year: String(r.year) });
    byYear.get(r.year)![r.genre] = r.share;
  }

  return NextResponse.json({ data: Array.from(byYear.values()), genres });
}
