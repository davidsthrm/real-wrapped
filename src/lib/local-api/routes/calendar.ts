import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

/**
 * Jeder Tag mit Musik: Hörminuten, Streams und der meistgehörte Song.
 * Kompakt als Zeilen [datum, minuten, streams, track_id, track, artist, track_streams].
 */
export async function GET() {
  const rows = await query<{
    day: string;
    minutes: number;
    plays: number;
    track_id: string;
    name: string;
    artist: string;
    track_plays: number;
  }>(`
    WITH days AS (
      SELECT
        ts::DATE AS day,
        COUNT(*) AS plays,
        ROUND(SUM(ms_played) / 60000.0)::INTEGER AS minutes
      FROM streams
      WHERE ms_played >= 30000
      GROUP BY day
    ),
    ranked AS (
      SELECT
        ts::DATE AS day,
        track_id,
        ANY_VALUE(track_name) AS name,
        ANY_VALUE(artist_name) AS artist,
        COUNT(*) AS track_plays,
        ROW_NUMBER() OVER (
          PARTITION BY ts::DATE ORDER BY COUNT(*) DESC, SUM(ms_played) DESC, track_id
        ) AS rn
      FROM streams
      WHERE ms_played >= 30000 AND track_id IS NOT NULL
      GROUP BY day, track_id
    )
    SELECT d.day::VARCHAR AS day, d.minutes, d.plays, r.track_id, r.name, r.artist, r.track_plays
    FROM days d
    JOIN ranked r ON r.day = d.day AND r.rn = 1
    ORDER BY d.day
  `);

  return NextResponse.json({
    days: rows.map((r) => [r.day, r.minutes, r.plays, r.track_id, r.name, r.artist, r.track_plays]),
  });
}
