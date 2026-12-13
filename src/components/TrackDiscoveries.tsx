"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { formatNumber } from "@/lib/utils";
import { SectionTitle } from "./ui";
import { TrackRow } from "./TrackRow";
import { apiFetch } from "@/lib/local-api";

interface Discovery {
  track_name: string;
  artist_name: string;
  track_id: string;
  track_uri: string;
  plays: number;
  first_play: string;
  image_url: string | null;
}

export function TrackDiscoveries({ year }: { year: number }) {
  const [data, setData] = useState<Discovery[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/api/stats/track-discoveries?year=${year}`)
      .then((r) => r.json())
      .then((res) => {
        if (!cancelled) setData(res.discoveries ?? []);
      })
      .catch(() => {
        if (!cancelled) setData([]);
      });
    return () => {
      cancelled = true;
    };
  }, [year]);

  return (
    <div className="glass-card p-6 flex flex-col h-full relative">
      <SectionTitle subtitle={`${year} zum ersten Mal gehört`}>
        Neue Lieblings-Songs
      </SectionTitle>

      <div className="flex-1">
        {!data ? (
          <div className="space-y-2">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="h-14 skeleton" />
            ))}
          </div>
        ) : data.length === 0 ? (
          <p className="text-night-light text-base py-4 text-center">Keine neuen Songs in {year}.</p>
        ) : (
          <div className="space-y-0.5">
            {data.map((t, i) => (
              <motion.div
                key={t.track_id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.18, delay: Math.min(i * 0.012, 0.15) }}
              >
                <TrackRow
                  rank={i + 1}
                  id={t.track_id}
                  name={t.track_name}
                  artist={t.artist_name}
                  image={t.image_url}
                  href={`/track?id=${encodeURIComponent(t.track_id)}`}
                  right={
                    <span className="tabular-nums">
                      {formatNumber(t.plays)}{" "}
                      <span className="text-night-light text-sm">Streams</span>
                    </span>
                  }
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
