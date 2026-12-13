import { NextResponse, type NextRequest } from "../next-shim";
import { query } from "@/lib/db";
import { safeDecode } from "@/lib/utils";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const raw = safeDecode(id);
  const pureId = raw.includes(":") ? raw.split(":").pop() ?? raw : raw;
  const fullUri = `spotify:track:${pureId}`;

  const notPlayed = {
    track_id: pureId,
    isNew: true,
    meta: null,
    overview: {
      track_name: null,
      artist_name: null,
      plays: 0,
      minutes: 0,
      skip_count: 0,
      shuffle_count: 0,
      avg_completion: null,
      first_play: null,
      last_play: null,
      unique_days: 0,
    },
    ranking: null,
    artistRanking: null,
    byYear: [],
    heatmap: [],
    longestStreak: 0,
    peakYear: null,
  };

  const escId = pureId.replace(/'/g, "''");
  const escUri = fullUri.replace(/'/g, "''");
  const whereClause = `(track_id = '${escId}' OR track_uri = '${escUri}')`;
  const validWhereClause = `${whereClause} AND ms_played >= 30000`;

  // Cover, length etc. from the metadata table, which is empty in this version
  const [meta] = await query<{
    image_url: string | null;
    duration_ms: number | null;
    release_date: string | null;
    popularity: number | null;
  }>(`
    SELECT album_image_url AS image_url, duration_ms, release_date, popularity
    FROM track_metadata
    WHERE track_id = '${escId}' AND name IS NOT NULL
  `);

  // Completion against the real track length; without metadata, against the longest play
  const fullLength = meta?.duration_ms
    ? String(Number(meta.duration_ms))
    : `(SELECT NULLIF(MAX(ms_played), 0) FROM streams WHERE ${validWhereClause})`;

  const [overview] = await query<any>(`
    SELECT
      ANY_VALUE(track_name) AS track_name,
      ANY_VALUE(artist_name) AS artist_name,
      ANY_VALUE(album_id) AS album_id,
      ANY_VALUE(album_name) AS album_name,
      COUNT(*) FILTER (WHERE ms_played >= 30000) AS plays,
      ROUND(COALESCE(SUM(ms_played) FILTER (WHERE ms_played >= 30000), 0) / 1000.0 / 60, 0) AS minutes,
      COUNT(*) FILTER (WHERE ms_played < 30000) AS skip_count,
      COUNT(*) FILTER (WHERE shuffle AND ms_played >= 30000) AS shuffle_count,
      ROUND(
        100.0 * AVG(LEAST(ms_played, ${fullLength})) FILTER (WHERE ms_played >= 30000)
          / ${fullLength},
        1
      ) AS avg_completion,
      (MIN(ts) FILTER (WHERE ms_played >= 30000))::VARCHAR AS first_play,
      (MAX(ts) FILTER (WHERE ms_played >= 30000))::VARCHAR AS last_play,
      COUNT(DISTINCT ts::DATE) FILTER (WHERE ms_played >= 30000) AS unique_days
    FROM streams
    WHERE ${whereClause}
  `);

  const isNew = !overview || overview.plays === 0;

  if (isNew) {
    return NextResponse.json({ ...notPlayed, meta: meta ?? null });
  }

  const [ranking] = await query<any>(`
    WITH track_plays AS (
      SELECT
        COALESCE(NULLIF(track_id, ''), regexp_extract(track_uri, 'spotify:track:(.+)$', 1)) AS effective_id,
        COUNT(*) AS plays
      FROM streams
      WHERE ms_played >= 30000 AND track_uri IS NOT NULL
      GROUP BY effective_id
      HAVING effective_id IS NOT NULL
    ),
    ranked AS (
      SELECT effective_id, plays, RANK() OVER (ORDER BY plays DESC) AS rank
      FROM track_plays
    ),
    totals AS (SELECT COUNT(*) AS total FROM ranked)
    SELECT
      r.rank::INTEGER AS rank,
      t.total::INTEGER AS total_tracks,
      ROUND(100.0 * (1 - (r.rank::DOUBLE - 1) / t.total::DOUBLE), 1) AS percentile
    FROM ranked r, totals t
    WHERE r.effective_id = '${escId}'
  `);

  const [artistRanking] = await query<any>(`
    WITH track_plays AS (
      SELECT
        COALESCE(NULLIF(track_id, ''), regexp_extract(track_uri, 'spotify:track:(.+)$', 1)) AS effective_id,
        ANY_VALUE(artist_name) AS artist_name,
        COUNT(*) AS plays
      FROM streams
      WHERE ms_played >= 30000 AND track_uri IS NOT NULL
      GROUP BY effective_id
      HAVING effective_id IS NOT NULL
    ),
    ranked AS (
      SELECT effective_id, artist_name, plays,
        RANK() OVER (PARTITION BY artist_name ORDER BY plays DESC) AS rank
      FROM track_plays
    ),
    target AS (
      SELECT artist_name, rank FROM ranked WHERE effective_id = '${escId}'
    )
    SELECT
      target.rank::INTEGER AS rank,
      (SELECT COUNT(*)::INTEGER FROM ranked WHERE artist_name = target.artist_name) AS total_tracks
    FROM target
  `);

  const byYear = await query<any>(`
    SELECT EXTRACT(YEAR FROM ts)::INTEGER AS year, COUNT(*) AS plays
    FROM streams
    WHERE ${validWhereClause}
    GROUP BY year ORDER BY year
  `);

  const heatmap = await query<any>(`
    SELECT
      EXTRACT(DOW FROM ts)::INTEGER AS weekday,
      EXTRACT(HOUR FROM ts)::INTEGER AS hour,
      COUNT(*) AS plays
    FROM streams
    WHERE ${validWhereClause}
    GROUP BY weekday, hour
  `);

  const allDays = await query<{ day: string }>(`
    SELECT DISTINCT ts::DATE::VARCHAR AS day
    FROM streams
    WHERE ${validWhereClause}
    ORDER BY day
  `);

  let longestStreak = 0;
  let currentStreak = 1;
  let lastDate: Date | null = null;

  for (const { day } of allDays) {
    const d = new Date(day);
    if (lastDate) {
      const diff = (d.getTime() - lastDate.getTime()) / 86400000;
      if (diff === 1) {
        currentStreak++;
      } else {
        longestStreak = Math.max(longestStreak, currentStreak);
        currentStreak = 1;
      }
    }
    lastDate = d;
  }

  if (allDays.length > 0) {
    longestStreak = Math.max(longestStreak, currentStreak);
  }

  const peakYear = byYear.length > 0
    ? byYear.reduce((max: any, y: any) => (y.plays > max.plays ? y : max), byYear[0])
    : null;

  return NextResponse.json({
    track_id: pureId,
    isNew: false,
    meta: meta ?? null,
    overview,
    ranking: ranking ?? null,
    artistRanking: artistRanking ?? null,
    byYear,
    heatmap,
    longestStreak,
    peakYear,
  });
}
