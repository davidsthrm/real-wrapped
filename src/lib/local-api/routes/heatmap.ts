import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

export async function GET() {
  // Wochentag: 0 = Sonntag, 1 = Montag, ..., 6 = Samstag
  // Wir mappen auf Mo-So (0=Mo, 6=So) damit es deutsch wirkt
  const data = await query<{
    weekday: number;
    hour: number;
    minutes: number;
    plays: number;
  }>(`
    SELECT
      (EXTRACT(DOW FROM ts) + 6) % 7 AS weekday,  -- 0 = Mo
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