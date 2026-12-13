import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

export async function GET() {
  const byYear = await query<{ year: number; hours: number }>(`
    SELECT
      EXTRACT(YEAR FROM ts)::INTEGER AS year,
      ROUND(SUM(ms_played) / 1000.0 / 60 / 60, 1) AS hours
    FROM streams
    WHERE ms_played >= 30000
    GROUP BY year
    ORDER BY year
  `);

  const byMonth = await query<{ month: string; hours: number }>(`
    SELECT
      strftime(ts, '%Y-%m') AS month,
      ROUND(SUM(ms_played) / 1000.0 / 60 / 60, 1) AS hours
    FROM streams
    WHERE ms_played >= 30000
    GROUP BY month
    ORDER BY month
  `);

  const byWeekday = await query<{ weekday: number; hours: number }>(`
    SELECT
      EXTRACT(ISODOW FROM ts)::INTEGER AS weekday,
      ROUND(SUM(ms_played) / 1000.0 / 60 / 60, 1) AS hours
    FROM streams
    WHERE ms_played >= 30000
    GROUP BY weekday
    ORDER BY weekday
  `);

  const byHour = await query<{ hour: number; hours: number }>(`
    SELECT
      EXTRACT(HOUR FROM ts)::INTEGER AS hour,
      ROUND(SUM(ms_played) / 1000.0 / 60 / 60, 1) AS hours
    FROM streams
    WHERE ms_played >= 30000
    GROUP BY hour
    ORDER BY hour
  `);

  const [total] = await query<{ hours: number }>(`
    SELECT ROUND(SUM(ms_played) / 1000.0 / 60 / 60, 1) AS hours
    FROM streams
    WHERE ms_played >= 30000
  `);

  return NextResponse.json({ totalHours: total?.hours ?? 0, byYear, byMonth, byWeekday, byHour });
}
