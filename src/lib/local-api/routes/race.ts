import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

const TOP = 10;
const WINDOW = 6;

/**
 * Daten für das Artist-Rennen: Streams pro Monat für alle Artists, die
 * irgendwann unter den Top 10 waren — insgesamt oder in einem
 * 6-Monats-Fenster. Die Rangfolge pro Monat berechnet der Browser.
 */
export async function GET() {
  const rows = await query<{ month: string; artist: string; plays: number }>(`
    SELECT strftime(ts, '%Y-%m') AS month, artist_name AS artist, COUNT(*) AS plays
    FROM streams
    WHERE ms_played >= 30000 AND artist_name IS NOT NULL
    GROUP BY month, artist
    ORDER BY month
  `);
  if (rows.length === 0) return NextResponse.json({ months: [], artists: [], plays: [] });

  // Lückenlose Monatsliste vom ersten bis zum letzten Monat
  const months: string[] = [];
  const [firstYear, firstMonth] = rows[0].month.split("-").map(Number);
  const [lastYear, lastMonth] = rows[rows.length - 1].month.split("-").map(Number);
  for (let y = firstYear, m = firstMonth; y < lastYear || (y === lastYear && m <= lastMonth); ) {
    months.push(`${y}-${String(m).padStart(2, "0")}`);
    if (++m > 12) {
      m = 1;
      y++;
    }
  }
  const monthIndex = new Map(months.map((m, i) => [m, i]));

  const monthly = new Map<string, number[]>();
  for (const r of rows) {
    if (!monthly.has(r.artist)) monthly.set(r.artist, new Array(months.length).fill(0));
    monthly.get(r.artist)![monthIndex.get(r.month)!] = r.plays;
  }

  // Wer war in irgendeinem Monat vorne dabei?
  const names = Array.from(monthly.keys());
  const total = new Map(names.map((n) => [n, 0]));
  const keep = new Set<string>();
  for (let i = 0; i < months.length; i++) {
    const rolling = new Map<string, number>();
    for (const name of names) {
      const plays = monthly.get(name)!;
      total.set(name, total.get(name)! + plays[i]);
      let sum = 0;
      for (let j = Math.max(0, i - WINDOW + 1); j <= i; j++) sum += plays[j];
      rolling.set(name, sum);
    }
    for (const score of [total, rolling]) {
      names
        .filter((n) => score.get(n)! > 0)
        .sort((a, b) => score.get(b)! - score.get(a)! || a.localeCompare(b))
        .slice(0, TOP)
        .forEach((n) => keep.add(n));
    }
  }

  const kept = names.filter((n) => keep.has(n));
  const images = await query<{ name: string; image_url: string | null }>(`
    SELECT name, image_url FROM artists
    WHERE name IN (${kept.map((n) => `'${n.replace(/'/g, "''")}'`).join(",")})
  `);
  const imageOf = new Map(images.map((a) => [a.name, a.image_url]));

  return NextResponse.json({
    months,
    artists: kept.map((name) => ({ name, image_url: imageOf.get(name) ?? null })),
    plays: kept.map((name) => monthly.get(name)!),
  });
}
