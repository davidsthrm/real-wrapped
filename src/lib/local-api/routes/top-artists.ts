import { NextResponse, type NextRequest } from "../next-shim";
import { query } from "@/lib/db";
import { yearParam } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const yearRaw = yearParam(req.nextUrl.searchParams.get("year"));
  if (yearRaw === "invalid") return NextResponse.json({ error: "invalid_year" }, { status: 400 });
  
  const limit = Number(req.nextUrl.searchParams.get("limit")) || 20;
  const yearFilter = yearRaw ? `AND EXTRACT(YEAR FROM ts) = ${yearRaw}` : "";

  const data = await query<{
    artist_name: string;
    plays: number;
    hours: number;
    unique_tracks: number;
    image_url: string | null;
    followers: number | null;
  }>(`
    SELECT
      s.artist_name,
      COUNT(*) AS plays,
      ROUND(SUM(s.ms_played) / 1000.0 / 60 / 60, 1) AS hours,
      COUNT(DISTINCT s.track_uri) AS unique_tracks,
      ANY_VALUE(a.image_url) AS image_url,
      ANY_VALUE(a.followers) AS followers
    FROM streams s
    LEFT JOIN artists a ON a.name = s.artist_name
    WHERE s.ms_played >= 30000
      AND s.artist_name IS NOT NULL
      ${yearFilter}
    GROUP BY s.artist_name
    ORDER BY plays DESC, s.artist_name
    LIMIT ${Math.min(Math.max(limit, 1), 100)}
  `);

  return NextResponse.json(data);
}