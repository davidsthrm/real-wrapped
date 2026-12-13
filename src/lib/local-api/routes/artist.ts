import { NextResponse, type NextRequest } from "../next-shim";
import { query } from "@/lib/db";
import { safeDecode } from "@/lib/utils";

interface Params {
  params: Promise<{ name: string }>;
}

export async function GET(_req: NextRequest, { params }: Params) {
  const { name } = await params;
  const artistName = safeDecode(name);

  const escaped = artistName.replace(/'/g, "''");

  const [overview] = await query<{
    plays: number;
    minutes: number;
    unique_tracks: number;
    first_play: string | null;
    last_play: string | null;
  }>(`
    SELECT
      COUNT(*) AS plays,
      ROUND(COALESCE(SUM(ms_played), 0) / 1000.0 / 60, 0) AS minutes,
      COUNT(DISTINCT track_uri) AS unique_tracks,
      MIN(ts)::VARCHAR AS first_play,
      MAX(ts)::VARCHAR AS last_play
    FROM streams
    WHERE artist_name = '${escaped}' AND ms_played >= 30000
  `);

  const isNew = !overview || overview.plays === 0;

  if (isNew) {
    return NextResponse.json({
      artist_name: artistName,
      isNew: true,
      overview: { plays: 0, minutes: 0, unique_tracks: 0, first_play: null, last_play: null },
      ranking: null,
      topTracks: [],
      topAlbums: [],
      byYear: [],
      timeline: [],
      peakYear: null,
    });
  }

  const [ranking] = await query<any>(`
    WITH ranked AS (
      SELECT artist_name, COUNT(*) AS plays, RANK() OVER (ORDER BY COUNT(*) DESC) AS rank
      FROM streams
      WHERE ms_played >= 30000 AND artist_name IS NOT NULL
      GROUP BY artist_name
    ),
    totals AS (SELECT COUNT(*) AS total FROM ranked)
    SELECT
      r.rank::INTEGER AS rank,
      t.total::INTEGER AS total_artists,
      ROUND(100.0 * (1 - (r.rank::DOUBLE - 1) / t.total::DOUBLE), 1) AS percentile
    FROM ranked r, totals t
    WHERE r.artist_name = '${escaped}'
  `);

  const topTracks = await query<any>(`
    SELECT
      ANY_VALUE(s.track_name) AS track_name,
      s.track_id,
      ANY_VALUE(s.track_uri) AS track_uri,
      COUNT(*) AS plays,
      ANY_VALUE(m.album_image_url) AS image_url
    FROM streams s
    LEFT JOIN track_metadata m ON m.track_id = s.track_id
    WHERE s.artist_name = '${escaped}'
      AND s.ms_played >= 30000
      AND s.track_id IS NOT NULL
    GROUP BY s.track_id
    ORDER BY plays DESC, s.track_id
    LIMIT 10
  `);

  const topAlbums = await query<any>(`
    SELECT
      a.album_id,
      a.name AS album_name,
      a.artist AS artist_name,
      a.image_url,
      COUNT(*) AS plays,
      ROUND(SUM(s.ms_played) / 1000.0 / 60, 0) AS minutes,
      COUNT(DISTINCT s.track_uri) AS unique_tracks
    FROM streams s
    JOIN albums a USING (album_id)
    WHERE s.artist_name = '${escaped}'
      AND s.ms_played >= 30000
    GROUP BY a.album_id, a.name, a.artist, a.image_url
    ORDER BY plays DESC, a.album_id
    LIMIT 10
  `);

  const byYear = await query<any>(`
    SELECT EXTRACT(YEAR FROM ts)::INTEGER AS year, COUNT(*) AS plays
    FROM streams
    WHERE artist_name = '${escaped}' AND ms_played >= 30000
    GROUP BY year ORDER BY year
  `);

  const timeline = await query<any>(`
    SELECT strftime(ts, '%Y-%m') AS month, COUNT(*) AS plays
    FROM streams
    WHERE artist_name = '${escaped}' AND ms_played >= 30000
    GROUP BY month ORDER BY month
  `);

  const peakYear = byYear.length > 0
    ? byYear.reduce((max: any, y: any) => (y.plays > max.plays ? y : max), byYear[0])
    : null;

  // Image, followers and genres come from the metadata table, which is empty in this version
  const [info] = await query<{
    artist_id: string | null;
    image_url: string | null;
    followers: number | null;
    genres: string | null;
  }>(`
    SELECT artist_id, image_url, followers, array_to_string(genres, '|') AS genres
    FROM artists
    WHERE name = '${escaped}'
  `);

  return NextResponse.json({
    artist_name: artistName,
    isNew: false,
    image_url: info?.image_url ?? null,
    followers: info?.followers ?? null,
    genres: info?.genres ? info.genres.split("|") : [],
    spotify_url: info?.artist_id ? `https://open.spotify.com/artist/${info.artist_id}` : null,
    overview,
    ranking: ranking ?? null,
    topTracks,
    topAlbums,
    byYear,
    timeline,
    peakYear,
  });
}
