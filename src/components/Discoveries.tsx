"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { User } from "lucide-react";
import { formatNumber } from "@/lib/utils";
import { Artwork, SectionTitle } from "./ui";
import { apiFetch } from "@/lib/local-api";

interface Discovery {
  artist_name: string;
  plays: number;
  first_play: string;
  image_url: string | null;
  followers: number | null;
}

export function Discoveries({ year }: { year: number }) {
  const [data, setData] = useState<Discovery[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/api/stats/discoveries?year=${year}`)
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
    <div className="glass-card p-6 flex flex-col h-full">
      <SectionTitle subtitle={`${year} zum ersten Mal gehört`}>
        Neue Lieblings-Artists
      </SectionTitle>

      <div className="flex-1">
        {!data ? (
          <div className="space-y-2">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="h-14 skeleton" />
            ))}
          </div>
        ) : data.length === 0 ? (
          <p className="text-night-light text-base py-4 text-center">
            Keine neuen Entdeckungen in {year}.
          </p>
        ) : (
          <div className="space-y-0.5">
            {data.map((d, i) => (
              <motion.div
                key={d.artist_name}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.18, delay: Math.min(i * 0.012, 0.15) }}
              >
                <Link
                  prefetch
                  href={`/artist?name=${encodeURIComponent(d.artist_name)}`}
                  className="row group"
                >
                  <span className="text-white/55 text-base w-5 text-right tabular-nums flex-shrink-0">
                    {i + 1}
                  </span>
                  <Artwork src={d.image_url} alt="" icon={User} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{d.artist_name}</div>
                    <div className="text-sm text-night-light truncate">
                      {d.followers != null ? `${formatNumber(d.followers)} Follower` : "Artist"}
                    </div>
                  </div>
                  <div className="text-base flex-shrink-0 tabular-nums">
                    {formatNumber(d.plays)}{" "}
                    <span className="text-night-light text-sm">Streams</span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
