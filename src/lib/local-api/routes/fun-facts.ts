import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

export async function GET() {
  // Total time
  const [total] = await query<{ minutes: number; first_stream: string; last_stream: string }>(`
    SELECT
      ROUND(SUM(ms_played) / 1000.0 / 60, 0) AS minutes,
      MIN(ts)::VARCHAR AS first_stream,
      MAX(ts)::VARCHAR AS last_stream
    FROM streams WHERE ms_played >= 30000
  `);

  // Most listened-to track all-time
  const [topAllTime] = await query<{
    track_name: string;
    artist_name: string;
    plays: number;
    minutes: number;
  }>(`
    SELECT
      ANY_VALUE(track_name) AS track_name,
      ANY_VALUE(artist_name) AS artist_name,
      COUNT(*) AS plays,
      ROUND(SUM(ms_played) / 1000.0 / 60, 0) AS minutes
    FROM streams WHERE ms_played >= 30000
    GROUP BY track_uri ORDER BY plays DESC LIMIT 1
  `);

  // Repeat-Champion (selber Track 3+ mal in Folge)
  const [repeat] = await query<{ track_name: string; artist_name: string; max_streak: number }>(`
    WITH ordered AS (
      SELECT
        track_name,
        artist_name,
        track_uri,
        ts,
        ROW_NUMBER() OVER (ORDER BY ts) AS rn,
        ROW_NUMBER() OVER (PARTITION BY track_uri ORDER BY ts) AS prn
      FROM streams
      WHERE ms_played >= 30000
    ),
    streaks AS (
      SELECT
        track_name,
        artist_name,
        track_uri,
        rn - prn AS grp,
        COUNT(*) AS streak
      FROM ordered
      GROUP BY track_name, artist_name, track_uri, rn - prn
    )
    SELECT
      ANY_VALUE(track_name) AS track_name,
      ANY_VALUE(artist_name) AS artist_name,
      MAX(streak) AS max_streak
    FROM streaks
    GROUP BY track_uri
    ORDER BY max_streak DESC
    LIMIT 1
  `);

  // Songs die nur einmal gehört wurden
  const [oneHit] = await query<{ count: number }>(`
    SELECT COUNT(*) AS count FROM (
      SELECT track_uri FROM streams
      WHERE ms_played >= 30000
      GROUP BY track_uri HAVING COUNT(*) = 1
    )
  `);

  // Most active month
  const [activeMonth] = await query<{ month: string; plays: number }>(`
    SELECT
      strftime(ts, '%Y-%m') AS month,
      COUNT(*) AS plays
    FROM streams WHERE ms_played >= 30000
    GROUP BY month ORDER BY plays DESC LIMIT 1
  `);

  // Spätester Stream je
  const [latest] = await query<{ time: string; track_name: string }>(`
    SELECT
      strftime(ts, '%H:%M') AS time,
      ANY_VALUE(track_name) AS track_name
    FROM streams
    WHERE ms_played >= 30000
      AND EXTRACT(HOUR FROM ts) >= 3 AND EXTRACT(HOUR FROM ts) < 6
    GROUP BY time
    ORDER BY time DESC
    LIMIT 1
  `);

  const totalHours = Math.round(total.minutes / 60);
  const totalDays = Math.round(total.minutes / 60 / 24);

  const MONTHS = [
    "Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember",
  ];
  const [activeYear, activeMonthNo] = activeMonth.month.split("-");
  const activeMonthLabel = `${MONTHS[Number(activeMonthNo) - 1]} ${activeYear}`;

  return NextResponse.json({
    facts: [
      {
        headline: `${totalDays} Tage`,
        text: `So lange würde es dauern, deine ${totalHours.toLocaleString("de-DE")} Stunden Musik am Stück zu hören.`,
      },
      {
        headline: `${topAllTime.plays}× ${topAllTime.track_name}`,
        text: `Dein meistgehörter Song ist von ${topAllTime.artist_name}. Zusammen sind das ${Math.round(topAllTime.minutes / 60)} Stunden.`,
      },
      repeat && repeat.max_streak >= 3 ? {
        headline: `${repeat.max_streak}× am Stück`,
        text: `„${repeat.track_name}“ von ${repeat.artist_name} lief so oft direkt hintereinander.`,
      } : null,
      {
        headline: `${oneHit.count.toLocaleString("de-DE")} Songs`,
        text: `hast du genau einmal gehört.`,
      },
      {
        headline: activeMonthLabel,
        text: `Dein stärkster Monat: ${activeMonth.plays.toLocaleString("de-DE")} Streams.`,
      },
      latest ? {
        headline: `${latest.time} Uhr`,
        text: `So spät in der Nacht lief bei dir noch Musik.`,
      } : null,
    ].filter(Boolean),
  });
}
