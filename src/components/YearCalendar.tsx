"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatDuration, formatNumber } from "@/lib/utils";
import { heat } from "./Heatmap";
import { SectionTitle } from "./ui";
import { apiFetch } from "@/lib/local-api";

/** [date, minutes, streams, track_id, track, artist, track_streams] */
type DayRow = [string, number, number, string, string, string, number];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Monday = 0 … Sunday = 6 */
const weekdayOf = (date: Date) => (date.getDay() + 6) % 7;

function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${WEEKDAYS[weekdayOf(new Date(y, m - 1, d))]}, ${MONTHS_LONG[m - 1]} ${d}, ${y}`;
}

/** A year as a calendar: one square per day, the greener, the more music. */
export function YearCalendar() {
  const [rows, setRows] = useState<DayRow[] | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [hover, setHover] = useState<DayRow | null>(null);
  const [selected, setSelected] = useState<DayRow | null>(null);

  useEffect(() => {
    apiFetch("/api/stats/calendar")
      .then((r) => r.json())
      .then((d: { days?: DayRow[] }) => {
        const days = d.days ?? [];
        setRows(days);
        if (days.length > 0) setYear(Number(days[days.length - 1][0].slice(0, 4)));
      })
      .catch(() => setRows([]));
  }, []);

  const years = useMemo(
    () => Array.from(new Set((rows ?? []).map((r) => Number(r[0].slice(0, 4))))).sort((a, b) => b - a),
    [rows],
  );

  const view = useMemo(() => {
    if (!rows || year === null) return null;
    const byDate = new Map<string, DayRow>();
    let max = 1;
    let best: DayRow | null = null;
    for (const r of rows) {
      if (Number(r[0].slice(0, 4)) !== year) continue;
      byDate.set(r[0], r);
      if (r[1] > max) max = r[1];
      if (!best || r[1] > best[1]) best = r;
    }

    // Columns = weeks, rows = Monday to Sunday
    const offset = weekdayOf(new Date(year, 0, 1));
    const cells: Array<{ iso: string; row: DayRow | null } | null> = Array(offset).fill(null);
    const monthStarts: Array<{ month: number; column: number }> = [];
    for (let date = new Date(year, 0, 1); date.getFullYear() === year; date.setDate(date.getDate() + 1)) {
      const iso = `${year}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      if (date.getDate() === 1) {
        monthStarts.push({ month: date.getMonth(), column: Math.floor(cells.length / 7) + 1 });
      }
      cells.push({ iso, row: byDate.get(iso) ?? null });
    }
    return { cells, monthStarts, max, best, active: byDate.size, weeks: Math.ceil(cells.length / 7) };
  }, [rows, year]);

  if (!rows) return <div className="h-64 glass-card animate-pulse" />;
  if (!view || year === null) return null;

  const shown = hover ?? selected ?? view.best;

  return (
    <div className="glass-card p-6">
      <SectionTitle
        subtitle={`${view.active} days with music`}
        right={
          <select
            value={year}
            onChange={(e) => {
              setYear(Number(e.target.value));
              setSelected(null);
              setHover(null);
            }}
            className="select-pill"
            aria-label="Year"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        }
      >
        Your year, day by day
      </SectionTitle>

      <div className="overflow-x-auto no-scrollbar">
        <div className="inline-block min-w-full">
          <div
            className="grid gap-[3px] text-xs text-white/55 mb-1.5"
            style={{ gridTemplateColumns: `repeat(${view.weeks}, minmax(13px, 1fr))` }}
          >
            {view.monthStarts.map(({ month, column }) => (
              <span key={month} style={{ gridColumnStart: column }} className="whitespace-nowrap">
                {MONTHS[month]}
              </span>
            ))}
          </div>
          {/* On load and when the year changes, the year fills in week by week */}
          <div
            key={view.cells.find((c) => c !== null)?.iso}
            className="grid grid-rows-7 grid-flow-col gap-[3px]"
            style={{ gridTemplateColumns: `repeat(${view.weeks}, minmax(13px, 1fr))` }}
            onMouseLeave={() => setHover(null)}
          >
            {view.cells.map((cell, i) =>
              cell === null ? (
                <span key={i} />
              ) : (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={!cell.row}
                  onMouseEnter={() => setHover(cell.row)}
                  onFocus={() => setHover(cell.row)}
                  onClick={() => setSelected(cell.row)}
                  aria-label={
                    cell.row
                      ? `${longDate(cell.iso)}: ${cell.row[1]} minutes`
                      : `${longDate(cell.iso)}: no music`
                  }
                  className={`day-in aspect-square rounded-sm transition-transform enabled:hover:scale-150 enabled:hover:z-10 relative ${
                    selected && cell.row === selected ? "ring-2 ring-white" : ""
                  }`}
                  // Square-root scale: quiet days stay visible too
                  style={{
                    backgroundColor: heat(cell.row ? Math.sqrt(cell.row[1] / view.max) : 0),
                    animationDelay: `${Math.floor(i / 7) * 14 + (i % 7) * 6}ms`,
                  }}
                />
              ),
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 min-h-[1.5rem] text-base">
        {shown && (
          <>
            <span className="font-medium">{longDate(shown[0])}</span>
            <span className="text-night-light tabular-nums">
              {formatDuration(shown[1])}, {formatNumber(shown[2])} streams
            </span>
            <Link
              href={`/track?id=${encodeURIComponent(shown[3])}`}
              className="text-night-light hover:text-white transition-colors truncate"
            >
              most played: <span className="text-white">{shown[4]}</span> by {shown[5]}
              {shown[6] > 1 ? ` (${shown[6]}×)` : ""}
            </Link>
            {!hover && !selected && <span className="text-white/45">(your biggest day)</span>}
          </>
        )}
      </div>
    </div>
  );
}
