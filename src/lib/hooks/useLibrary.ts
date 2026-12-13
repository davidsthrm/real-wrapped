"use client";

import { useEffect, useMemo, useState } from "react";
import { loadExplore, rank, type ExploreData } from "@/lib/explore";
import { useFilters } from "@/lib/filters";
import { formatNumber } from "@/lib/utils";

/** Dataset, active filters and finished rankings for the Artists, Songs and Albums pages. */
export function useLibrary() {
  const [data, setData] = useState<ExploreData | null>(null);
  const [failed, setFailed] = useState(false);
  const { filters, setFilter, reset } = useFilters();

  useEffect(() => {
    let cancelled = false;
    loadExplore()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const ranking = useMemo(() => (data ? rank(data, filters) : null), [data, filters]);

  /** "3,621 artists, 43,839 streams, 1,912 hours" */
  function summary(count: number, noun: string): string {
    if (failed) return "Couldn't load your data.";
    if (!ranking) return "Loading…";
    // Narrow filters: "1 hour" and minutes instead of "0 hours"
    const hours = Math.round(ranking.totalMinutes / 60);
    const time =
      hours === 0
        ? `${formatNumber(Math.round(ranking.totalMinutes))} minutes`
        : `${formatNumber(hours)} ${hours === 1 ? "hour" : "hours"}`;
    return [
      `${formatNumber(count)} ${noun}`,
      `${formatNumber(ranking.totalPlays)} ${ranking.totalPlays === 1 ? "stream" : "streams"}`,
      time,
    ].join(", ");
  }

  return { data, ranking, filters, setFilter, reset, failed, summary };
}
