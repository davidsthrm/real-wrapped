import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

const DAYS = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember"];

export async function GET() {
  // Top Wochentag
  const [dow] = await query<{ dow: number; plays: number }>(`
    SELECT EXTRACT(DOW FROM ts)::INTEGER AS dow, COUNT(*) AS plays
    FROM streams WHERE ms_played >= 30000
    GROUP BY dow ORDER BY plays DESC LIMIT 1
  `);

  // Top Stunde
  const [hour] = await query<{ hour: number; plays: number }>(`
    SELECT EXTRACT(HOUR FROM ts)::INTEGER AS hour, COUNT(*) AS plays
    FROM streams WHERE ms_played >= 30000
    GROUP BY hour ORDER BY plays DESC LIMIT 1
  `);

  // Top Monat (kalenderübergreifend)
  const [month] = await query<{ month: number; plays: number }>(`
    SELECT EXTRACT(MONTH FROM ts)::INTEGER AS month, COUNT(*) AS plays
    FROM streams WHERE ms_played >= 30000
    GROUP BY month ORDER BY plays DESC LIMIT 1
  `);

  // Längster Track (öfter komplett gehört)
  const [longestTrack] = await query<{
    track_name: string;
    artist_name: string;
    avg_min: number;
  }>(`
    SELECT
      ANY_VALUE(track_name) AS track_name,
      ANY_VALUE(artist_name) AS artist_name,
      ROUND(AVG(ms_played) / 1000.0 / 60, 1) AS avg_min
    FROM streams
    WHERE ms_played >= 30000
    GROUP BY track_uri
    HAVING COUNT(*) >= 5
    ORDER BY avg_min DESC LIMIT 1
  `);

  // Tag mit den meisten Plays
  const [busiestDay] = await query<{ day: string; plays: number; minutes: number }>(`
    SELECT
      ts::DATE::VARCHAR AS day,
      COUNT(*) AS plays,
      ROUND(SUM(ms_played) / 1000.0 / 60, 0) AS minutes
    FROM streams WHERE ms_played >= 30000
    GROUP BY day ORDER BY plays DESC LIMIT 1
  `);

  // Most-Skipped Track (mind. 10 Plays)
  const [mostSkipped] = await query<{
    track_name: string;
    artist_name: string;
    skip_rate: number;
  }>(`
    SELECT
      ANY_VALUE(track_name) AS track_name,
      ANY_VALUE(artist_name) AS artist_name,
      ROUND(100.0 * COUNT(*) FILTER (WHERE ms_played < 30000) / COUNT(*), 1) AS skip_rate
    FROM streams
    GROUP BY track_uri
    HAVING COUNT(*) >= 10
    ORDER BY skip_rate DESC, COUNT(*) DESC LIMIT 1
  `);

  return NextResponse.json({
    topDay: { name: DAYS[dow?.dow ?? 0], plays: dow?.plays ?? 0 },
    topHour: { hour: hour?.hour ?? 0, plays: hour?.plays ?? 0 },
    topMonth: { name: MONTHS[(month?.month ?? 1) - 1], plays: month?.plays ?? 0 },
    longestTrack,
    busiestDay,
    mostSkipped,
  });
}
