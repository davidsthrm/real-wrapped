"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useOverview } from "@/lib/hooks/useOverview";
import { formatNumber } from "@/lib/utils";
import { CoverDrift, type DriftItem } from "./CoverDrift";
import { Wordmark } from "./Logo";
import { apiFetch } from "@/lib/local-api";

interface Memory {
  year: number;
  track_name: string;
  artist_name: string;
  track_id: string;
  image_url: string | null;
}

const MONTHS = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];

export function Hero() {
  const data = useOverview();
  // undefined: lädt noch
  const [memory, setMemory] = useState<Memory | null | undefined>();
  const [late, setLate] = useState(false);

  // Was lief heute vor einem Jahr (oder früher)? Wechselt täglich.
  useEffect(() => {
    apiFetch("/api/stats/on-this-day")
      .then((r) => r.json())
      .then((d: { items?: Memory[] }) => {
        const thisYear = new Date().getFullYear();
        setMemory((d.items ?? []).find((i) => i.year < thisYear) ?? null);
      })
      .catch(() => setMemory(null));
  }, []);

  // Die Karte erscheint in einem Stück, sobald Zahlen und Erinnerung da sind,
  // statt Zeile für Zeile. Bleibt eine Antwort aus, zeigt sie sich trotzdem
  useEffect(() => {
    const t = window.setTimeout(() => setLate(true), 1500);
    return () => window.clearTimeout(t);
  }, []);
  const ready = late || (data !== null && memory !== undefined);

  const since = data
    ? `${MONTHS[Number(data.first_stream.slice(5, 7)) - 1]} ${data.first_stream.slice(0, 4)}`
    : null;
  const yearsAgo = memory ? new Date().getFullYear() - memory.year : 0;

  return (
    <div className="glass-card relative overflow-hidden">
      {/* Die meistgehörten Alben laufen als Wand aus Covern durch — jedes führt zum Album */}
      {ready && data && data.top_albums.length > 0 && <CoverColumns albums={data.top_albums} />}

      <div className="relative px-7 pt-10 pb-7 md:px-12 md:py-14 md:max-w-[58%]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {/* Der Schriftzug ist ein Zeichen, kein Text: auf dem Handy füllt er die Kartenbreite, ohne den Rand zu sprengen */}
          <h1 className="text-[min(11.5vw,3rem)] md:text-3xl lg:text-4xl leading-[0.95]">
            <Wordmark />
          </h1>
          <p className="text-lg md:text-xl text-night-light mt-5 min-h-[1.75rem]">
            {data && (
              <>
                <span className="text-white font-semibold">
                  {formatNumber(Math.round(data.total_hours))} Stunden
                </span>{" "}
                Musik seit {since}, jedes Jahr bis zum 31. Dezember.
              </>
            )}
          </p>

          {/* Solange die Erinnerung lädt, hält ein Platzhalter ihre Höhe frei: Die Karte wächst nicht nach */}
          {memory === undefined && <div className="mt-6 md:mt-8 h-14" aria-hidden />}
          {memory && (
            <div className="mt-6 md:mt-8">
              <Link
                href={`/track?id=${encodeURIComponent(memory.track_id)}`}
                className="glass-pill group inline-flex items-center gap-3 pl-1.5 pr-5 py-1.5 max-w-full hover:bg-white/[0.14] transition-colors"
              >
                {memory.image_url && (
                  <img
                    src={memory.image_url}
                    alt=""
                    className="w-11 h-11 rounded-full object-cover flex-shrink-0 group-hover:animate-[spin_5s_linear_infinite]"
                  />
                )}
                <span className="min-w-0">
                  <span className="block text-sm text-night-light">
                    Heute vor {yearsAgo === 1 ? "einem Jahr" : `${yearsAgo} Jahren`} lief
                  </span>
                  <span className="block text-base font-medium truncate">
                    {memory.track_name} · {memory.artist_name}
                  </span>
                </span>
              </Link>
            </div>
          )}
        </motion.div>

        {/* Handy: die Cover laufen als letzte Reihe der Karte durch */}
        {ready && data ? (
          data.top_albums.length > 0 && <CoverRow albums={data.top_albums} />
        ) : (
          <div className="md:hidden mt-7 h-[6.5rem]" aria-hidden />
        )}
      </div>
    </div>
  );
}

// ─── Cover-Wand ───────────────────────────────────────────────

interface Album {
  album_id: string;
  name: string;
  artist: string;
  image_url: string;
}

const drift = (albums: Album[]): DriftItem[] =>
  albums.map((a) => ({
    key: a.album_id,
    href: `/album?id=${encodeURIComponent(a.album_id)}`,
    image: a.image_url,
    label: `${a.name} · ${a.artist}`,
  }));

/**
 * Ab Tablet: Spalten, abwechselnd nach oben und unten. Hover hält alles an.
 * Unter 1280 px sind es zwei Spalten, damit die Wand neben dem Text Platz hat
 * statt über ihm zu liegen; darüber vier.
 */
function CoverColumns({ albums }: { albums: Album[] }) {
  const items = drift(albums);
  return (
    <>
      <CoverDrift
        items={items}
        axis="y"
        lanes={2}
        pace={16}
        label="Deine meistgehörten Alben"
        className="absolute inset-y-0 right-6 w-[17rem] hidden md:flex xl:hidden"
      />
      <CoverDrift
        items={items}
        axis="y"
        lanes={4}
        pace={16}
        label="Deine meistgehörten Alben"
        className="absolute inset-y-0 right-6 w-[34rem] hidden xl:flex"
      />
    </>
  );
}

/** Auf dem Handy: eine Reihe, die seitlich durchläuft. */
function CoverRow({ albums }: { albums: Album[] }) {
  return (
    <CoverDrift
      items={drift(albums)}
      axis="x"
      lanes={1}
      label="Deine meistgehörten Alben"
      className="md:hidden -mx-7 mt-7"
      coverClassName="w-[6.5rem]"
    />
  );
}
