"use client";

import { useEffect } from "react";
import Link from "next/link";
import { User } from "lucide-react";
import { StatsListLayout } from "./StatsListLayout";
import { topCovers } from "./CoverDrift";
import { PaginatedRanking } from "./PaginatedRanking";
import { FilterBar } from "./FilterBar";
import { Artwork } from "./ui";
import { formatNumber } from "@/lib/utils";
import { useLibrary } from "@/lib/hooks/useLibrary";
import type { ArtistRow } from "@/lib/explore";

const filterArtist = (a: ArtistRow, q: string) => a.name.toLowerCase().includes(q);
const artistHref = (a: ArtistRow) => `/artist?name=${encodeURIComponent(a.name)}`;

export function AllArtists() {
  const lib = useLibrary();
  const rows = lib.ranking?.artists ?? [];

  useEffect(() => {
    sessionStorage.setItem("lastRankingPath", "/stats/artists");
  }, []);

  return (
    <StatsListLayout
      title="Artists"
      subtitle={lib.summary(rows.length, "Artists")}
      covers={{
        label: "Deine meistgehörten Artists",
        items: topCovers(rows, (a) => ({ key: a.name, href: artistHref(a), image: a.image, label: a.name })),
      }}
    >
      <FilterBar data={lib.data} filters={lib.filters} onChange={lib.setFilter} onReset={lib.reset} />

      <PaginatedRanking
        items={rows}
        loading={!lib.ranking && !lib.failed}
        searchPlaceholder="Artist suchen…"
        filterFn={filterArtist}
        detailHref={artistHref}
        renderItem={(artist, position) => (
          <Link prefetch href={artistHref(artist)} className="row group">
            <span className="w-9 text-white/55 text-base tabular-nums text-right flex-shrink-0">
              {position}
            </span>
            <Artwork src={artist.image} alt="" icon={User} />
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{artist.name}</div>
              <div className="text-sm text-night-light">
                {formatNumber(artist.tracks)} {artist.tracks === 1 ? "Song" : "Songs"}
              </div>
            </div>
            <div className="text-right text-base flex-shrink-0">
              <div className="font-medium tabular-nums">
                {formatNumber(artist.plays)}{" "}
                <span className="text-night-light text-sm font-normal">Streams</span>
              </div>
              <div className="text-sm text-night-light tabular-nums">
                {Math.round(artist.minutes / 60)} h
              </div>
            </div>
          </Link>
        )}
      />
    </StatsListLayout>
  );
}
