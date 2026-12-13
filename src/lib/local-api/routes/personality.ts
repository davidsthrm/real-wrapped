import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

interface Trait {
  axis: string;
  value: number;
  left: string;
  right: string;
  description: string;
}

export async function GET() {
  const [diversity] = await query<{ unique_tracks: number; total_plays: number }>(`
    SELECT COUNT(DISTINCT track_uri) AS unique_tracks, COUNT(*) AS total_plays
    FROM streams WHERE ms_played >= 30000
  `);
  const diversityRatio = Math.min(100, Math.round((diversity.unique_tracks / diversity.total_plays) * 200));
  const playsPerSong = (diversity.total_plays / Math.max(1, diversity.unique_tracks)).toLocaleString("en-US", {
    maximumFractionDigits: 1,
  });

  const [night] = await query<{ ratio: number }>(`
    SELECT ROUND(100.0 *
      COUNT(*) FILTER (WHERE EXTRACT(HOUR FROM ts) >= 22 OR EXTRACT(HOUR FROM ts) < 5)
      / COUNT(*), 0) AS ratio
    FROM streams WHERE ms_played >= 30000
  `);

  const [skip] = await query<{ rate: number }>(`
    SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE ms_played < 30000) / COUNT(*), 0) AS rate
    FROM streams
  `);

  const [shuffle] = await query<{ rate: number }>(`
    SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE shuffle) / COUNT(*), 0) AS rate
    FROM streams WHERE ms_played >= 30000
  `);

  const [loyalty] = await query<{ ratio: number }>(`
    WITH top10 AS (
      SELECT artist_name FROM streams
      WHERE ms_played >= 30000 AND artist_name IS NOT NULL
      GROUP BY artist_name ORDER BY COUNT(*) DESC LIMIT 10
    )
    SELECT ROUND(100.0 *
      (SELECT COUNT(*) FROM streams s WHERE s.ms_played >= 30000 AND s.artist_name IN (SELECT artist_name FROM top10))
      / COUNT(*), 0) AS ratio
    FROM streams WHERE ms_played >= 30000
  `);

  // Weekend listener: % of plays on Sat and Sun
  const [weekend] = await query<{ ratio: number }>(`
    SELECT ROUND(100.0 *
      COUNT(*) FILTER (WHERE EXTRACT(DOW FROM ts) IN (0, 6))
      / COUNT(*), 0) AS ratio
    FROM streams WHERE ms_played >= 30000
  `);

  const traits: Trait[] = [
    {
      axis: "Variety",
      value: diversityRatio,
      left: "Repeater",
      right: "Explorer",
      description: `On average, every song played ${playsPerSong} times.`,
    },
    {
      axis: "Time of day",
      value: night.ratio,
      left: "Day person",
      right: "Night owl",
      description: `${night.ratio}% of your streams play between 10 PM and 5 AM.`,
    },
    {
      axis: "Patience",
      value: 100 - skip.rate,
      left: "Skipper",
      right: "Patient",
      description: `You stop ${skip.rate}% of the songs you start within 30 seconds.`,
    },
    {
      axis: "Control",
      value: 100 - shuffle.rate,
      left: "Shuffle fan",
      right: "Curator",
      description: `${shuffle.rate}% of your streams play on shuffle.`,
    },
    {
      axis: "Loyalty",
      value: loyalty.ratio,
      left: "Wide-ranging",
      right: "Loyal",
      description: `Your ten most played artists make up ${loyalty.ratio}% of your streams.`,
    },
    {
      axis: "Weekly rhythm",
      value: weekend.ratio,
      left: "Weekday listener",
      right: "Weekend fan",
      description: `${weekend.ratio}% of your streams fall on Saturday and Sunday.`,
    },
  ];

  let personality = "All-rounder";

  if (diversityRatio > 60 && night.ratio > 25) {
    personality = "Night explorer";
  } else if (loyalty.ratio > 65) {
    personality = "Loyal soul";
  } else if (skip.rate > 50 && shuffle.rate > 65) {
    personality = "Mood hunter";
  } else if (diversityRatio > 60) {
    personality = "Collector";
  } else if (night.ratio > 30) {
    personality = "Night owl";
  } else if (shuffle.rate < 30 && skip.rate < 30) {
    personality = "Focused listener";
  }

  return NextResponse.json({ personality, traits });
}
