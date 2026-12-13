"use client";

import { useEffect } from "react";
import { StatsListLayout } from "./StatsListLayout";
import { topCovers } from "./CoverDrift";
import { PaginatedRanking } from "./PaginatedRanking";
import { FilterBar } from "./FilterBar";
import { TrackRow } from "./TrackRow";
import { formatDuration, formatNumber } from "@/lib/utils";
import { useLibrary } from "@/lib/hooks/useLibrary";
import type { TrackRow as Track } from "@/lib/explore";

const filterTrack = (t: Track, q: string) =>
  t.name.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q);
const trackHref = (t: Track) => `/track?id=${encodeURIComponent(t.id)}`;

export function AllTracks() {
  const lib = useLibrary();
  const rows = lib.ranking?.tracks ?? [];

  useEffect(() => {
    sessionStorage.setItem("lastRankingPath", "/stats/tracks");
  }, []);

  return (
    <StatsListLayout
      title="Songs"
      subtitle={lib.summary(rows.length, "Songs")}
      covers={{
        label: "Deine meistgehörten Songs",
        items: topCovers(rows, (t) => ({ key: t.id, href: trackHref(t), image: t.image, label: `${t.name} · ${t.artist}` })),
      }}
    >
      <FilterBar data={lib.data} filters={lib.filters} onChange={lib.setFilter} onReset={lib.reset} />

      <PaginatedRanking
        items={rows}
        loading={!lib.ranking && !lib.failed}
        searchPlaceholder="Song oder Artist suchen…"
        filterFn={filterTrack}
        detailHref={trackHref}
        renderItem={(track, position) => (
          <TrackRow
            wide
            rank={position}
            id={track.id}
            name={track.name}
            artist={track.artist}
            image={track.image}
            href={trackHref(track)}
            right={
              <>
                <div className="font-medium tabular-nums">
                  {formatNumber(track.plays)}{" "}
                  <span className="text-night-light text-sm font-normal">Streams</span>
                </div>
                <div className="text-sm text-night-light tabular-nums">
                  {formatDuration(track.minutes)}
                </div>
              </>
            }
          />
        )}
      />
    </StatsListLayout>
  );
}
