"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type TouchEvent,
} from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Music, User, Disc3, Download } from "lucide-react";
import { FastAverageColor } from "fast-average-color";
import { downloadPoster } from "@/lib/poster";
import { cn, formatNumber, titleCase } from "@/lib/utils";
import { apiFetch } from "@/lib/local-api";

interface WrappedData {
  year: number;
  overview: {
    total_plays: number;
    total_minutes: number;
    unique_tracks: number;
    unique_artists: number;
    active_days: number;
    /** Minutes up to November 15, as far as Spotify's Wrapped counts */
    spotify_minutes: number;
    last_day: string;
  };
  introTrack: {
    track_name: string;
    artist_name: string;
    track_id: string | null;
    ts: string;
    image_url: string | null;
  } | null;
  genreCount: number;
  era: { from: number; to: number; share: number; current_share: number } | null;
  /** Null without release years, which this version doesn't have */
  listeningAge?: { age: number; from: number; to: number; factor: number } | null;
  topTracks: Array<{
    track_name: string;
    artist_name: string;
    track_id: string;
    plays: number;
    image_url: string | null;
    first_play: string | null;
  }>;
  topArtists: Array<{
    artist_name: string;
    plays: number;
    minutes: number;
    image_url: string | null;
    tracks: number;
    days: number;
    first_play: string;
    top_track: { track_name: string; plays: number } | null;
  }>;
  topAlbums: Array<{
    album_id: string;
    album_name: string;
    artist_name: string;
    plays: number;
    image_url: string | null;
  }>;
  topGenres: Array<{ genre: string; plays: number }>;
  topDay: { day: string; plays: number; minutes: number } | null;
  topHour: { hour: number; plays: number } | null;
  byMonth: Array<{ month: number; minutes: number }>;
  firstDiscovery: {
    artist_name: string;
    first_play: string;
    plays: number;
    image_url: string | null;
  } | null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "2023-01-08 …" → "January 2023" */
const monthYear = (input: string) =>
  `${MONTHS_LONG[Number(input.slice(5, 7)) - 1]} ${input.slice(0, 4)}`;

/** "2025-08-04 …" → { day: "August 4", year: "2025" } */
function longDate(input: string) {
  const [y, m, d] = input.slice(0, 10).split("-").map(Number);
  return { day: `${MONTHS_LONG[m - 1]} ${d}`, year: String(y) };
}

interface Props {
  year: number;
  /** The year before, if it has data: for the comparison lines */
  previousYear?: number;
  onClose: () => void;
}

interface Slide {
  key: string;
  /** Images that can tint the slide: the first colorful one wins */
  images: Array<string | null | undefined>;
  node: ReactNode;
}

// ─── Color ────────────────────────────────────────────────────

interface Palette {
  bg: string;
  accent: string;
}

/** No image (always the case in this version) or a gray cover: neutral dark with a purple accent */
const NEUTRAL: Palette = { bg: "#121212", accent: "#9580FF" };

/**
 * A cover's main color becomes the slide's backdrop: same hue, dark enough
 * for white text to stay readable, plus a light accent.
 */
function paletteOf(rgb: string | undefined): Palette {
  if (!rgb) return NEUTRAL;
  const [r, g, b] = rgb.split(",").map((v) => Number(v) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d < 0.06) return NEUTRAL;
  const s = d / (1 - Math.abs(2 * l - 1));
  if (s < 0.12) return NEUTRAL;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = Math.round(h * 60 + 360) % 360;
  // Pale covers get a bit more color, loud ones a bit less
  const sat = Math.round(Math.min(Math.max(s, 0.42), 0.68) * 100);
  return { bg: `hsl(${h} ${sat}% 14%)`, accent: `hsl(${h} ${Math.max(sat, 60)}% 78%)` };
}

/** Main color per image URL, computed once for all slides. */
function useTints(urls: Array<string | null | undefined>): Record<string, string> {
  const [tints, setTints] = useState<Record<string, string>>({});
  const key = [...new Set(urls.filter(Boolean))].join("\n");

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const fac = new FastAverageColor();
    for (const url of key.split("\n")) {
      fac
        .getColorAsync(url, { algorithm: "dominant", ignoredColor: [[0, 0, 0, 255, 40]] })
        .then((c) => {
          if (!cancelled) setTints((t) => ({ ...t, [url]: `${c.value[0]},${c.value[1]},${c.value[2]}` }));
        })
        .catch(() => {
          // Image not readable: the slide stays neutral
        });
    }
    return () => {
      cancelled = true;
      fac.destroy();
    };
  }, [key]);

  return tints;
}

