"use client";

import { useEffect, useMemo, useState } from "react";
import { loadExplore, rank, type ExploreData } from "@/lib/explore";
import { useFilters } from "@/lib/filters";
import { formatNumber } from "@/lib/utils";

/** Datensatz + aktive Filter + fertige Ranglisten für die Seiten Artists, Tracks und Alben. */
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

  /** "3.621 Artists · 43.839 Streams · 1.912 Stunden" */
  function summary(count: number, noun: string): string {
    if (failed) return "Daten konnten nicht geladen werden.";
    if (!ranking) return "Lädt…";
    // Kleine Filter: „1 Stunde“ und Minuten statt „0 Stunden“
    const hours = Math.round(ranking.totalMinutes / 60);
    const time =
      hours === 0
        ? `${formatNumber(Math.round(ranking.totalMinutes))} Minuten`
        : `${formatNumber(hours)} ${hours === 1 ? "Stunde" : "Stunden"}`;
    return [
      `${formatNumber(count)} ${noun}`,
      `${formatNumber(ranking.totalPlays)} ${ranking.totalPlays === 1 ? "Stream" : "Streams"}`,
      time,
    ].join(" · ");
  }

  return { data, ranking, filters, setFilter, reset, failed, summary };
}
