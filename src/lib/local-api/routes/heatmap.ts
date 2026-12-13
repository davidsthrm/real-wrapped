import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

export async function GET() {
  // DOW: 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  // Mapped to Mon-Sun (0 = Mon, 6 = Sun) so the week starts on Monday
  const data = await query<{
    weekday: number;
    hour: number;
    minutes: number;
    plays: number;
  }>(`
    SELECT
      (EXTRACT(DOW FROM ts) + 6) % 7 AS weekday,  -- 0 = Mon
      EXTRACT(HOUR FROM ts) AS hour,
      ROUND(SUM(ms_played) / 1000.0 / 60, 0) AS minutes,
      COUNT(*) AS plays
    FROM streams
    WHERE ms_played >= 30000
    GROUP BY weekday, hour
    ORDER BY weekday, hour
  `);

  return NextResponse.json(data);
}