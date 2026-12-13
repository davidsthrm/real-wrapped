import { NextResponse, type NextRequest } from "../next-shim";
import { query } from "@/lib/db";
import { yearParam } from "@/lib/utils";

/**
 * Top "Entdeckungen" eines Jahres = Artists, deren erster Stream in dem Jahr war
 * und die im selben Jahr am häufigsten gehört wurden.
 */
export async function GET(req: NextRequest) {
  const yearRaw = yearParam(req.nextUrl.searchParams.get("year"));
  if (yearRaw === "invalid") return NextResponse.json({ error: "invalid_year" }, { status: 400 });
  
  const year = yearRaw ?? new Date().getFullYear();

  const data = await query<{
    artist_name: string;
    plays: number;
    first_play: string;
    image_url: string | null;
    followers: number | null;
  }>(`
    WITH first_plays AS (
      SELECT
        artist_name,
        MIN(ts) AS first_play
      FROM streams
      WHERE ms_played >= 30000 AND artist_name IS NOT NULL
      GROUP BY artist_name
    ),
    discovered_this_year AS (
      SELECT artist_name, first_play
      FROM first_plays
      WHERE EXTRACT(YEAR FROM first_play) = ${year}
    )
    SELECT
      s.artist_name,
      COUNT(*) AS plays,
      MIN(s.ts)::VARCHAR AS first_play,
      ANY_VALUE(a.image_url) AS image_url,
      ANY_VALUE(a.followers) AS followers
    FROM streams s
    JOIN discovered_this_year d USING (artist_name)
    LEFT JOIN artists a ON a.name = s.artist_name
    WHERE EXTRACT(YEAR FROM s.ts) = ${year}
      AND s.ms_played >= 30000
    GROUP BY s.artist_name
    ORDER BY plays DESC, s.artist_name
    LIMIT 10
  `);

  return NextResponse.json({ year, discoveries: data });
}