// ─── Comparison with the previous year ────────────────────────────────

/** How many days of the year the data covers (a year in progress is shorter). */
function daysCovered(o: WrappedData["overview"]): number {
  if (!o.last_day) return 365;
  const [y, m, d] = o.last_day.slice(0, 10).split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86_400_000);
}

/** Listening time per calendar day, so a year in progress compares fairly with a full one. */
const minutesPerDay = (o: WrappedData["overview"]) => o.total_minutes / Math.max(daysCovered(o), 1);

function duration(minutes: number): string {
  const total = Math.round(minutes);
  if (total < 60) return `${total} minutes`;
  return `${Math.floor(total / 60)} h ${total % 60} min`;
}

async function loadYear(year: number): Promise<WrappedData> {
  const res = await apiFetch(`/api/stats/wrapped?year=${year}`);
  if (!res.ok) throw new Error(`wrapped ${res.status}`);
  return res.json();
}

/**
 * Year review as a full-screen story: one point per slide, each slide in the
 * color of its cover. Move on with the button, arrow keys, space or a swipe.
 */
export function WrappedModal({ year, previousYear, onClose }: Props) {
  const [data, setData] = useState<WrappedData | null>(null);
  const [prevData, setPrevData] = useState<WrappedData | null>(null);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    root.current?.focus();
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadYear(year)
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [year]);

  // The previous year is optional: without it, only the comparison lines drop out
  useEffect(() => {
    if (!previousYear) return;
    let cancelled = false;
    loadYear(previousYear)
      .then((d) => {
        if (!cancelled && d.overview?.total_minutes > 0) setPrevData(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [previousYear]);

  const slides = useMemo<Slide[]>(() => {
    if (!data) return [];
    // The year's color: the top artist's image, or for a black-and-white photo the
    // cover of the top song or album. Number slides return to it.
    const lead = [data.topArtists[0]?.image_url, data.topTracks[0]?.image_url, data.topAlbums[0]?.image_url];
    const list: Slide[] = [{ key: "intro", images: lead, node: <IntroSlide data={data} /> }];
    if (data.introTrack) {
      list.push({ key: "first", images: [data.introTrack.image_url, ...lead], node: <FirstSongSlide data={data} /> });
    }
    list.push({ key: "time", images: lead, node: <TimeSlide data={data} prev={prevData} /> });
    if (data.topArtists.length > 0) {
      list.push({
        key: "artist",
        images: lead,
        node: <ArtistSlide data={data} prev={prevData} />,
      });
    }
    if (data.topTracks.length > 0) {
      list.push({ key: "tracks", images: [data.topTracks[0].image_url, ...lead], node: <TracksSlide data={data} /> });
    }
    if (data.topGenres.length > 0 || data.topAlbums.length > 0) {
      list.push({ key: "sound", images: [data.topAlbums[0]?.image_url, ...lead], node: <SoundSlide data={data} /> });
    }
    if (data.era) list.push({ key: "era", images: lead, node: <EraSlide data={data} /> });
    if (data.listeningAge) list.push({ key: "age", images: lead, node: <AgeSlide data={data} /> });
    if (data.topDay) list.push({ key: "day", images: lead, node: <DaySlide data={data} /> });
    list.push({
      key: "discovery",
      images: [data.firstDiscovery?.image_url, ...lead],
      node: <DiscoverySlide data={data} />,
    });
    list.push({ key: "outro", images: lead, node: <OutroSlide data={data} /> });
    return list;
  }, [data, prevData]);

  const last = slides.length - 1;
  const next = useCallback(() => setIndex((i) => Math.min(i + 1, Math.max(last, 0))), [last]);
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        next();
      }
      if (e.key === "ArrowLeft") prev();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, next, prev]);

  // Keep the page behind from scrolling
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // Swipe: only clearly horizontal moves, so scrolling in long slides still works
  function onTouchStart(e: TouchEvent) {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  }
  function onTouchEnd(e: TouchEvent) {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) next();
    else prev();
  }

  const tints = useTints(slides.flatMap((s) => s.images));
  const colors =
    (slides[index]?.images ?? [])
      .map((url) => paletteOf(url ? tints[url] : undefined))
      .find((p) => p !== NEUTRAL) ?? NEUTRAL;

  // Portal straight into <body> so the overlay sits above the toolbar
  return createPortal(
    <MotionConfig reducedMotion="user">
      <motion.div
        ref={root}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Year review ${year}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="fixed inset-0 z-[60] flex flex-col text-white transition-colors duration-700 focus:outline-none focus-visible:outline-none"
        style={{ backgroundColor: colors.bg, "--accent": colors.accent } as CSSProperties}
      >
        {/* Progress and header */}
        <header className="w-full max-w-5xl mx-auto px-5 md:px-10 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="flex gap-1.5" aria-hidden>
            {(slides.length > 0 ? slides : [{ key: "loading" }]).map((s, i) => (
              <button
                key={s.key}
                type="button"
                tabIndex={-1}
                onClick={() => setIndex(i)}
                className="flex-1 h-4 flex items-center group"
              >
                <span className="block w-full h-[3px] rounded-full bg-white/20 overflow-hidden group-hover:bg-white/30 transition-colors">
                  <motion.span
                    className="block h-full rounded-full bg-white"
                    initial={false}
                    animate={{ width: i <= index && slides.length > 0 ? "100%" : "0%" }}
                    transition={{ duration: 0.35 }}
                  />
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between mt-1">
            <div className="text-sm font-medium">
              Year review <span className="text-white/60 tabular-nums">{year}</span>
            </div>
            <div className="flex items-center -mr-3">
              <button
                type="button"
                onClick={onClose}
                className="w-11 h-11 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                title="Close (Esc)"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Slide */}
        <div className="flex-1 relative min-h-0">
          {failed ? (
            <div className="absolute inset-0 flex items-center justify-center text-white/70">
              No data for {year}.
            </div>
          ) : !data ? (
            <div role="status" className="absolute inset-0 flex items-center justify-center text-white/70">
              Loading {year}
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={slides[index].key}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                className="absolute inset-0 overflow-y-auto no-scrollbar"
              >
                <div className="min-h-full w-full max-w-5xl mx-auto flex items-center px-5 md:px-10 py-8">
                  {slides[index].node}
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* Navigation */}
        {slides.length > 0 && (
          <footer className="w-full max-w-5xl mx-auto px-5 md:px-10 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] grid grid-cols-[1fr_auto_1fr] items-center">
            <button
              type="button"
              onClick={prev}
              disabled={index === 0}
              className="w-11 h-11 rounded-full flex items-center justify-center bg-white/10 disabled:opacity-30 enabled:hover:bg-white/20 transition-colors"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm text-white/60 tabular-nums">
              {index + 1} / {slides.length}
            </span>
            <div className="justify-self-end">
              {index < last ? (
                <button
                  type="button"
                  onClick={next}
                  className="h-11 pl-5 pr-3.5 rounded-full inline-flex items-center gap-1 bg-white text-black font-semibold hover:bg-white/90 transition-colors"
                  aria-label="Next slide"
                >
                  Next
                  <ChevronRight className="w-5 h-5" strokeWidth={2.6} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 px-5 rounded-full bg-white text-black font-semibold hover:bg-white/90 transition-colors"
                >
                  Done
                </button>
              )}
            </div>
          </footer>
        )}
      </motion.div>
    </MotionConfig>,
    document.body,
  );
}

// ─── Building blocks ────────────────────────────────────────────────

/** The slide's question, in the cover's accent color. */
function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-base font-medium text-[color:var(--accent)] mb-4">{children}</p>;
}

function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li";
}) {
  const Tag = as === "li" ? motion.li : motion.div;
  return (
    <Tag
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.2, 0.8, 0.2, 1] }}
      className={className}
    >
      {children}
    </Tag>
  );
}

