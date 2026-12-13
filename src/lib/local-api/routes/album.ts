import { NextResponse, type NextRequest } from "../next-shim";
import { query } from "@/lib/db";
import { safeDecode } from "@/lib/utils";

/**
 * Album-Details. `id` ist die Spotify Album-ID (bzw. eine 'local-…' ID für
 * Alben, die Spotify nicht mehr kennt) — siehe scripts/import-data.ts.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = safeDecode((await params).id);

  const escaped = id.replace(/'/g, "''");

  const [album] = await query<{
    name: string;
    artist: string | null;
    image_url: string | null;
  }>(`
    SELECT name, artist, image_url
    FROM albums
    WHERE album_id = '${escaped}'
  `);

  const [stats] = await query<{
    plays: number;
    hours: number;
    unique_tracks: number;
    first_play: string | null;
    last_play: string | null;
  }>(`
    SELECT
      COUNT(*) AS plays,
      ROUND(COALESCE(SUM(ms_played), 0) / 3600000.0, 2) AS hours,
      COUNT(DISTINCT track_uri) AS unique_tracks,
      MIN(ts)::VARCHAR AS first_play,
      MAX(ts)::VARCHAR AS last_play
    FROM streams
    WHERE ms_played >= 30000 AND album_id = '${escaped}'
  `);

  const overview = { ...stats, artist_name: album?.artist ?? null };
  const isNew = !overview.plays;

  let ranking = null;
  if (!isNew) {
    const ranks = await query<{ album_id: string; plays: number; rank: number }>(`
      WITH album_counts AS (
        SELECT album_id, COUNT(*) AS plays
        FROM streams
        WHERE ms_played >= 30000 AND album_id IS NOT NULL
        GROUP BY album_id
      )
      SELECT
        album_id,
        plays,
        RANK() OVER (ORDER BY plays DESC) AS rank
      FROM album_counts
    `);
    const me = ranks.find((r) => r.album_id === id);
    if (me) {
      ranking = {
        rank: me.rank,
        total_albums: ranks.length,
        percentile: Math.round((1 - (me.rank - 1) / ranks.length) * 1000) / 10,
      };
    }
  }

  const topTracks = await query<{
    track_name: string;
    track_id: string;
    track_uri: string;
    plays: number;
  }>(`
    SELECT
      ANY_VALUE(track_name) AS track_name,
      ANY_VALUE(COALESCE(track_id, regexp_extract(track_uri, 'spotify:track:(.+)$', 1))) AS track_id,
      track_uri,
      COUNT(*) AS plays
    FROM streams
    WHERE ms_played >= 30000 AND album_id = '${escaped}' AND track_name IS NOT NULL
    GROUP BY track_uri
    ORDER BY plays DESC
    LIMIT 25
  `);

  const byYear = await query<{ year: number; plays: number }>(`
    SELECT
      EXTRACT(YEAR FROM ts)::INTEGER AS year,
      COUNT(*) AS plays
    FROM streams
    WHERE ms_played >= 30000 AND album_id = '${escaped}'
    GROUP BY year
    ORDER BY year
  `);

  let peakYear = null;
  if (byYear.length > 0) {
    const best = byYear.reduce((a, b) => (a.plays > b.plays ? a : b));
    peakYear = { year: best.year, plays: best.plays };
  }

  return NextResponse.json({
    album_id: id,
    album_name: album?.name ?? null,
    image_url: album?.image_url ?? null,
    isNew,
    overview,
    ranking,
    topTracks,
    byYear,
    peakYear,
  });
}
