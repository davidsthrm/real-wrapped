import { NextResponse, type NextRequest } from "../next-shim";
import { query } from "@/lib/db";
import { yearParam } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const yearRaw = yearParam(req.nextUrl.searchParams.get("year"));
  if (yearRaw === "invalid") return NextResponse.json({ error: "invalid_year" }, { status: 400 });
  
  const year = yearRaw ?? new Date().getFullYear();

  const data = await query<{
    track_name: string;
    artist_name: string;
    track_id: string;
    track_uri: string;
    plays: number;
    first_play: string;
    image_url: string | null;
  }>(`
    WITH first_plays AS (
      SELECT
        track_id,
        MIN(ts) AS first_play
      FROM streams
      WHERE ms_played >= 30000 AND track_id IS NOT NULL
      GROUP BY track_id
    ),
    discovered AS (
      SELECT track_id, first_play
      FROM first_plays
      WHERE EXTRACT(YEAR FROM first_play) = ${year}
    )
    SELECT
      ANY_VALUE(s.track_name) AS track_name,
      ANY_VALUE(s.artist_name) AS artist_name,
      s.track_id,
      ANY_VALUE(s.track_uri) AS track_uri,
      COUNT(*) AS plays,
      MIN(s.ts)::VARCHAR AS first_play,
      ANY_VALUE(m.album_image_url) AS image_url
    FROM streams s
    JOIN discovered d USING (track_id)
    LEFT JOIN track_metadata m ON m.track_id = s.track_id
    WHERE EXTRACT(YEAR FROM s.ts) = ${year}
      AND s.ms_played >= 30000
    GROUP BY s.track_id
    ORDER BY plays DESC, s.track_id
    LIMIT 10
  `);

  return NextResponse.json({ year, discoveries: data });
}
