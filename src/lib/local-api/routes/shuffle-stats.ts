import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

export async function GET() {
  const [overall] = await query<{
    shuffle_plays: number;
    no_shuffle_plays: number;
    total_plays: number;
    shuffle_rate: number;
  }>(`
    SELECT
      COUNT(*) FILTER (WHERE shuffle) AS shuffle_plays,
      COUNT(*) FILTER (WHERE NOT shuffle) AS no_shuffle_plays,
      COUNT(*) AS total_plays,
      ROUND(100.0 * COUNT(*) FILTER (WHERE shuffle) / COUNT(*), 1) AS shuffle_rate
    FROM streams WHERE ms_played >= 30000
  `);

  const byYear = await query<{
    year: number;
    shuffle_rate: number;
    total: number;
  }>(`
    SELECT
      EXTRACT(YEAR FROM ts)::INTEGER AS year,
      ROUND(100.0 * COUNT(*) FILTER (WHERE shuffle) / COUNT(*), 1) AS shuffle_rate,
      COUNT(*) AS total
    FROM streams
    WHERE ms_played >= 30000
    GROUP BY year
    ORDER BY year
  `);

  return NextResponse.json({ overall, byYear });
}