function Picture({
  src,
  icon: Icon,
  className,
}: {
  src: string | null;
  icon: typeof Music;
  className: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg overflow-hidden flex-shrink-0 bg-white/10 flex items-center justify-center",
        className,
      )}
    >
      {src ? (
        <img src={src} alt="" className="w-full h-full object-cover" />
      ) : (
        <Icon className="w-1/3 h-1/3 text-white/40" />
      )}
    </div>
  );
}

/** Numbers side by side: a big number, what it counts below. */
function Stats({
  items,
  className,
}: {
  items: Array<{ label: string; value: string }>;
  className?: string;
}) {
  return (
    <dl className={cn("flex flex-wrap gap-x-10 gap-y-5", className)}>
      {items.map((s) => (
        <div key={s.label} className="flex flex-col-reverse">
          <dt className="text-sm text-white/60 mt-0.5">{s.label}</dt>
          <dd className="text-xl md:text-2xl font-bold tracking-tight tabular-nums">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Facts in words: a small label, the value below. */
function Facts({
  items,
  className,
}: {
  items: Array<{ label: string; value: string }>;
  className?: string;
}) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-8 gap-y-4", className)}>
      {items.map((f) => (
        <div key={f.label} className="min-w-0">
          <dt className="text-sm text-white/60">{f.label}</dt>
          <dd className="font-semibold truncate mt-0.5">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ─── Slides ───────────────────────────────────────────────────

function IntroSlide({ data }: { data: WrappedData }) {
  return (
    <div className="w-full">
      <Reveal>
        <Kicker>Your year in music</Kicker>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="text-5xl sm:text-6xl font-bold tracking-[-0.06em] leading-[0.85] tabular-nums -ml-1">
          {data.year}
        </h2>
        {/* Guard in case last_day is missing */}
        {data.overview.last_day && (
          <p className="text-lg text-white/70 mt-6 max-w-md">
            January 1 to {longDate(data.overview.last_day).day}. Spotify's Wrapped stops on November 15.
          </p>
        )}
      </Reveal>
      <Reveal delay={0.2}>
        <Stats
          className="mt-10"
          items={[
            { label: "Hours", value: formatNumber(Math.round(data.overview.total_minutes / 60)) },
            { label: "Streams", value: formatNumber(data.overview.total_plays) },
            { label: "Artists", value: formatNumber(data.overview.unique_artists) },
          ]}
        />
      </Reveal>
    </div>
  );
}

function FirstSongSlide({ data }: { data: WrappedData }) {
  const t = data.introTrack!;
  const date = longDate(t.ts);
  return (
    <div className="w-full grid md:grid-cols-[auto_1fr] gap-8 md:gap-12 items-center">
      <Reveal>
        <Picture src={t.image_url} icon={Music} className="w-56 h-56 md:w-80 md:h-80" />
      </Reveal>
      <Reveal delay={0.1} className="min-w-0">
        <Kicker>Your first song of {data.year}</Kicker>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight leading-[1.05] break-words">
          {t.track_name}
        </h2>
        <p className="text-lg text-white/70 mt-2">{t.artist_name}</p>
        <p className="text-base text-white/60 mt-5 tabular-nums">
          {date.day} at {t.ts.slice(11, 16)}
        </p>
      </Reveal>
    </div>
  );
}

function TimeSlide({ data, prev }: { data: WrappedData; prev: WrappedData | null }) {
  const hours = Math.round(data.overview.total_minutes / 60);
  const byMonth = Array.from({ length: 12 }, (_, i) => {
    const hit = data.byMonth.find((m) => m.month === i + 1);
    return hit?.minutes ?? 0;
  });
  const max = Math.max(1, ...byMonth);
  const top = byMonth.indexOf(max);
  const missing = data.overview.spotify_minutes
    ? data.overview.total_minutes - data.overview.spotify_minutes
    : 0;

  return (
    <div className="w-full max-w-3xl">
      <Reveal>
        <Kicker>Your listening time</Kicker>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.05em] leading-none tabular-nums">
          {formatNumber(data.overview.total_minutes)}
        </h2>
        <p className="text-xl md:text-2xl font-semibold tracking-tight mt-2">minutes of music</p>
        <p className="text-lg text-white/70 mt-3">
          {formatNumber(hours)} hours over {data.overview.active_days} days
        </p>
        <p className="text-base text-white/60 mt-1">
          On average {duration(minutesPerDay(data.overview))} a day
          {prev && `, compared with ${duration(minutesPerDay(prev.overview))} in ${prev.year}`}.
        </p>
      </Reveal>

      {/* Months: the biggest in the accent color, the rest fade back */}
      <Reveal delay={0.22} className="mt-10">
        <div className="flex items-end justify-between gap-1.5 h-28" aria-hidden>
          {byMonth.map((minutes, i) => (
            <div key={i} className="flex-1 h-full flex items-end">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${Math.max((minutes / max) * 100, minutes > 0 ? 3 : 0)}%` }}
                transition={{ duration: 0.6, delay: 0.3 + i * 0.03, ease: [0.2, 0.8, 0.2, 1] }}
                className={cn("w-full rounded-t-sm", i === top ? "bg-[color:var(--accent)]" : "bg-white/20")}
                title={`${MONTHS_LONG[i]}: ${Math.round(minutes / 60)} h`}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between gap-1.5 mt-2 text-xs text-white/60 text-center">
          {MONTHS.map((m, i) => (
            <span key={m} className={cn("flex-1", i === top && "text-white font-medium")}>
              {m}
            </span>
          ))}
        </div>
        <p className="text-base text-white/70 mt-5">
          Your biggest month was <span className="text-white font-medium">{MONTHS_LONG[top]}</span> with{" "}
          {formatNumber(Math.round(max / 60))} hours.
          {missing > 0 && (
            <>
              {" "}
              Spotify stops counting on November 15 and lands at {formatNumber(data.overview.spotify_minutes)},
              so it misses <span className="text-white font-medium">{formatNumber(missing)} minutes</span>.
            </>
          )}
        </p>
      </Reveal>
    </div>
  );
}

/** "#5 in 2025": where the top artist ranked the year before. */
function lastYearRank(name: string, prev: WrappedData | null): string | null {
  if (!prev || prev.topArtists.length === 0) return null;
  const rank = prev.topArtists.findIndex((a) => a.artist_name === name);
  if (rank === 0) return `Your number 1 in ${prev.year} too`;
  if (rank > 0) return `#${rank + 1} in ${prev.year}`;
  return `Not in your top ${prev.topArtists.length} in ${prev.year}`;
}

function ArtistSlide({ data, prev }: { data: WrappedData; prev: WrappedData | null }) {
  const [top, ...rest] = data.topArtists;
  const before = lastYearRank(top.artist_name, prev);
  return (
    <div className="w-full grid lg:grid-cols-[minmax(0,1fr)_19rem] gap-10 lg:gap-16 items-center">
      <div className="min-w-0">
        <Reveal>
          <Kicker>Your top artist</Kicker>
        </Reveal>
        <Reveal delay={0.08} className="flex flex-col sm:flex-row sm:items-center gap-6">
          <Picture src={top.image_url} icon={User} className="w-40 h-40 md:w-52 md:h-52" />
          <div className="min-w-0">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight leading-[1.02] break-words">
              {top.artist_name}
            </h2>
            <p className="text-lg text-white/70 mt-3">
              {formatNumber(top.plays)} streams, {formatNumber(Math.round(top.minutes / 60))} hours
            </p>
            {before && <p className="text-base text-white/60 mt-1">{before}</p>}
          </div>
        </Reveal>
        {/* Guard in case these facts are missing */}
        {top.first_play && (
          <Reveal delay={0.16}>
            <Facts
              className="mt-8 max-w-xl"
              items={[
                { label: "Listening since", value: monthYear(top.first_play) },
                { label: "Most played", value: top.top_track?.track_name ?? "–" },
                { label: "Different songs", value: formatNumber(top.tracks) },
                { label: "Days listened", value: formatNumber(top.days) },
              ]}
            />
          </Reveal>
        )}
      </div>

      {rest.length > 0 && (
        <Reveal delay={0.2}>
          <ol start={2} className="divide-y divide-white/10">
            {rest.map((a, i) => (
              <li key={a.artist_name} className="flex items-center gap-3 py-2.5">
                <span className="w-5 text-base text-white/60 tabular-nums">{i + 2}</span>
                <Picture src={a.image_url} icon={User} className="w-11 h-11 !rounded-md" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">{a.artist_name}</div>
                  <div className="text-sm text-white/60 tabular-nums truncate">
                    {formatNumber(a.plays)} streams{a.first_play && `, since ${a.first_play.slice(0, 4)}`}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
      )}
    </div>
  );
}

function TracksSlide({ data }: { data: WrappedData }) {
  return (
    <div className="w-full grid lg:grid-cols-[auto_minmax(0,1fr)] gap-10 lg:gap-14 items-center">
      {/* On desktop, the #1 cover sits large beside the list */}
      <Reveal className="hidden lg:block">
        <Picture src={data.topTracks[0].image_url} icon={Music} className="w-72 h-72" />
      </Reveal>
      <div className="min-w-0">
        <Reveal>
          <Kicker>Your top songs</Kicker>
        </Reveal>
        <ol className="divide-y divide-white/10">
          {data.topTracks.map((t, i) => (
            <Reveal as="li" key={t.track_id} delay={0.06 + i * 0.07} className="flex items-center gap-4 py-3">
              <span className="w-5 text-lg font-bold tracking-tight text-white/60 tabular-nums">{i + 1}</span>
              <Picture src={t.image_url} icon={Music} className="w-12 h-12 !rounded-md" />
              <div className="min-w-0 flex-1">
                <div className="text-lg font-semibold tracking-tight truncate">{t.track_name}</div>
                <div className="text-sm text-white/70 truncate">
                  {t.artist_name}
                  {t.first_play && (
                    <span className="text-white/60">
                      {", "}
                      {t.first_play.startsWith(String(data.year))
                        ? `new in ${MONTHS_LONG[Number(t.first_play.slice(5, 7)) - 1]}`
                        : `since ${monthYear(t.first_play)}`}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-lg font-semibold tabular-nums">{formatNumber(t.plays)}</div>
                <div className="text-xs text-white/60">Streams</div>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </div>
  );
}

function SoundSlide({ data }: { data: WrappedData }) {
  return (
    <div className="w-full grid md:grid-cols-2 gap-10 md:gap-14 items-start">
      {data.topGenres.length > 0 && (
        <div>
          <Reveal>
            <Kicker>
              Your sound
              {data.genreCount > data.topGenres.length && (
                <span className="text-white/60 font-normal">, {formatNumber(data.genreCount)} genres in all</span>
              )}
            </Kicker>
          </Reveal>
          <ol className="space-y-2.5">
            {data.topGenres.map((g, i) => (
              <Reveal as="li" key={g.genre} delay={0.08 + i * 0.08} className="flex items-baseline gap-3">
                <span className="text-base text-white/60 tabular-nums w-4">{i + 1}</span>
                <span
                  className={cn(
                    "font-bold tracking-tight leading-tight",
                    i === 0 ? "text-2xl md:text-3xl" : "text-xl text-white/70",
                  )}
                >
                  {titleCase(g.genre)}
                </span>
              </Reveal>
            ))}
          </ol>
        </div>
      )}

      {data.topAlbums.length > 0 && (
        <div className="min-w-0">
          <Reveal delay={0.1}>
            <Kicker>Your top albums</Kicker>
          </Reveal>
          <ol className="divide-y divide-white/10">
            {data.topAlbums.map((a, i) => (
              <Reveal as="li" key={a.album_id} delay={0.16 + i * 0.07} className="flex items-center gap-4 py-3">
                <Picture src={a.image_url} icon={Disc3} className="w-14 h-14 !rounded-md" />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate">{a.album_name}</div>
                  <div className="text-sm text-white/70 truncate">{a.artist_name}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-semibold tabular-nums">{formatNumber(a.plays)}</div>
                  <div className="text-xs text-white/60">Streams</div>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function EraSlide({ data }: { data: WrappedData }) {
  const era = data.era!;
  return (
    <div className="w-full max-w-2xl">
      <Reveal>
        <Kicker>Your era</Kicker>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.05em] leading-none tabular-nums">
          {era.from}–{String(era.to).slice(2)}
        </h2>
        <p className="text-lg text-white/70 mt-6">
          {era.share}% of your streams are songs released in these five years.
        </p>
        <p className="text-base text-white/60 mt-2">
          {era.current_share}% are from {data.year} itself.
        </p>
      </Reveal>
    </div>
  );
}

function AgeSlide({ data }: { data: WrappedData }) {
  const a = data.listeningAge!;
  return (
    <div className="w-full max-w-2xl">
      <Reveal>
        <Kicker>Your listening age</Kicker>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="text-5xl sm:text-6xl font-bold tracking-[-0.06em] leading-[0.85] tabular-nums -ml-1">
          {a.age}
        </h2>
        <p className="text-lg text-white/70 mt-6">
          Music from {a.from} to {a.to} plays {a.factor.toLocaleString("en-US")} times as often as usual
          for you, as if you were 15 back then.
        </p>
        <p className="text-sm text-white/60 mt-4 max-w-md">
          Spotify compares you with people your age. Here the yardstick is that songs play less as
          they get older, so this is an estimate.
        </p>
      </Reveal>
    </div>
  );
}

function DaySlide({ data }: { data: WrappedData }) {
  const day = data.topDay!;
  const date = longDate(day.day);
  return (
    <div className="w-full max-w-2xl">
      <Reveal>
        <Kicker>Your biggest day</Kicker>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.045em] leading-none">{date.day}</h2>
        <p className="text-lg text-white/70 mt-5">
          {formatNumber(day.plays)} streams in {duration(day.minutes)}
        </p>
      </Reveal>
      {data.topHour && (
        <Reveal delay={0.22}>
          <Stats
            className="mt-10 pt-8 border-t border-white/10"
            items={[
              { label: "Your peak hour", value: `${String(data.topHour.hour).padStart(2, "0")}:00` },
              { label: "Streams in that hour, across the year", value: formatNumber(data.topHour.plays) },
            ]}
          />
        </Reveal>
      )}
    </div>
  );
}

function DiscoverySlide({ data }: { data: WrappedData }) {
  const d = data.firstDiscovery;
  if (!d) {
    return (
      <div className="w-full max-w-2xl">
        <Reveal>
          <Kicker>Variety</Kicker>
        </Reveal>
        <Reveal delay={0.08}>
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.05em] leading-none tabular-nums">
            {formatNumber(data.overview.unique_artists)}
          </h2>
          <p className="text-xl md:text-2xl font-semibold tracking-tight mt-2">different artists</p>
        </Reveal>
      </div>
    );
  }
  const date = longDate(d.first_play);
  return (
    <div className="w-full grid md:grid-cols-[auto_1fr] gap-8 md:gap-12 items-center">
      <Reveal>
        <Picture src={d.image_url} icon={User} className="w-56 h-56 md:w-80 md:h-80" />
      </Reveal>
      <Reveal delay={0.1} className="min-w-0">
        <Kicker>Your discovery of the year</Kicker>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight leading-[1.02] break-words">
          {d.artist_name}
        </h2>
        <p className="text-lg text-white/70 mt-4">
          First played on {date.day}, {formatNumber(d.plays)} streams since.
        </p>
      </Reveal>
    </div>
  );
}

function OutroSlide({ data }: { data: WrappedData }) {
  const artist = data.topArtists[0];
  const track = data.topTracks[0];
  const [saving, setSaving] = useState<"idle" | "busy" | "failed">("idle");

  async function savePoster() {
    setSaving("busy");
    try {
      await downloadPoster({
        year: data.year,
        hours: Math.round(data.overview.total_minutes / 60),
        streams: data.overview.total_plays,
        artists: data.overview.unique_artists,
        topArtist: artist
          ? {
              name: artist.artist_name,
              plays: artist.plays,
              hours: Math.round(artist.minutes / 60),
              image: artist.image_url,
            }
          : null,
        topTracks: data.topTracks.map((t) => ({
          name: t.track_name,
          artist: t.artist_name,
          plays: t.plays,
          image: t.image_url,
        })),
      });
      setSaving("idle");
    } catch {
      setSaving("failed");
    }
  }

  return (
    <div className="w-full max-w-3xl">
      <Reveal>
        <Kicker>In short</Kicker>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight">That was {data.year}</h2>
      </Reveal>
      <Reveal delay={0.12}>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6 mt-9">
          {artist && (
            <div className="flex items-center gap-4 min-w-0">
              <Picture src={artist.image_url} icon={User} className="w-14 h-14 !rounded-md" />
              <div className="min-w-0">
                <dt className="text-sm text-white/60">Top artist</dt>
                <dd className="text-lg font-semibold tracking-tight truncate">{artist.artist_name}</dd>
              </div>
            </div>
          )}
          {track && (
            <div className="flex items-center gap-4 min-w-0">
              <Picture src={track.image_url} icon={Music} className="w-14 h-14 !rounded-md" />
              <div className="min-w-0">
                <dt className="text-sm text-white/60">Top song</dt>
                <dd className="text-lg font-semibold tracking-tight truncate">{track.track_name}</dd>
              </div>
            </div>
          )}
          <div>
            <dt className="text-sm text-white/60">Listening time</dt>
            <dd className="text-xl md:text-2xl font-bold tracking-tight tabular-nums">
              {formatNumber(Math.round(data.overview.total_minutes / 60))} hours
            </dd>
          </div>
          <div>
            <dt className="text-sm text-white/60">Different songs</dt>
            <dd className="text-xl md:text-2xl font-bold tracking-tight tabular-nums">
              {formatNumber(data.overview.unique_tracks)}
            </dd>
          </div>
        </dl>
      </Reveal>
      <Reveal delay={0.25} className="mt-10">
        <button
          type="button"
          onClick={savePoster}
          disabled={saving === "busy"}
          className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white/10 text-base font-medium hover:bg-white/20 disabled:opacity-60 transition-colors"
        >
          <Download className="w-4 h-4" />
          {saving === "busy"
            ? "Making your poster"
            : saving === "failed"
              ? "That didn't work, try again"
              : "Save as poster"}
        </button>
      </Reveal>
    </div>
  );
}
