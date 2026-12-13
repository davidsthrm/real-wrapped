import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

/**
 * Skips = Streams, die nach weniger als 30 Sekunden abgebrochen wurden.
 * (Spotifys eigenes `skipped`-Flag fehlt im Export vor 2022 komplett.)
 */
export async function GET() {
  const topSkipped = await query<{
    track_name: string;
    artist_name: string;
    track_id: string;
    track_uri: string;
    skip_count: number;
    total_plays: number;
    skip_rate: number;
    image_url: string | null;
  }>(`
    SELECT
      ANY_VALUE(s.track_name) AS track_name,
      ANY_VALUE(s.artist_name) AS artist_name,
      s.track_id,
      ANY_VALUE(s.track_uri) AS track_uri,
      COUNT(*) FILTER (WHERE s.ms_played < 30000) AS skip_count,
      COUNT(*) AS total_plays,
      ROUND(100.0 * COUNT(*) FILTER (WHERE s.ms_played < 30000) / COUNT(*), 1) AS skip_rate,
      ANY_VALUE(m.album_image_url) AS image_url
    FROM streams s
    LEFT JOIN track_metadata m ON m.track_id = s.track_id
    WHERE s.track_id IS NOT NULL
    GROUP BY s.track_id
    HAVING COUNT(*) >= 5 AND COUNT(*) FILTER (WHERE s.ms_played < 30000) > 0
    ORDER BY skip_count DESC, s.track_id
    LIMIT 100
  `);

  const topSkippedArtists = await query<{
    artist_name: string;
    skip_count: number;
    total_plays: number;
    skip_rate: number;
    image_url: string | null;
  }>(`
    SELECT
      s.artist_name,
      COUNT(*) FILTER (WHERE s.ms_played < 30000) AS skip_count,
      COUNT(*) AS total_plays,
      ROUND(100.0 * COUNT(*) FILTER (WHERE s.ms_played < 30000) / COUNT(*), 1) AS skip_rate,
      ANY_VALUE(a.image_url) AS image_url
    FROM streams s
    LEFT JOIN artists a ON a.name = s.artist_name
    WHERE s.artist_name IS NOT NULL
    GROUP BY s.artist_name
    HAVING COUNT(*) >= 20
    ORDER BY skip_rate DESC, total_plays DESC
    LIMIT 50
  `);

  const [overall] = await query<{
    skip_rate: number;
    total_skips: number;
    total_plays: number;
  }>(`
    SELECT
      ROUND(100.0 * COUNT(*) FILTER (WHERE ms_played < 30000) / COUNT(*), 1) AS skip_rate,
      COUNT(*) FILTER (WHERE ms_played < 30000) AS total_skips,
      COUNT(*) AS total_plays
    FROM streams
  `);

  const byYear = await query<{ year: number; skip_rate: number; total: number }>(`
    SELECT
      EXTRACT(YEAR FROM ts)::INTEGER AS year,
      ROUND(100.0 * COUNT(*) FILTER (WHERE ms_played < 30000) / COUNT(*), 1) AS skip_rate,
      COUNT(*) AS total
    FROM streams
    GROUP BY year
    ORDER BY year
  `);

  return NextResponse.json({ topSkipped, topSkippedArtists, overall, byYear });
}
