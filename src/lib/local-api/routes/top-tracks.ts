import { NextResponse, type NextRequest } from "../next-shim";
import { query } from "@/lib/db";
import { yearParam } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const yearRaw = yearParam(req.nextUrl.searchParams.get("year"));
  if (yearRaw === "invalid") return NextResponse.json({ error: "invalid_year" }, { status: 400 });
  
  const limit = Number(req.nextUrl.searchParams.get("limit")) || 20;
  const yearFilter = yearRaw ? `AND EXTRACT(YEAR FROM ts) = ${yearRaw}` : "";

  const data = await query<{
    track_name: string;
    artist_name: string;
    track_uri: string;
    track_id: string;
    plays: number;
    minutes: number;
    image_url: string | null;
  }>(`
    SELECT
      ANY_VALUE(s.track_name) AS track_name,
      ANY_VALUE(s.artist_name) AS artist_name,
      ANY_VALUE(s.track_uri) AS track_uri,
      s.track_id,
      COUNT(*) AS plays,
      ROUND(SUM(s.ms_played) / 1000.0 / 60, 1) AS minutes,
      ANY_VALUE(m.album_image_url) AS image_url
    FROM streams s
    LEFT JOIN track_metadata m ON m.track_id = s.track_id
    WHERE s.ms_played >= 30000
      AND s.track_id IS NOT NULL
      ${yearFilter}
    GROUP BY s.track_id
    ORDER BY plays DESC, s.track_id
    LIMIT ${Math.min(Math.max(limit, 1), 100)}
  `);

  return NextResponse.json(data);
}
