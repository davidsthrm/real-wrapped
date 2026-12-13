"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/local-api";

export interface OverviewData {
  total_hours: number;
  /** all started streams, including skips */
  total_plays: number;
  /** streams of 30 seconds or more */
  valid_plays: number;
  unique_artists: number;
  unique_tracks: number;
  unique_albums: number;
  first_stream: string;
  last_stream: string;
  skip_rate: number;
  shuffle_rate: number;
  by_year: Array<{ year: number; hours: number }>;
  /** weekday: 1 = Monday … 7 = Sunday */
  by_weekday: Array<{ weekday: number; plays: number }>;
  top_artists: Array<{ name: string; image_url: string | null }>;
  top_track: { track_id: string; name: string; artist: string; image_url: string | null } | null;
  top_albums: Array<{ album_id: string; name: string; artist: string; image_url: string }>;
}

// One request shared by every component that needs the overview
let request: Promise<OverviewData> | null = null;

export function useOverview(): OverviewData | null {
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    let cancelled = false;
    request ??= apiFetch("/api/stats/overview").then((r) => {
      if (!r.ok) throw new Error(`overview ${r.status}`);
      return r.json();
    });
    request
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        request = null;
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return data;
}

/** Years with data, newest first. */
export function yearsOf(data: OverviewData | null): number[] {
  if (!data?.first_stream || !data?.last_stream) return [];
  const first = Number(data.first_stream.slice(0, 4));
  const last = Number(data.last_stream.slice(0, 4));
  const years: number[] = [];
  for (let y = last; y >= first; y--) years.push(y);
  return years;
}
