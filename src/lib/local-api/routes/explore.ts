import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

const IMAGE_PREFIX = "https://i.scdn.co/image/";
const shortImage = (url: string | null) =>
  url ? (url.startsWith(IMAGE_PREFIX) ? url.slice(IMAGE_PREFIX.length) : url) : "";

/**
 * Kompakter Datensatz für die Filter auf den Ranglisten-Seiten. Der Browser
 * filtert und zählt selbst, damit jede Kombination ohne Server auskommt (auf
 * der Live-Seite gibt es nur statische Dateien). Aufbau siehe src/lib/explore.ts.
 *
 * Streams sind nach Track, Jahr, Wochentag und Tageszeit zusammengefasst —
 * genaue Zeitpunkte stehen nicht drin.
 */
export async function GET() {
  const artists = await query<{ name: string; image_url: string | null; genres: string | null }>(`
    SELECT
      s.artist_name AS name,
      ANY_VALUE(a.image_url) AS image_url,
      array_to_string(ANY_VALUE(a.genres), '|') AS genres
    FROM streams s
    LEFT JOIN artists a ON a.name = s.artist_name
    WHERE s.ms_played >= 30000 AND s.artist_name IS NOT NULL
    GROUP BY s.artist_name
    ORDER BY COUNT(*) DESC, s.artist_name
  `);

  const albums = await query<{
    album_id: string;
    name: string;
    artist: string | null;
    image_url: string | null;
  }>(`
    SELECT a.album_id, a.name, a.artist, a.image_url
    FROM streams s
    JOIN albums a USING (album_id)
    WHERE s.ms_played >= 30000
    GROUP BY a.album_id, a.name, a.artist, a.image_url
    ORDER BY COUNT(*) DESC, a.album_id
  `);

  const tracks = await query<{
    track_id: string;
    name: string;
    artist: string;
    album_id: string | null;
    year: number | null;
  }>(`
    SELECT
      s.track_id,
      mode(s.track_name) AS name,
      mode(s.artist_name) AS artist,
      ANY_VALUE(s.album_id) AS album_id,
      ANY_VALUE(TRY_CAST(substr(m.release_date, 1, 4) AS INTEGER)) AS year
    FROM streams s
    LEFT JOIN track_metadata m ON m.track_id = s.track_id
    WHERE s.ms_played >= 30000 AND s.track_id IS NOT NULL AND s.artist_name IS NOT NULL
    GROUP BY s.track_id
    ORDER BY COUNT(*) DESC, s.track_id
  `);

  // Tageszeit: 0 = morgens (5–11), 1 = tagsüber (11–17), 2 = abends (17–23), 3 = nachts
  const plays = await query<{
    track_id: string;
    artist: string;
    y: number;
    w: number;
    d: number;
    c: number;
    s: number;
  }>(`
    SELECT
      track_id,
      artist_name AS artist,
      EXTRACT(YEAR FROM ts)::INTEGER AS y,
      EXTRACT(ISODOW FROM ts)::INTEGER AS w,
      CASE
        WHEN EXTRACT(HOUR FROM ts) BETWEEN 5 AND 10 THEN 0
        WHEN EXTRACT(HOUR FROM ts) BETWEEN 11 AND 16 THEN 1
        WHEN EXTRACT(HOUR FROM ts) BETWEEN 17 AND 22 THEN 2
        ELSE 3
      END AS d,
      COUNT(*) AS c,
      ROUND(SUM(ms_played) / 1000.0)::INTEGER AS s
    FROM streams
    WHERE ms_played >= 30000 AND track_id IS NOT NULL AND artist_name IS NOT NULL
    GROUP BY track_id, artist_name, y, w, d
    ORDER BY track_id, artist_name, y, w, d
  `);

  const genres: string[] = [];
  const genreIndex = new Map<string, number>();
  const artistIndex = new Map(artists.map((a, i) => [a.name, i]));
  const albumIndex = new Map(albums.map((a, i) => [a.album_id, i]));
  const trackIndex = new Map(tracks.map((t, i) => [t.track_id, i]));

  const columns = { t: [], a: [], y: [], w: [], d: [], c: [], s: [] } as Record<string, number[]>;
  for (const p of plays) {
    columns.t.push(trackIndex.get(p.track_id)!);
    columns.a.push(artistIndex.get(p.artist)!);
    columns.y.push(p.y);
    columns.w.push(p.w);
    columns.d.push(p.d);
    columns.c.push(p.c);
    columns.s.push(p.s);
  }

  return NextResponse.json({
    imagePrefix: IMAGE_PREFIX,
    artists: artists.map((a) => [
      a.name,
      shortImage(a.image_url),
      (a.genres ? a.genres.split("|") : []).map((g) => {
        if (!genreIndex.has(g)) {
          genreIndex.set(g, genres.length);
          genres.push(g);
        }
        return genreIndex.get(g)!;
      }),
    ]),
    albums: albums.map((a) => [a.album_id, a.name, a.artist ?? "", shortImage(a.image_url)]),
    tracks: tracks.map((t) => [
      t.track_id,
      t.name,
      artistIndex.get(t.artist) ?? -1,
      t.album_id ? (albumIndex.get(t.album_id) ?? -1) : -1,
      t.year ?? 0,
    ]),
    genres,
    plays: columns,
  });
}
