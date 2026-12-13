"use client";

import { useState } from "react";
import { Overview } from "@/components/Overview";
import { Hero } from "@/components/Hero";
import { TopArtists } from "@/components/TopArtists";
import { TopTracks } from "@/components/TopTracks";
import { Discoveries } from "@/components/Discoveries";
import { TrackDiscoveries } from "@/components/TrackDiscoveries";
import { WrappedTrigger } from "@/components/WrappedTrigger";
import { Habits } from "@/components/Habits";
import { MonthMosaic } from "@/components/MonthMosaic";
import { useOverview, yearsOf } from "@/lib/hooks/useOverview";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { filterQuery, replaceFilters } from "@/lib/filters";
import type { Filters } from "@/lib/explore";

/** Preset filters as shortcuts into the rankings. */
const SHORTCUTS: Array<{ label: string; filters: Partial<Filters> }> = [
  { label: "Mornings", filters: { time: "0" } },
  { label: "Evenings", filters: { time: "2" } },
  { label: "At night", filters: { time: "3" } },
  { label: "Weekdays", filters: { days: "week" } },
  { label: "Weekends", filters: { days: "weekend" } },
];

export function HomeDashboard() {
  const [year, setYear] = useState("all");
  const [view, setView] = useState<"top" | "new">("top");
  const overview = useOverview();
  const years = yearsOf(overview);

  // "All years" shows the latest year for discoveries
  const discoveryYear = year === "all" ? (years[0] ?? new Date().getFullYear()) : Number(year);

  return (
    <main className="max-w-[96rem] mx-auto px-4 md:px-8 xl:px-12 pt-6 space-y-6">
      <Hero />

      <Overview />

      {/* Favorites: most played or new discoveries, one section instead of two */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <h2 className="text-xl font-bold tracking-tight">Your favorites</h2>
          <div className="flex items-center gap-2">
            <div className="segmented" role="group" aria-label="View">
              <button type="button" aria-pressed={view === "top"} onClick={() => setView("top")}>
                Most played
              </button>
              <button type="button" aria-pressed={view === "new"} onClick={() => setView("new")}>
                New discoveries
              </button>
            </div>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="select-pill"
              aria-label="Time range"
            >
              <option value="all">All years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {view === "top" ? (
            <>
              <TopArtists year={year} />
              <TopTracks year={year} />
            </>
          ) : (
            <>
              <Discoveries year={discoveryYear} />
              <TrackDiscoveries year={discoveryYear} />
            </>
          )}
        </div>

        {view === "top" && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-sm text-night-light mr-1">Top songs:</span>
            {SHORTCUTS.map((s) => (
              <Link
                key={s.label}
                href={`/stats/tracks${filterQuery(s.filters)}`}
                onClick={() => replaceFilters(s.filters)}
                className="glass-pill px-3.5 h-8 inline-flex items-center text-sm font-medium text-white/85 hover:text-white hover:bg-white/[0.14] transition-colors"
              >
                {s.label}
              </Link>
            ))}
          </div>
        )}
      </section>

      <WrappedTrigger years={years} />

      <MonthMosaic />

      <Habits />

      <footer className="pt-8 text-center text-white/45 text-sm">
        {overview ? `Data up to ${formatDate(overview.last_stream)}, from your Spotify streaming history` : "From your Spotify streaming history"}
      </footer>
    </main>
  );
}
