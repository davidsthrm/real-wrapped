"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, Music } from "lucide-react";
import { formatDuration, formatNumber } from "@/lib/utils";
import { filterQuery, replaceFilters } from "@/lib/filters";
import { Artwork, SectionTitle } from "./ui";
import { TrackRow } from "./TrackRow";
import { apiFetch } from "@/lib/local-api";

interface Track {
  track_name: string;
  artist_name: string;
  track_uri: string;
  track_id: string;
  plays: number;
  minutes: number;
  image_url: string | null;
}

export function TopTracks({ year = "all" }: { year?: string }) {
  const [data, setData] = useState<Track[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/api/stats/top-tracks?year=${year}&limit=10`)
      .then((r) => r.json())
      .then((d: Track[]) => {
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
    <div className="glass-card p-6 flex flex-col relative">
      <SectionTitle>Top-Songs</SectionTitle>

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
            key={first.track_id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Link
              prefetch
              href={`/track?id=${encodeURIComponent(first.track_id)}`}
              className="row glass-inset !p-3 !gap-4 mb-2 group"
            >
              <Artwork src={first.image_url} alt="" icon={Music} className="!w-[72px] !h-[72px] !rounded-md" />
              <div className="min-w-0 flex-1">
                <div className="text-xl font-semibold tracking-tight truncate">{first.track_name}</div>
                <div className="text-sm text-night-light mt-0.5 truncate">
                  {first.artist_name} · {formatNumber(first.plays)} Streams ·{" "}
                  {formatDuration(first.minutes)}
                </div>
              </div>
            </Link>
          </motion.div>

          <div className="space-y-0.5">
            {rest.map((track, i) => (
              <motion.div
                key={track.track_id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.18, delay: Math.min(i * 0.015, 0.15) }}
              >
                <TrackRow
                  rank={i + 2}
                  id={track.track_id}
                  name={track.track_name}
                  artist={track.artist_name}
                  image={track.image_url}
                  href={`/track?id=${encodeURIComponent(track.track_id)}`}
                  right={<span className="tabular-nums">{formatNumber(track.plays)}</span>}
                />
              </motion.div>
            ))}
          </div>

          <Link
            href={`/stats/tracks${filterQuery(listFilters)}`}
            onClick={() => replaceFilters(listFilters)}
            className="mt-auto pt-4 self-start inline-flex items-center gap-1 text-sm text-night-light hover:text-white transition-colors"
          >
            Alle Songs{listFilters.year ? ` ${listFilters.year}` : ""} <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </>
      )}
    </div>
  );
}
