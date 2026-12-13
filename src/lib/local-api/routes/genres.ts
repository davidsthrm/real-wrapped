import { NextResponse, type NextRequest } from "../next-shim";
import { query } from "@/lib/db";

/**
 * Genre-Verteilung: Plays pro Genre deiner Artists (Genres laut Spotify,
 * beim Import in der artists-Tabelle gecacht). `share` ist der Anteil an
 * allen Plays im Zeitraum — ein Artist kann mehrere Genres haben, die
 * Anteile summieren sich also nicht auf 100.
 */
export async function GET(req: NextRequest) {
  const year = req.nextUrl.searchParams.get("year");
  const hasYear = !!year && year !== "all" && /^\d{4}$/.test(year);

  const yearFilter = hasYear ? `AND EXTRACT(YEAR FROM s.ts) = ${Number(year)}` : "";

  const data = await query<{ genre: string; plays: number; share: number }>(`
    WITH artist_genres AS (
      SELECT name, UNNEST(genres) AS genre FROM artists
    ),
    period AS (
      SELECT s.artist_name, COUNT(*) AS plays
      FROM streams s
      WHERE s.ms_played >= 30000 AND s.artist_name IS NOT NULL ${yearFilter}
      GROUP BY s.artist_name
    )
    SELECT
      g.genre,
      SUM(p.plays)::INTEGER AS plays,
      ROUND(100.0 * SUM(p.plays) / (SELECT SUM(plays) FROM period), 1) AS share
    FROM period p
    JOIN artist_genres g ON g.name = p.artist_name
    GROUP BY g.genre
    ORDER BY plays DESC, g.genre
    LIMIT 12
  `);

  return NextResponse.json(data);
}
