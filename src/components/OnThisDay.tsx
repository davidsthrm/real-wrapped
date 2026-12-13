"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { apiFetch } from "@/lib/local-api";

interface OnThisDayItem {
  year: number;
  track_name: string;
  artist_name: string;
  track_id: string;
  plays: number;
}

export function OnThisDay() {
  const [data, setData] = useState<{ date: string; items: OnThisDayItem[] } | null>(null);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    apiFetch("/api/stats/on-this-day")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data || data.items.length === 0) return null;

  const byYear = new Map<number, OnThisDayItem[]>();
  for (const item of data.items) {
    if (!byYear.has(item.year)) byYear.set(item.year, []);
    byYear.get(item.year)!.push(item);
  }
  const years = Array.from(byYear.keys()).sort((a, b) => b - a);

  return (
    <div className="glass-card relative overflow-hidden">

      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="w-full flex items-center justify-between gap-4 p-6 text-left hover:bg-white/[0.03] transition-colors"
      >
        <div className="min-w-0">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight">An diesem Tag</h2>
            <p className="text-night-light text-sm mt-1">
              Der {data.date} in früheren Jahren
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-5 h-5 text-white/55 transition-transform flex-shrink-0 ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="px-6 pb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {years.map((year, yearIdx) => (
                <motion.div
                  key={year}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: yearIdx * 0.04 }}
                  className="glass-inset p-3"
                >
                  <div className="label !text-accent px-2 mb-1.5 tabular-nums">{year}</div>
                  {byYear.get(year)!.map((item, i) => {
                    return (
                      <Link
                        prefetch
                        key={item.track_id}
                        href={`/track?id=${encodeURIComponent(item.track_id)}`}
                        className="row group !py-1.5 !px-2 !gap-2.5"
                      >
                        <span className="text-white/55 text-sm w-3 flex-shrink-0 flex items-center tabular-nums">
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium truncate">
                            {item.track_name}
                          </div>
                          <div className="text-xs text-night-light truncate">
                            {item.artist_name}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
