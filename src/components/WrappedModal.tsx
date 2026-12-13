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
    /** Minuten bis 15. November — so weit zählt Spotifys Wrapped */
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
  /** Fehlt in älteren Exporten der Live-Seite */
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

const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const MONTHS_LONG = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];

/** "2023-01-08 …" → "Januar 2023" */
const monthYear = (input: string) =>
  `${MONTHS_LONG[Number(input.slice(5, 7)) - 1]} ${input.slice(0, 4)}`;

/** "2025-08-04 …" → { day: "4. August", year: "2025" } */
function longDate(input: string) {
  const [y, m, d] = input.slice(0, 10).split("-").map(Number);
  return { day: `${d}. ${MONTHS_LONG[m - 1]}`, year: String(y) };
}

interface Props {
  year: number;
  /** Jahr davor, wenn es dafür Daten gibt: für die Vergleichszeilen */
  previousYear?: number;
  onClose: () => void;
}

interface Slide {
  key: string;
  /** Bilder, die der Folie ihre Farbe geben können: Das erste farbige gewinnt */
  images: Array<string | null | undefined>;
  node: ReactNode;
}

// ─── Farbe ────────────────────────────────────────────────────

interface Palette {
  bg: string;
  accent: string;
}

/** Ohne Bild oder bei grauen Covern: neutrales Dunkel, Akzent in Spotify-Grün */
const NEUTRAL: Palette = { bg: "#121212", accent: "#9580FF" };

/**
 * Aus der Hauptfarbe eines Covers wird die Bühne der Folie: derselbe Farbton,
 * so dunkel, dass weiße Schrift sicher lesbar bleibt, dazu ein heller Akzent.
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
  // Blasse Cover bekommen etwas mehr Farbe, grelle etwas weniger
  const sat = Math.round(Math.min(Math.max(s, 0.42), 0.68) * 100);
  return { bg: `hsl(${h} ${sat}% 14%)`, accent: `hsl(${h} ${Math.max(sat, 60)}% 78%)` };
}

/** Hauptfarbe je Bild-URL, einmal für alle Folien ermittelt. */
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
          // Bild nicht lesbar: Die Folie bleibt neutral
        });
    }
    return () => {
      cancelled = true;
      fac.destroy();
    };
  }, [key]);

  return tints;
}

// ─── Vergleich mit dem Vorjahr ────────────────────────────────

/** Wie viele Tage des Jahres die Daten abdecken (ein laufendes Jahr ist kürzer). */
function daysCovered(o: WrappedData["overview"]): number {
  if (!o.last_day) return 365;
  const [y, m, d] = o.last_day.slice(0, 10).split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86_400_000);
}

/** Hörzeit pro Kalendertag: So lassen sich auch ein laufendes und ein volles Jahr vergleichen. */
const minutesPerDay = (o: WrappedData["overview"]) => o.total_minutes / Math.max(daysCovered(o), 1);

function duration(minutes: number): string {
  const total = Math.round(minutes);
  if (total < 60) return `${total} Minuten`;
  return `${Math.floor(total / 60)} h ${total % 60} min`;
}

async function loadYear(year: number): Promise<WrappedData> {
  const res = await apiFetch(`/api/stats/wrapped?year=${year}`);
  if (!res.ok) throw new Error(`wrapped ${res.status}`);
  return res.json();
}

