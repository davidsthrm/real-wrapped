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
  const playsPerSong = (diversity.total_plays / Math.max(1, diversity.unique_tracks)).toLocaleString("de-DE", {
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

  // Wochenend-Hörer: % Plays Sa+So
  const [weekend] = await query<{ ratio: number }>(`
    SELECT ROUND(100.0 *
      COUNT(*) FILTER (WHERE EXTRACT(DOW FROM ts) IN (0, 6))
      / COUNT(*), 0) AS ratio
    FROM streams WHERE ms_played >= 30000
  `);

  const traits: Trait[] = [
    {
      axis: "Vielfalt",
      value: diversityRatio,
      left: "Wiederholer",
      right: "Entdecker",
      description: `Jeder Song lief im Schnitt ${playsPerSong}-mal.`,
    },
    {
      axis: "Tageszeit",
      value: night.ratio,
      left: "Tagmensch",
      right: "Nachteule",
      description: `${night.ratio} % deiner Streams laufen zwischen 22 und 5 Uhr.`,
    },
    {
      axis: "Geduld",
      value: 100 - skip.rate,
      left: "Skipper",
      right: "Geduldig",
      description: `${skip.rate} % der gestarteten Songs brichst du nach unter 30 Sekunden ab.`,
    },
    {
      axis: "Kontrolle",
      value: 100 - shuffle.rate,
      left: "Zufallsfan",
      right: "Kurator",
      description: `${shuffle.rate} % deiner Streams laufen im Shuffle.`,
    },
    {
      axis: "Loyalität",
      value: loyalty.ratio,
      left: "Vielseitig",
      right: "Loyal",
      description: `Deine zehn meistgehörten Artists machen ${loyalty.ratio} % deiner Streams aus.`,
    },
    {
      axis: "Wochenrhythmus",
      value: weekend.ratio,
      left: "Werktagshörer",
      right: "Wochenend-Fan",
      description: `${weekend.ratio} % deiner Streams fallen auf Samstag und Sonntag.`,
    },
  ];

  let personality = "Allrounder";

  if (diversityRatio > 60 && night.ratio > 25) {
    personality = "Nachtschwärmer";
  } else if (loyalty.ratio > 65) {
    personality = "Treue Seele";
  } else if (skip.rate > 50 && shuffle.rate > 65) {
    personality = "Mood-Hunter";
  } else if (diversityRatio > 60) {
    personality = "Sammler";
  } else if (night.ratio > 30) {
    personality = "Nachteule";
  } else if (shuffle.rate < 30 && skip.rate < 30) {
    personality = "Fokus-Hörer";
  }

  return NextResponse.json({ personality, traits });
}
