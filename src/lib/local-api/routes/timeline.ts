import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

export async function GET() {
  const data = await query<{
    month: string;
    plays: number;
    hours: number;
    unique_artists: number;
  }>(`
    SELECT
      strftime(ts, '%Y-%m') AS month,
      COUNT(*) AS plays,
      ROUND(SUM(ms_played) / 1000.0 / 60 / 60, 1) AS hours,
      COUNT(DISTINCT artist_name) AS unique_artists
    FROM streams
    WHERE ms_played >= 30000
    GROUP BY month
    ORDER BY month
  `);

  return NextResponse.json(data);
}