/**
 * Jahresrückblick als Story im Vollbild: eine Aussage pro Folie, jede Folie in
 * der Farbe ihres Covers. Weiter mit Knopf, Pfeiltasten, Leertaste oder Wischen.
 * Dazu laufen die Top-Songs des Jahres, angefangen bei Platz 1.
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

  // Das Vorjahr ist Beiwerk: Fehlt es, entfallen nur die Vergleichszeilen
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
    // Die Farbe des Jahres: das Bild des Top-Artists, bei einem Schwarz-Weiß-Foto das
    // Cover des Top-Songs oder -Albums. Zahlen-Folien kehren zu ihr zurück.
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

  // Seite dahinter nicht mitscrollen
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // Wischen: nur klar waagerechte Bewegungen, damit Scrollen in langen Folien frei bleibt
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

  // Als Portal direkt in <body>, damit das Overlay über Toolbar und Player liegt
  return createPortal(
    <MotionConfig reducedMotion="user">
      <motion.div
        ref={root}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Jahresrückblick ${year}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="fixed inset-0 z-[60] flex flex-col text-white transition-colors duration-700 focus:outline-none focus-visible:outline-none"
        style={{ backgroundColor: colors.bg, "--accent": colors.accent } as CSSProperties}
      >
        {/* Fortschritt + Kopfzeile */}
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
              Jahresrückblick <span className="text-white/60 tabular-nums">{year}</span>
            </div>
            <div className="flex items-center -mr-3">
              <button
                type="button"
                onClick={onClose}
                className="w-11 h-11 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                title="Schließen (Esc)"
                aria-label="Schließen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Folie */}
        <div className="flex-1 relative min-h-0">
          {failed ? (
            <div className="absolute inset-0 flex items-center justify-center text-white/70">
              Für {year} gibt es keine Daten.
            </div>
          ) : !data ? (
            <div role="status" className="absolute inset-0 flex items-center justify-center text-white/70">
              {year} wird geladen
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
              aria-label="Vorherige Folie"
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
                  aria-label="Nächste Folie"
                >
                  Weiter
                  <ChevronRight className="w-5 h-5" strokeWidth={2.6} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 px-5 rounded-full bg-white text-black font-semibold hover:bg-white/90 transition-colors"
                >
                  Fertig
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

// ─── Bausteine ────────────────────────────────────────────────

/** Die Frage der Folie, in der Akzentfarbe des Covers. */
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

/** Kennzahlen nebeneinander: große Zahl, darunter was sie zählt. */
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

/** Angaben in Worten: kleine Beschriftung, darunter der Wert. */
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

// ─── Folien ───────────────────────────────────────────────────

function IntroSlide({ data }: { data: WrappedData }) {
  return (
    <div className="w-full">
      <Reveal>
        <Kicker>Dein Jahr in Musik</Kicker>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="text-5xl sm:text-6xl font-bold tracking-[-0.06em] leading-[0.85] tabular-nums -ml-1">
          {data.year}
        </h2>
        {/* Ältere Exporte der Live-Seite kennen last_day noch nicht */}
        {data.overview.last_day && (
          <p className="text-lg text-white/70 mt-6 max-w-md">
            1. Januar bis {longDate(data.overview.last_day).day}. Spotifys Wrapped hört am 15. November auf.
          </p>
        )}
      </Reveal>
      <Reveal delay={0.2}>
        <Stats
          className="mt-10"
          items={[
            { label: "Stunden", value: formatNumber(Math.round(data.overview.total_minutes / 60)) },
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
        <Kicker>Dein erster Song {data.year}</Kicker>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight leading-[1.05] break-words">
          {t.track_name}
        </h2>
        <p className="text-lg text-white/70 mt-2">{t.artist_name}</p>
        <p className="text-base text-white/60 mt-5 tabular-nums">
          {date.day}, {t.ts.slice(11, 16)} Uhr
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
        <Kicker>Deine Hörzeit</Kicker>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.05em] leading-none tabular-nums">
          {formatNumber(data.overview.total_minutes)}
        </h2>
        <p className="text-xl md:text-2xl font-semibold tracking-tight mt-2">Minuten Musik</p>
        <p className="text-lg text-white/70 mt-3">
          {formatNumber(hours)} Stunden an {data.overview.active_days} Tagen
        </p>
        <p className="text-base text-white/60 mt-1">
          Im Schnitt {duration(minutesPerDay(data.overview))} pro Tag
          {prev && `, ${prev.year} waren es ${duration(minutesPerDay(prev.overview))}`}.
        </p>
      </Reveal>

      {/* Monate: der stärkste in der Akzentfarbe, der Rest tritt zurück */}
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
          Dein stärkster Monat war <span className="text-white font-medium">{MONTHS_LONG[top]}</span> mit{" "}
          {formatNumber(Math.round(max / 60))} Stunden.
          {missing > 0 && (
            <>
              {" "}
              Spotify zählt nur bis 15. November und kommt auf {formatNumber(data.overview.spotify_minutes)},
              dort fehlen <span className="text-white font-medium">{formatNumber(missing)} Minuten</span>.
            </>
          )}
        </p>
      </Reveal>
    </div>
  );
}

/** "2025 auf Platz 5" — wo der Top-Artist im Vorjahr stand. */
function lastYearRank(name: string, prev: WrappedData | null): string | null {
  if (!prev || prev.topArtists.length === 0) return null;
  const rank = prev.topArtists.findIndex((a) => a.artist_name === name);
  if (rank === 0) return `Auch ${prev.year} deine Nummer 1`;
  if (rank > 0) return `${prev.year} auf Platz ${rank + 1}`;
  return `${prev.year} noch nicht in deinen Top ${prev.topArtists.length}`;
}

function ArtistSlide({ data, prev }: { data: WrappedData; prev: WrappedData | null }) {
  const [top, ...rest] = data.topArtists;
  const before = lastYearRank(top.artist_name, prev);
  return (
    <div className="w-full grid lg:grid-cols-[minmax(0,1fr)_19rem] gap-10 lg:gap-16 items-center">
      <div className="min-w-0">
        <Reveal>
          <Kicker>Dein Top-Artist</Kicker>
        </Reveal>
        <Reveal delay={0.08} className="flex flex-col sm:flex-row sm:items-center gap-6">
          <Picture src={top.image_url} icon={User} className="w-40 h-40 md:w-52 md:h-52" />
          <div className="min-w-0">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight leading-[1.02] break-words">
              {top.artist_name}
            </h2>
            <p className="text-lg text-white/70 mt-3">
              {formatNumber(top.plays)} Streams · {formatNumber(Math.round(top.minutes / 60))} Stunden
            </p>
            {before && <p className="text-base text-white/60 mt-1">{before}</p>}
          </div>
        </Reveal>
        {/* Ältere Exporte der Live-Seite kennen diese Angaben noch nicht */}
        {top.first_play && (
          <Reveal delay={0.16}>
            <Facts
              className="mt-8 max-w-xl"
              items={[
                { label: "Dabei seit", value: monthYear(top.first_play) },
                { label: "Am meisten gehört", value: top.top_track?.track_name ?? "–" },
                { label: "Verschiedene Songs", value: formatNumber(top.tracks) },
                { label: "Tage gehört", value: formatNumber(top.days) },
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
                    {formatNumber(a.plays)} Streams{a.first_play && ` · seit ${a.first_play.slice(0, 4)}`}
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
      {/* Am Desktop steht das Cover von Platz 1 groß daneben */}
      <Reveal className="hidden lg:block">
        <Picture src={data.topTracks[0].image_url} icon={Music} className="w-72 h-72" />
      </Reveal>
      <div className="min-w-0">
        <Reveal>
          <Kicker>Deine Top-Songs</Kicker>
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
                      {" · "}
                      {t.first_play.startsWith(String(data.year))
                        ? `neu im ${MONTHS_LONG[Number(t.first_play.slice(5, 7)) - 1]}`
                        : `seit ${monthYear(t.first_play)}`}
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
              Dein Sound
              {data.genreCount > data.topGenres.length && (
                <span className="text-white/60 font-normal"> · {formatNumber(data.genreCount)} Genres</span>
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
            <Kicker>Deine Top-Alben</Kicker>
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
        <Kicker>Deine Ära</Kicker>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.05em] leading-none tabular-nums">
          {era.from}–{String(era.to).slice(2)}
        </h2>
        <p className="text-lg text-white/70 mt-6">
          {era.share} % deiner Streams sind Songs, die in diesen fünf Jahren erschienen sind.
        </p>
        <p className="text-base text-white/60 mt-2">
          Aus {data.year} selbst stammen {era.current_share} %.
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
        <Kicker>Dein Musik-Alter</Kicker>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="text-5xl sm:text-6xl font-bold tracking-[-0.06em] leading-[0.85] tabular-nums -ml-1">
          {a.age}
        </h2>
        <p className="text-lg text-white/70 mt-6">
          Musik von {a.from} bis {a.to} hörst du {a.factor.toLocaleString("de-DE")}-mal so oft wie üblich,
          als wärst du damals 15 gewesen.
        </p>
        <p className="text-sm text-white/60 mt-4 max-w-md">
          Spotify vergleicht mit Gleichaltrigen. Hier ist der Maßstab, dass Songs mit den Jahren
          seltener laufen, deshalb ist es eine Annäherung.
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
        <Kicker>Dein stärkster Tag</Kicker>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.045em] leading-none">{date.day}</h2>
        <p className="text-lg text-white/70 mt-5">
          {formatNumber(day.plays)} Streams in {duration(day.minutes)}
        </p>
      </Reveal>
      {data.topHour && (
        <Reveal delay={0.22}>
          <Stats
            className="mt-10 pt-8 border-t border-white/10"
            items={[
              { label: "Deine stärkste Stunde", value: `${String(data.topHour.hour).padStart(2, "0")}:00 Uhr` },
              { label: "Streams in dieser Stunde, übers Jahr", value: formatNumber(data.topHour.plays) },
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
          <Kicker>Vielfalt</Kicker>
        </Reveal>
        <Reveal delay={0.08}>
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.05em] leading-none tabular-nums">
            {formatNumber(data.overview.unique_artists)}
          </h2>
          <p className="text-xl md:text-2xl font-semibold tracking-tight mt-2">verschiedene Artists</p>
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
        <Kicker>Deine Entdeckung des Jahres</Kicker>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight leading-[1.02] break-words">
          {d.artist_name}
        </h2>
        <p className="text-lg text-white/70 mt-4">
          Zum ersten Mal gehört am {date.day}, seitdem {formatNumber(d.plays)} Streams.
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
        <Kicker>Zusammengefasst</Kicker>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Das war {data.year}</h2>
      </Reveal>
      <Reveal delay={0.12}>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6 mt-9">
          {artist && (
            <div className="flex items-center gap-4 min-w-0">
              <Picture src={artist.image_url} icon={User} className="w-14 h-14 !rounded-md" />
              <div className="min-w-0">
                <dt className="text-sm text-white/60">Top-Artist</dt>
                <dd className="text-lg font-semibold tracking-tight truncate">{artist.artist_name}</dd>
              </div>
            </div>
          )}
          {track && (
            <div className="flex items-center gap-4 min-w-0">
              <Picture src={track.image_url} icon={Music} className="w-14 h-14 !rounded-md" />
              <div className="min-w-0">
                <dt className="text-sm text-white/60">Top-Song</dt>
                <dd className="text-lg font-semibold tracking-tight truncate">{track.track_name}</dd>
              </div>
            </div>
          )}
          <div>
            <dt className="text-sm text-white/60">Hörzeit</dt>
            <dd className="text-xl md:text-2xl font-bold tracking-tight tabular-nums">
              {formatNumber(Math.round(data.overview.total_minutes / 60))} Stunden
            </dd>
          </div>
          <div>
            <dt className="text-sm text-white/60">Verschiedene Songs</dt>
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
            ? "Poster wird erstellt"
            : saving === "failed"
              ? "Hat nicht geklappt, nochmal versuchen"
              : "Als Poster speichern"}
        </button>
      </Reveal>
    </div>
  );
}
