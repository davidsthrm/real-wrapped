"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, User } from "lucide-react";
import { formatNumber } from "@/lib/utils";
import { filterQuery, replaceFilters } from "@/lib/filters";
import { Artwork, SectionTitle } from "./ui";
import { apiFetch } from "@/lib/local-api";

interface Artist {
  artist_name: string;
  plays: number;
  hours: number;
  image_url: string | null;
  followers: number | null;
}

export function TopArtists({ year = "all" }: { year?: string }) {
  const [data, setData] = useState<Artist[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/api/stats/top-artists?year=${year}&limit=10`)
      .then((r) => r.json())
      .then((d: Artist[]) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        if (!cancelled) setData([]);
      });
    return () => {
      cancelled = true;
    };
  }, [year]);

  const [first, ...rest] = data ?? [];
  const listFilters = { year: year === "all" ? "" : year };

  return (
    <div className="glass-card p-6 flex flex-col">
      <SectionTitle>Top-Artists</SectionTitle>

      {!data ? (
        <div className="space-y-2">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-14 skeleton" />
          ))}
        </div>
      ) : !first ? (
        <p className="text-night-light text-base py-4">Keine Daten für diesen Zeitraum.</p>
      ) : (
        <>
          {/* Platz 1 bekommt mehr Raum */}
          <motion.div
            key={first.artist_name}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Link
              prefetch
              href={`/artist?name=${encodeURIComponent(first.artist_name)}`}
              className="row glass-inset !p-3 !gap-4 mb-2"
            >
              <Artwork src={first.image_url} alt="" icon={User} className="!w-[72px] !h-[72px]" />
              <div className="min-w-0 flex-1">
                <div className="text-xl font-semibold tracking-tight truncate">
                  {first.artist_name}
                </div>
                <div className="text-sm text-night-light tabular-nums mt-0.5">
                  {formatNumber(first.plays)} Streams · {Math.round(first.hours)} Stunden
                </div>
              </div>
              <span className="text-3xl font-bold tracking-tighter text-white/[0.09] pr-2 select-none">
                1
              </span>
            </Link>
          </motion.div>

          <div className="space-y-0.5">
            {rest.map((artist, i) => (
              <motion.div
                key={artist.artist_name}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.18, delay: Math.min(i * 0.015, 0.15) }}
              >
                <Link
                  prefetch
                  href={`/artist?name=${encodeURIComponent(artist.artist_name)}`}
                  className="row group"
                >
                  <span className="text-white/55 text-base w-7 text-center tabular-nums flex-shrink-0">
                    {i + 2}
                  </span>
                  <Artwork src={artist.image_url} alt="" icon={User} />
                  <div className="min-w-0 flex-1 font-medium truncate">{artist.artist_name}</div>
                  <div className="text-right text-base flex-shrink-0 tabular-nums">
                    {formatNumber(artist.plays)}
                    <span className="text-night-light text-sm ml-2 inline-block w-9 text-right">
                      {Math.round(artist.hours)} h
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          <Link
            href={`/stats/artists${filterQuery(listFilters)}`}
            onClick={() => replaceFilters(listFilters)}
            className="mt-auto pt-4 self-start inline-flex items-center gap-1 text-sm text-night-light hover:text-white transition-colors"
          >
            Alle Artists{listFilters.year ? ` ${listFilters.year}` : ""} <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </>
      )}
    </div>
  );
}
