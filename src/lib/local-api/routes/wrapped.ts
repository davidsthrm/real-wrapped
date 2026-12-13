import { NextResponse, type NextRequest } from "../next-shim";
import { query } from "@/lib/db";
import { listeningAge } from "@/lib/listeningAge";

/**
 * Jahresrückblick. Bilder kommen aus den beim Import gecachten
 * Spotify-Metadaten, es ist also kein Login nötig.
 */
export async function GET(req: NextRequest) {
  const year = parseInt(
    req.nextUrl.searchParams.get("year") ?? new Date().getFullYear().toString(),
    10,
  );
  if (!Number.isInteger(year)) {
    return NextResponse.json({ error: "invalid_year" }, { status: 400 });
  }

  // Gezählt wird wie bei Spotify: ein Stream ab 30 Sekunden. Die Hörzeit dagegen
  // umfasst jede gespielte Minute — aber über das ganze Jahr, nicht nur bis Mitte November.
  const allOfYear = `EXTRACT(YEAR FROM s.ts) = ${year}`;
  const inYear = `${allOfYear} AND s.ms_played >= 30000`;
  /** Spotifys Wrapped-Zeitraum endet am 15. November */
  const spotifyCutoff = `${year}-11-16`;

  const [overview] = await query<{
    total_plays: number;
    total_minutes: number;
    spotify_minutes: number;
    unique_tracks: number;
    unique_artists: number;
    active_days: number;
    last_day: string;
  }>(`
    SELECT
      COUNT(*) FILTER (WHERE s.ms_played >= 30000) AS total_plays,
      ROUND(COALESCE(SUM(s.ms_played), 0) / 1000.0 / 60, 0) AS total_minutes,
      ROUND(COALESCE(SUM(s.ms_played) FILTER (WHERE s.ts < DATE '${spotifyCutoff}'), 0) / 1000.0 / 60, 0)
        AS spotify_minutes,
      COUNT(DISTINCT s.track_uri) FILTER (WHERE s.ms_played >= 30000) AS unique_tracks,
      COUNT(DISTINCT s.artist_name) FILTER (WHERE s.ms_played >= 30000) AS unique_artists,
      COUNT(DISTINCT s.ts::DATE) FILTER (WHERE s.ms_played >= 30000) AS active_days,
      MAX(s.ts)::DATE::VARCHAR AS last_day
    FROM streams s
    WHERE ${allOfYear}
  `);

  if (!overview || overview.total_plays === 0) {
    return NextResponse.json({ error: "no_data", year }, { status: 404 });
  }

  const topTracks = await query<{
    track_name: string;
    artist_name: string;
    track_id: string;
    plays: number;
    image_url: string | null;
    first_play: string | null;
  }>(`
    WITH first_plays AS (
      SELECT track_id, MIN(ts) AS first_play
      FROM streams
      WHERE ms_played >= 30000 AND track_id IS NOT NULL
      GROUP BY track_id
    )
    SELECT
      ANY_VALUE(s.track_name) AS track_name,
      ANY_VALUE(s.artist_name) AS artist_name,
      s.track_id,
      COUNT(*) AS plays,
      ANY_VALUE(m.album_image_url) AS image_url,
      ANY_VALUE(f.first_play)::VARCHAR AS first_play
    FROM streams s
    LEFT JOIN track_metadata m ON m.track_id = s.track_id
    LEFT JOIN first_plays f ON f.track_id = s.track_id
    WHERE ${inYear} AND s.track_id IS NOT NULL
    GROUP BY s.track_id
    ORDER BY plays DESC, s.track_id
    LIMIT 5
  `);

  const topArtists = await query<{
    artist_name: string;
    plays: number;
    minutes: number;
    image_url: string | null;
  }>(`
    SELECT
      s.artist_name,
      COUNT(*) AS plays,
      ROUND(SUM(s.ms_played) / 1000.0 / 60, 0) AS minutes,
      ANY_VALUE(a.image_url) AS image_url
    FROM streams s
    LEFT JOIN artists a ON a.name = s.artist_name
    WHERE ${inYear} AND s.artist_name IS NOT NULL
    GROUP BY s.artist_name
    ORDER BY plays DESC, s.artist_name
    LIMIT 5
  `);

  const topAlbums = await query<{
    album_id: string;
    album_name: string;
    artist_name: string;
    plays: number;
    image_url: string | null;
  }>(`
    SELECT
      a.album_id,
      a.name AS album_name,
      a.artist AS artist_name,
      COUNT(*) AS plays,
      a.image_url
    FROM streams s
    JOIN albums a USING (album_id)
    WHERE ${inYear}
    GROUP BY a.album_id, a.name, a.artist, a.image_url
    ORDER BY plays DESC, a.album_id
    LIMIT 3
  `);

  const topGenres = await query<{ genre: string; plays: number }>(`
    WITH artist_genres AS (
      SELECT name, UNNEST(genres) AS genre FROM artists
    )
    SELECT g.genre, COUNT(*) AS plays
    FROM streams s
    JOIN artist_genres g ON g.name = s.artist_name
    WHERE ${inYear}
    GROUP BY g.genre
    ORDER BY plays DESC, g.genre
    LIMIT 5
  `);

  const [topDay] = await query<{ day: string; plays: number; minutes: number }>(`
    SELECT
      s.ts::DATE::VARCHAR AS day,
      COUNT(*) AS plays,
      ROUND(SUM(s.ms_played) / 1000.0 / 60, 0) AS minutes
    FROM streams s
    WHERE ${inYear}
    GROUP BY day
    ORDER BY plays DESC, day
    LIMIT 1
  `);

  const [topHour] = await query<{ hour: number; plays: number }>(`
    SELECT EXTRACT(HOUR FROM s.ts)::INTEGER AS hour, COUNT(*) AS plays
    FROM streams s
    WHERE ${inYear}
    GROUP BY hour
    ORDER BY plays DESC, hour
    LIMIT 1
  `);

  const byMonth = await query<{ month: number; minutes: number }>(`
    SELECT
      EXTRACT(MONTH FROM s.ts)::INTEGER AS month,
      ROUND(SUM(s.ms_played) / 1000.0 / 60, 0) AS minutes
    FROM streams s
    WHERE ${allOfYear}
    GROUP BY month
    ORDER BY month
  `);

  // Entdeckung des Jahres: in diesem Jahr zum ersten Mal gehört, am häufigsten gespielt
  const [firstDiscovery] = await query<{
    artist_name: string;
    first_play: string;
    plays: number;
    image_url: string | null;
  }>(`
    WITH first_plays AS (
      SELECT artist_name, MIN(ts) AS first_play
      FROM streams
      WHERE ms_played >= 30000 AND artist_name IS NOT NULL
      GROUP BY artist_name
    )
    SELECT
      s.artist_name,
      f.first_play::VARCHAR AS first_play,
      COUNT(*) AS plays,
      ANY_VALUE(a.image_url) AS image_url
    FROM streams s
    JOIN first_plays f USING (artist_name)
    LEFT JOIN artists a ON a.name = s.artist_name
    WHERE EXTRACT(YEAR FROM f.first_play) = ${year} AND ${inYear}
    GROUP BY s.artist_name, f.first_play
    ORDER BY plays DESC, s.artist_name
    LIMIT 1
  `);

  // Wie viele Genres insgesamt
  const [genreCount] = await query<{ genres: number }>(`
    WITH artist_genres AS (
      SELECT name, UNNEST(genres) AS genre FROM artists
    )
    SELECT COUNT(DISTINCT g.genre) AS genres
    FROM streams s
    JOIN artist_genres g ON g.name = s.artist_name
    WHERE ${inYear}
  `);

  // Der erste Song des Jahres
  const [introTrack] = await query<{
    track_name: string;
    artist_name: string;
    track_id: string | null;
    ts: string;
    image_url: string | null;
  }>(`
    SELECT s.track_name, s.artist_name, s.track_id, s.ts::VARCHAR AS ts, m.album_image_url AS image_url
    FROM streams s
    LEFT JOIN track_metadata m ON m.track_id = s.track_id
    WHERE ${inYear} AND s.track_name IS NOT NULL
    ORDER BY s.ts
    LIMIT 1
  `);

  // Karten der Top-Artists: seit wann, Lieblingssong, wie viele Songs, an wie vielen Tagen
  const artistCards = await Promise.all(
    topArtists.map(async (a) => {
      const name = a.artist_name.replace(/'/g, "''");
      const [facts] = await query<{ tracks: number; days: number; first_play: string }>(`
        SELECT
          COUNT(DISTINCT s.track_id) FILTER (WHERE ${inYear}) AS tracks,
          COUNT(DISTINCT s.ts::DATE) FILTER (WHERE ${inYear}) AS days,
          MIN(s.ts)::VARCHAR AS first_play
        FROM streams s
        WHERE s.artist_name = '${name}' AND s.ms_played >= 30000
      `);
      const [song] = await query<{ track_name: string; plays: number }>(`
        SELECT ANY_VALUE(s.track_name) AS track_name, COUNT(*) AS plays
        FROM streams s
        WHERE ${inYear} AND s.artist_name = '${name}' AND s.track_id IS NOT NULL
        GROUP BY s.track_id
        ORDER BY plays DESC, s.track_id
        LIMIT 1
      `);
      return { ...a, ...facts, top_track: song ?? null };
    }),
  );

  // Deine Ära: die fünf Erscheinungsjahre, aus denen am meisten lief
  const byRelease = await query<{ release_year: number; plays: number; tracks: number }>(`
    SELECT
      TRY_CAST(LEFT(m.release_date, 4) AS INTEGER) AS release_year,
      COUNT(*) AS plays,
      COUNT(DISTINCT s.track_id) AS tracks
    FROM streams s
    JOIN track_metadata m ON m.track_id = s.track_id
    WHERE ${inYear} AND m.release_date IS NOT NULL
    GROUP BY release_year
    HAVING release_year > 1900
  `);
  const releasePlays = byRelease.reduce((sum, r) => sum + r.plays, 0);
  let era: { from: number; to: number; share: number; current_share: number } | null = null;
  if (releasePlays > 0) {
    const plays = new Map(byRelease.map((r) => [r.release_year, r.plays]));
    const years = byRelease.map((r) => r.release_year);
    for (let from = Math.min(...years); from <= Math.max(...years) - 4; from++) {
      let sum = 0;
      for (let y = from; y < from + 5; y++) sum += plays.get(y) ?? 0;
      if (!era || sum > era.share) era = { from, to: from + 4, share: sum, current_share: 0 };
    }
    if (era) {
      era.share = Math.round((100 * era.share) / releasePlays);
      era.current_share = Math.round((100 * (plays.get(year) ?? 0)) / releasePlays);
    }
  }

  return NextResponse.json({
    year,
    overview,
    introTrack: introTrack ?? null,
    genreCount: genreCount?.genres ?? 0,
    era,
    listeningAge: listeningAge(year, byRelease),
    topTracks,
    topArtists: artistCards,
    topAlbums,
    topGenres,
    topDay: topDay ?? null,
    topHour: topHour ?? null,
    byMonth,
    firstDiscovery: firstDiscovery ?? null,
  });
}
