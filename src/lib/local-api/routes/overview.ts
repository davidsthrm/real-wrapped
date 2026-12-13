import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

export async function GET() {
  const [overview] = await query<{
    total_plays: number;
    valid_plays: number;
    total_hours: number;
    unique_artists: number;
    unique_tracks: number;
    unique_albums: number;
    first_stream: string;
    last_stream: string;
    skip_rate: number;
    shuffle_rate: number;
  }>(`
    -- Ein Stream zählt ab 30 Sekunden; alles darunter ist ein Skip.
    SELECT
      COUNT(*) AS total_plays,
      COUNT(*) FILTER (WHERE ms_played >= 30000) AS valid_plays,
      ROUND(SUM(ms_played) FILTER (WHERE ms_played >= 30000) / 1000.0 / 60 / 60, 1) AS total_hours,
      COUNT(DISTINCT artist_name) FILTER (WHERE ms_played >= 30000) AS unique_artists,
      COUNT(DISTINCT track_uri) FILTER (WHERE ms_played >= 30000) AS unique_tracks,
      COUNT(DISTINCT album_id) FILTER (WHERE ms_played >= 30000) AS unique_albums,
      (MIN(ts) FILTER (WHERE ms_played >= 30000))::VARCHAR AS first_stream,
      (MAX(ts) FILTER (WHERE ms_played >= 30000))::VARCHAR AS last_stream,
      ROUND(100.0 * COUNT(*) FILTER (WHERE ms_played < 30000) / COUNT(*), 1) AS skip_rate,
      ROUND(
        100.0 * COUNT(*) FILTER (WHERE shuffle AND ms_played >= 30000)
          / COUNT(*) FILTER (WHERE ms_played >= 30000),
        1
      ) AS shuffle_rate
    FROM streams
  `);

  // Für die Kacheln und den Kopfbereich: Verlauf pro Jahr und die Spitzenreiter
  const byYear = await query<{ year: number; hours: number }>(`
    SELECT
      EXTRACT(YEAR FROM ts)::INTEGER AS year,
      ROUND(SUM(ms_played) / 1000.0 / 60 / 60, 1) AS hours
    FROM streams
    WHERE ms_played >= 30000
    GROUP BY year
    ORDER BY year
  `);

  // 1 = Montag … 7 = Sonntag
  const byWeekday = await query<{ weekday: number; plays: number }>(`
    SELECT EXTRACT(ISODOW FROM ts)::INTEGER AS weekday, COUNT(*) AS plays
    FROM streams
    WHERE ms_played >= 30000
    GROUP BY weekday
    ORDER BY weekday
  `);

  const topArtists = await query<{ name: string; image_url: string | null }>(`
    SELECT s.artist_name AS name, ANY_VALUE(a.image_url) AS image_url
    FROM streams s
    LEFT JOIN artists a ON a.name = s.artist_name
    WHERE s.ms_played >= 30000 AND s.artist_name IS NOT NULL
    GROUP BY s.artist_name
    ORDER BY COUNT(*) DESC, s.artist_name
    LIMIT 3
  `);

  const [topTrack] = await query<{
    track_id: string;
    name: string;
    artist: string;
    image_url: string | null;
  }>(`
    SELECT
      s.track_id,
      ANY_VALUE(s.track_name) AS name,
      ANY_VALUE(s.artist_name) AS artist,
      ANY_VALUE(m.album_image_url) AS image_url
    FROM streams s
    LEFT JOIN track_metadata m ON m.track_id = s.track_id
    WHERE s.ms_played >= 30000 AND s.track_id IS NOT NULL
    GROUP BY s.track_id
    ORDER BY COUNT(*) DESC, s.track_id
    LIMIT 1
  `);

  const topAlbums = await query<{
    album_id: string;
    name: string;
    artist: string;
    image_url: string;
  }>(`
    SELECT a.album_id, a.name, a.artist, a.image_url
    FROM streams s
    JOIN albums a USING (album_id)
    WHERE s.ms_played >= 30000 AND a.image_url IS NOT NULL
    GROUP BY a.album_id, a.name, a.artist, a.image_url
    ORDER BY COUNT(*) DESC, a.album_id
    LIMIT 24
  `);

  return NextResponse.json({
    ...overview,
    by_year: byYear,
    by_weekday: byWeekday,
    top_artists: topArtists,
    top_track: topTrack ?? null,
    top_albums: topAlbums,
  });
}