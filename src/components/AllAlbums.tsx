"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Disc3 } from "lucide-react";
import { StatsListLayout } from "./StatsListLayout";
import { topCovers } from "./CoverDrift";
import { PaginatedRanking } from "./PaginatedRanking";
import { FilterBar } from "./FilterBar";
import { Artwork } from "./ui";
import { formatDuration, formatNumber } from "@/lib/utils";
import { useLibrary } from "@/lib/hooks/useLibrary";
import type { AlbumRow } from "@/lib/explore";

const filterAlbum = (a: AlbumRow, q: string) =>
  a.name.toLowerCase().includes(q) || a.artist.toLowerCase().includes(q);
const albumHref = (a: AlbumRow) => `/album?id=${encodeURIComponent(a.id)}`;

export function AllAlbums() {
  const lib = useLibrary();
  const rows = lib.ranking?.albums ?? [];

  useEffect(() => {
    sessionStorage.setItem("lastRankingPath", "/stats/albums");
  }, []);

  return (
    <StatsListLayout
      title="Alben"
      subtitle={lib.summary(rows.length, "Alben")}
      covers={{
        label: "Deine meistgehörten Alben",
        items: topCovers(rows, (a) => ({ key: a.id, href: albumHref(a), image: a.image, label: `${a.name} · ${a.artist}` })),
      }}
    >
      <FilterBar data={lib.data} filters={lib.filters} onChange={lib.setFilter} onReset={lib.reset} />

      <PaginatedRanking
        items={rows}
        loading={!lib.ranking && !lib.failed}
        searchPlaceholder="Album oder Artist suchen…"
        filterFn={filterAlbum}
        detailHref={albumHref}
        renderItem={(album, position) => (
          <Link prefetch href={albumHref(album)} className="row group">
            <span className="w-9 text-white/55 text-base tabular-nums text-right flex-shrink-0">
              {position}
            </span>
            <Artwork src={album.image} alt="" icon={Disc3} />
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{album.name}</div>
              <div className="text-sm text-night-light truncate">
                {album.artist} · {album.tracks} {album.tracks === 1 ? "Song" : "Songs"}
              </div>
            </div>
            <div className="text-right text-base flex-shrink-0">
              <div className="font-medium tabular-nums">
                {formatNumber(album.plays)}{" "}
                <span className="text-night-light text-sm font-normal">Streams</span>
              </div>
              <div className="text-sm text-night-light tabular-nums">
                {formatDuration(album.minutes)}
              </div>
            </div>
          </Link>
        )}
      />
    </StatsListLayout>
  );
}
