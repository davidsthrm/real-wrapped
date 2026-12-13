import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

/** Artist und Song des Monats — für jeden Monat der jeweils meistgehörte. */
export async function GET() {
  const artists = await query<{
    month: string;
    name: string;
    plays: number;
    image_url: string | null;
  }>(`
    WITH ranked AS (
      SELECT
        strftime(ts, '%Y-%m') AS month,
        artist_name,
        COUNT(*) AS plays,
        ROW_NUMBER() OVER (
          PARTITION BY strftime(ts, '%Y-%m') ORDER BY COUNT(*) DESC, artist_name
        ) AS rn
      FROM streams
      WHERE ms_played >= 30000 AND artist_name IS NOT NULL
      GROUP BY month, artist_name
    )
    SELECT r.month, r.artist_name AS name, r.plays, a.image_url
    FROM ranked r
    LEFT JOIN artists a ON a.name = r.artist_name
    WHERE r.rn = 1
    ORDER BY r.month
  `);

  const tracks = await query<{
    month: string;
    track_id: string;
    name: string;
    artist: string;
    plays: number;
    image_url: string | null;
  }>(`
    WITH ranked AS (
      SELECT
        strftime(ts, '%Y-%m') AS month,
        track_id,
        ANY_VALUE(track_name) AS name,
        ANY_VALUE(artist_name) AS artist,
        COUNT(*) AS plays,
        ROW_NUMBER() OVER (
          PARTITION BY strftime(ts, '%Y-%m') ORDER BY COUNT(*) DESC, SUM(ms_played) DESC, track_id
        ) AS rn
      FROM streams
      WHERE ms_played >= 30000 AND track_id IS NOT NULL
      GROUP BY month, track_id
    )
    SELECT r.month, r.track_id, r.name, r.artist, r.plays, m.album_image_url AS image_url
    FROM ranked r
    LEFT JOIN track_metadata m ON m.track_id = r.track_id
    WHERE r.rn = 1
    ORDER BY r.month
  `);

  const trackByMonth = new Map(tracks.map((t) => [t.month, t]));
  return NextResponse.json(
    artists.map(({ month, ...artist }) => {
      const track = trackByMonth.get(month);
      return {
        month,
        artist,
        track: track
          ? {
              track_id: track.track_id,
              name: track.name,
              artist: track.artist,
              plays: track.plays,
              image_url: track.image_url,
            }
          : null,
      };
    }),
  );
}
