"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Pause, Play, RotateCcw, User } from "lucide-react";
import { formatNumber } from "@/lib/utils";
import { Artwork, SectionTitle } from "./ui";
import { apiFetch } from "@/lib/local-api";

interface RaceData {
  months: string[];
  artists: Array<{ name: string; image_url: string | null }>;
  /** plays[artist][monat] */
  plays: number[][];
}

type Mode = "total" | "recent";

const TOP = 10;
const WINDOW = 6;
const STEP_MS = 450;
// Etwas kürzer als ein Schritt, damit jede Zeile ankommt, bevor der nächste Monat beginnt
const MOVE = { duration: 0.34, ease: [0.3, 0.7, 0.2, 1] as [number, number, number, number] };
const MONTHS_LONG = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];

function monthLabel(key: string) {
  const [year, month] = key.split("-");
  return { month: MONTHS_LONG[Number(month) - 1], year };
}

/** Rangliste für jeden Monat: insgesamt bis dahin oder nur die letzten sechs Monate. */
function buildFrames(data: RaceData, mode: Mode) {
  const running = new Array<number>(data.artists.length).fill(0);
  return data.months.map((_, m) => {
    const scores = data.artists.map((__, a) => {
      if (mode === "total") {
        running[a] += data.plays[a][m];
        return running[a];
      }
      let sum = 0;
      for (let j = Math.max(0, m - WINDOW + 1); j <= m; j++) sum += data.plays[a][j];
      return sum;
    });
    return scores
      .map((value, artist) => ({ artist, value }))
      .filter((x) => x.value > 0)
      .sort((x, y) => y.value - x.value || x.artist - y.artist)
      .slice(0, TOP);
  });
}

/** Das Rennen deiner Artists: Monat für Monat, wer vorne liegt. */
export function ArtistRace() {
  const [data, setData] = useState<RaceData | null>(null);
  const [mode, setMode] = useState<Mode>("total");
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    apiFetch("/api/stats/race")
      .then((r) => r.json())
      .then((d: RaceData) => {
        setData(d);
        setFrame(Math.max(0, (d.months?.length ?? 1) - 1));
      })
      .catch(() => {});
  }, []);

  const frames = useMemo(() => (data ? buildFrames(data, mode) : []), [data, mode]);
  const last = frames.length - 1;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setFrame((f) => {
        if (f >= last) {
          setPlaying(false);
          return f;
        }
        return f + 1;
      });
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [playing, last]);

  if (!data) return <div className="h-[36rem] glass-card animate-pulse" />;
  if (frames.length === 0) return null;

  const rows = frames[Math.min(frame, last)];
  const max = rows[0]?.value ?? 1;
  const label = monthLabel(data.months[Math.min(frame, last)]);
  const atEnd = frame >= last;

  function toggle() {
    if (playing) {
      setPlaying(false);
    } else {
      if (atEnd) setFrame(0);
      setPlaying(true);
    }
  }

  return (
    <div className="glass-card p-6">
      <SectionTitle
        subtitle={
          mode === "total" ? "Streams insgesamt bis zu diesem Monat" : "Streams der jeweils letzten sechs Monate"
        }
        right={
          <div className="segmented" role="group" aria-label="Zählweise">
            <button type="button" aria-pressed={mode === "total"} onClick={() => setMode("total")}>
              Insgesamt
            </button>
            <button type="button" aria-pressed={mode === "recent"} onClick={() => setMode("recent")}>
              Phasen
            </button>
          </div>
        }
      >
        Das Rennen deiner Artists
      </SectionTitle>

      <div className="text-2xl md:text-3xl font-bold tracking-[-0.03em] leading-none mb-5 tabular-nums">
        {label.month} <span className="text-white/45">{label.year}</span>
      </div>

      <div className="relative overflow-hidden" style={{ height: TOP * 48 }}>

        <AnimatePresence initial={false}>
          {rows.map((row, i) => {
            const artist = data.artists[row.artist];
            return (
              <motion.div
                key={artist.name}
                // Wer neu dazukommt oder rausfällt, blendet an Ort und Stelle ein und aus —
                // nur wer bleibt, wandert. Sonst fliegen in wechselhaften Monaten zu viele Zeilen.
                initial={{ opacity: 0, y: i * 48 }}
                animate={{ opacity: 1, y: i * 48 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={MOVE}
                className="absolute left-0 right-0 h-12 flex items-center gap-3"
              >
                <span className="w-5 text-right text-base text-white/55 tabular-nums flex-shrink-0">{i + 1}</span>
                <Artwork src={artist.image_url} alt="" icon={User} className="!w-9 !h-9" />
                <div className="flex-1 min-w-0 relative h-9">
                  <motion.div
                    className={`absolute inset-y-0 left-0 rounded-md ${
                      i === 0 ? "bg-accent" : "bg-white/[0.14]"
                    }`}
                    animate={{ width: `${Math.max((row.value / max) * 100, 2)}%` }}
                    transition={MOVE}
                  />
                  <div className="relative h-full flex items-center justify-between gap-3 px-3">
                    <span className={`text-base font-medium truncate ${i === 0 ? "text-black" : ""}`}>
                      {artist.name}
                    </span>
                    <span
                      className={`text-base tabular-nums flex-shrink-0 ${
                        i === 0 ? "text-black/70 font-medium" : "text-night-light"
                      }`}
                    >
                      {formatNumber(row.value)}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          className="play-btn w-11 h-11 flex-shrink-0"
          aria-label={playing ? "Anhalten" : atEnd ? "Von vorn abspielen" : "Abspielen"}
          title={playing ? "Anhalten" : atEnd ? "Von vorn abspielen" : "Abspielen"}
        >
          {playing ? (
            <Pause className="w-4 h-4 fill-black" />
          ) : atEnd ? (
            <RotateCcw className="w-4 h-4" strokeWidth={2.6} />
          ) : (
            <Play className="w-4 h-4 fill-black translate-x-[1px]" />
          )}
        </button>
        <input
          type="range"
          min={0}
          max={last}
          value={Math.min(frame, last)}
          onChange={(e) => {
            setPlaying(false);
            setFrame(Number(e.target.value));
          }}
          className="seek flex-1"
          style={{ ["--pct" as string]: `${last > 0 ? (Math.min(frame, last) / last) * 100 : 0}%` }}
          aria-label="Monat"
          aria-valuetext={`${label.month} ${label.year}`}
        />
      </div>
    </div>
  );
}
