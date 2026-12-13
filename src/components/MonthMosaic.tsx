"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Music, User } from "lucide-react";
import { formatNumber } from "@/lib/utils";
import { Artwork, SectionTitle } from "./ui";
import { apiFetch } from "@/lib/local-api";

interface Month {
  month: string;
  artist: { name: string; plays: number; image_url: string | null };
  track: {
    track_id: string;
    name: string;
    artist: string;
    plays: number;
    image_url: string | null;
  } | null;
}

type Mode = "artist" | "track";

const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const MONTHS_LONG = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];

interface Cell {
  key: string;
  label: string;
  name: string;
  detail: string;
  plays: number;
  image: string | null;
  href: string;
}

function cellOf(m: Month, mode: Mode): Cell | null {
  const [year, month] = m.month.split("-");
  const label = `${MONTHS_LONG[Number(month) - 1]} ${year}`;
  if (mode === "artist") {
    return {
      key: m.artist.name,
      label,
      name: m.artist.name,
      detail: "",
      plays: m.artist.plays,
      image: m.artist.image_url,
      href: `/artist?name=${encodeURIComponent(m.artist.name)}`,
    };
  }
  if (!m.track) return null;
  return {
    key: m.track.track_id,
    label,
    name: m.track.name,
    detail: m.track.artist,
    plays: m.track.plays,
    image: m.track.image_url,
    href: `/track?id=${encodeURIComponent(m.track.track_id)}`,
  };
}

const FADE_RIGHT = "linear-gradient(to right, #000 calc(100% - 3rem), transparent)";

/** Jeder Monat als Bild: der Artist oder Song, der ihn bestimmt hat. */
export function MonthMosaic() {
  const [data, setData] = useState<Month[] | null>(null);
  const [mode, setMode] = useState<Mode>("artist");
  const [hover, setHover] = useState<Cell | null>(null);

  useEffect(() => {
    apiFetch("/api/stats/monthly-top")
      .then((r) => r.json())
      .then((d) => setData(Array.isArray(d) ? d : []))
      .catch(() => setData([]));
  }, []);

  // Auf dem Handy ist das Raster breiter als die Karte: Der rechte Rand läuft aus, solange dort noch Monate warten
  const scroller = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const measure = useCallback(() => {
    const el = scroller.current;
    if (el) setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, data]);

  const { years, cells, leaders } = useMemo(() => {
    const cells = new Map<string, Cell>();
    const wins = new Map<string, { cell: Cell; months: number }>();
    for (const m of data ?? []) {
      const cell = cellOf(m, mode);
      if (!cell) continue;
      cells.set(m.month, cell);
      const entry = wins.get(cell.key) ?? { cell, months: 0 };
      entry.months += 1;
      wins.set(cell.key, entry);
    }
    const years = Array.from(new Set((data ?? []).map((m) => m.month.slice(0, 4)))).sort().reverse();
    const leaders = Array.from(wins.values())
      .sort((a, b) => b.months - a.months || b.cell.plays - a.cell.plays)
      .slice(0, 5);
    return { years, cells, leaders };
  }, [data, mode]);

  if (!data) return <div className="h-96 glass-card animate-pulse" />;
  if (data.length === 0) return null;

  const icon = mode === "artist" ? User : Music;

  return (
    <div className="glass-card p-6">
      <SectionTitle
        subtitle={
          hover ? (
            <>
              <span className="text-white font-medium">{hover.label}</span> · {hover.name}
              {hover.detail ? ` · ${hover.detail}` : ""} · {formatNumber(hover.plays)} Streams
            </>
          ) : (
            "Wer jeden Monat am häufigsten lief"
          )
        }
        right={
          <div className="segmented" role="group" aria-label="Ansicht">
            <button type="button" aria-pressed={mode === "artist"} onClick={() => setMode("artist")}>
              Artists
            </button>
            <button type="button" aria-pressed={mode === "track"} onClick={() => setMode("track")}>
              Songs
            </button>
          </div>
        }
      >
        {mode === "artist" ? "Artist des Monats" : "Song des Monats"}
      </SectionTitle>

      <div className="grid lg:grid-cols-[minmax(0,46rem)_minmax(0,1fr)] gap-8 lg:gap-12 items-start">
        <div
          ref={scroller}
          onScroll={measure}
          className="overflow-x-auto no-scrollbar"
          style={more ? { maskImage: FADE_RIGHT, WebkitMaskImage: FADE_RIGHT } : undefined}
        >
          {/* Unter 1024 px sind die Zellen 44 px groß (Tippfläche); auf dem Handy scrollt das Raster seitlich */}
          <div className="min-w-[40rem] lg:min-w-[30rem]" onMouseLeave={() => setHover(null)}>
            <div className="grid grid-cols-[2.75rem_repeat(12,minmax(0,1fr))] gap-1.5 mb-1.5 text-xs text-white/55">
              <span />
              {MONTHS.map((m) => (
                <span key={m} className="text-center">
                  {m}
                </span>
              ))}
            </div>
            {years.map((year) => (
              <div
                key={year}
                className="grid grid-cols-[2.75rem_repeat(12,minmax(0,1fr))] gap-1.5 mb-1.5 items-center"
              >
                <span className="text-sm text-night-light tabular-nums">{year}</span>
                {MONTHS.map((_, i) => {
                  const cell = cells.get(`${year}-${String(i + 1).padStart(2, "0")}`);
                  if (!cell) {
                    return <span key={i} className="aspect-square rounded-full bg-white/[0.03]" />;
                  }
                  return (
                    <Link
                      key={i}
                      href={cell.href}
                      onMouseEnter={() => setHover(cell)}
                      onFocus={() => setHover(cell)}
                      aria-label={`${cell.label}: ${cell.name}`}
                      className={`aspect-square overflow-hidden bg-white/[0.06] transition-transform duration-200 hover:scale-[1.18] hover:z-10 relative shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] rounded-md ${hover && hover.key !== cell.key ? "opacity-40" : ""}`}
                      style={{ transitionProperty: "transform, opacity" }}
                    >
                      {cell.image && (
                        <img src={cell.image} alt="" loading="lazy" className="w-full h-full object-cover" />
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="label mb-2">Am häufigsten vorn</div>
          <div className="space-y-0.5">
            {leaders.map(({ cell, months }) => (
              <Link
                key={cell.key}
                href={cell.href}
                onMouseEnter={() => setHover(cell)}
                onMouseLeave={() => setHover(null)}
                className="row group !px-2"
              >
                <Artwork src={cell.image} alt="" icon={icon} />
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">{cell.name}</div>
                  {cell.detail && (
                    <div className="text-sm text-night-light truncate">{cell.detail}</div>
                  )}
                </div>
                <div className="text-base tabular-nums flex-shrink-0">
                  {months}
                  <span className="text-night-light text-sm ml-1">
                    {months === 1 ? "Monat" : "Monate"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
