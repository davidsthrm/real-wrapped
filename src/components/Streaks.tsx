"use client";

import { useEffect, useState } from "react";
import { formatDate, formatNumber } from "@/lib/utils";
import { StatTile } from "./ui";
import { apiFetch } from "@/lib/local-api";

interface StreakData {
  longestStreak: number;
  longestStreakStart: string | null;
  longestStreakEnd: string | null;
  longestGap: number;
  longestGapStart: string | null;
  longestGapEnd: string | null;
  totalDaysWithMusic: number;
  firstDay?: string | null;
}

export function Streaks() {
  const [data, setData] = useState<StreakData | null>(null);

  useEffect(() => {
    apiFetch("/api/stats/streaks")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-[124px] glass-card animate-pulse" />
        ))}
      </div>
    );
  }

  const range = (start: string | null, end: string | null) =>
    start && end ? `${formatDate(start)} – ${formatDate(end)}` : undefined;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <StatTile
        index={0}
        label="Longest streak"
        value={
          <>
            {formatNumber(data.longestStreak)}{" "}
            <span className="text-base font-normal text-night-light">days</span>
          </>
        }
        sublabel={range(data.longestStreakStart, data.longestStreakEnd)}
      />
      <StatTile
        index={1}
        label="Longest break"
        value={
          <>
            {formatNumber(data.longestGap)}{" "}
            <span className="text-base font-normal text-night-light">days</span>
          </>
        }
        sublabel={range(data.longestGapStart, data.longestGapEnd)}
      />
      <StatTile
        index={2}
        label="Days with music"
        value={formatNumber(data.totalDaysWithMusic)}
        sublabel={data.firstDay ? `since ${formatDate(data.firstDay)}` : "in total"}
      />
    </div>
  );
}
