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
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function Hero() {
  const data = useOverview();
  // undefined: still loading
  const [memory, setMemory] = useState<Memory | null | undefined>();
  const [late, setLate] = useState(false);

  // What played on this day a year ago (or earlier)? Changes daily.
  useEffect(() => {
    apiFetch("/api/stats/on-this-day")
      .then((r) => r.json())
      .then((d: { items?: Memory[] }) => {
        const thisYear = new Date().getFullYear();
        setMemory((d.items ?? []).find((i) => i.year < thisYear) ?? null);
      })
      .catch(() => setMemory(null));
  }, []);

  // The card appears in one piece once numbers and memory are in, not line
  // by line. If an answer never comes, it shows anyway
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
      {/* Your most played albums drift by as a wall of covers, each one links to its album */}
      {ready && data && data.top_albums.length > 0 && <CoverColumns albums={data.top_albums} />}

      <div className="relative px-7 pt-10 pb-7 md:px-12 md:py-14 md:max-w-[58%]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {/* The wordmark is a logo, not text: on phones it fills the card width without breaking the edge */}
          <h1 className="text-[min(11.5vw,3rem)] md:text-3xl lg:text-4xl leading-[0.95]">
            <Wordmark />
          </h1>
          <p className="text-lg md:text-xl text-night-light mt-5 min-h-[1.75rem]">
            {data && (
              <>
                <span className="text-white font-semibold">
                  {formatNumber(Math.round(data.total_hours))} hours
                </span>{" "}
                of music since {since}.
              </>
            )}
          </p>

          {/* While the memory loads, a placeholder holds its height so the card doesn't grow later */}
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
                    {yearsAgo === 1 ? "One year" : `${yearsAgo} years`} ago today you played
                  </span>
                  <span className="block text-base font-medium truncate">
                    {memory.track_name} by {memory.artist_name}
                  </span>
                </span>
              </Link>
            </div>
          )}
        </motion.div>

        {/* Phone: the covers drift by as the card's last row */}
        {ready && data ? (
          data.top_albums.length > 0 && <CoverRow albums={data.top_albums} />
        ) : (
          <div className="md:hidden mt-7 h-[6.5rem]" aria-hidden />
        )}
      </div>
    </div>
  );
}

// ─── Cover wall ───────────────────────────────────────────────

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
    label: `${a.name} by ${a.artist}`,
  }));

/**
 * Tablet and up: columns, alternating up and down. Hover pauses everything.
 * Below 1280 px there are two columns so the wall fits beside the text
 * instead of covering it; above that, four.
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
        label="Your most played albums"
        className="absolute inset-y-0 right-6 w-[17rem] hidden md:flex xl:hidden"
      />
      <CoverDrift
        items={items}
        axis="y"
        lanes={4}
        pace={16}
        label="Your most played albums"
        className="absolute inset-y-0 right-6 w-[34rem] hidden xl:flex"
      />
    </>
  );
}

/** On phones: one row that drifts sideways. */
function CoverRow({ albums }: { albums: Album[] }) {
  return (
    <CoverDrift
      items={drift(albums)}
      axis="x"
      lanes={1}
      label="Your most played albums"
      className="md:hidden -mx-7 mt-7"
      coverClassName="w-[6.5rem]"
    />
  );
}
