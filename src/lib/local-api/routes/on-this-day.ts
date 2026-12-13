import { NextResponse, type NextRequest } from "../next-shim";
import { query } from "@/lib/db";

interface Item {
  year: number;
  track_name: string;
  artist_name: string;
  track_id: string;
  plays: number;
  image_url: string | null;
}

/** Today's date in this browser's time zone. */
function today(): { month: number; day: number } {
  const now = new Date();
  return { month: now.getMonth() + 1, day: now.getDate() };
}

/**
 * Was hast du heute (gleiches Datum) in vergangenen Jahren gehört?
 *
 * Mit ?all=1 kommen alle Tage des Jahres als { "Monat-Tag": items }. Das wird
 * als on-this-day.json exportiert, damit Production jeden Tag das aktuelle
 * Datum zeigt und nicht den Tag des Exports.
 */
export async function GET(req: NextRequest) {
  const { month, day } = today();
  const date = `${day}.${month}.`;

  const all = req.nextUrl.searchParams.get("all") === "1";
  const dayFilter = all
    ? ""
    : `AND EXTRACT(MONTH FROM ts) = ${month} AND EXTRACT(DAY FROM ts) = ${day}`;

  const rows = await query<Item & { month: number; day: number }>(`
    WITH yearly_plays AS (
      SELECT
        EXTRACT(MONTH FROM ts)::INTEGER AS month,
        EXTRACT(DAY FROM ts)::INTEGER AS day,
        EXTRACT(YEAR FROM ts)::INTEGER AS year,
        track_name,
        artist_name,
        track_id,
        COUNT(*) AS plays
      FROM streams
      WHERE ms_played >= 30000
        ${dayFilter}
      GROUP BY month, day, year, track_name, artist_name, track_id
    ),
    ranked AS (
      SELECT
        *,
        ROW_NUMBER() OVER (
          PARTITION BY month, day, year ORDER BY plays DESC, track_name
        ) AS rn
      FROM yearly_plays
    )
    SELECT
      r.month, r.day, r.year, r.track_name, r.artist_name, r.track_id, r.plays,
      m.album_image_url AS image_url
    FROM ranked r
    LEFT JOIN track_metadata m ON m.track_id = r.track_id
    WHERE r.rn <= 3
    ORDER BY r.month, r.day, r.year DESC, r.plays DESC, r.track_name
  `);

  if (all) {
    const days: Record<string, Item[]> = {};
    for (const { month, day, ...item } of rows) {
      (days[`${month}-${day}`] ??= []).push(item);
    }
    return NextResponse.json(days);
  }

  return NextResponse.json({
    date,
    items: rows.map(({ month, day, ...item }) => item),
  });
}
