"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Disc3 } from "lucide-react";
import { formatNumber, formatDate, formatDuration } from "@/lib/utils";
import { BackNavigation } from "./BackNavigation";
import { useDominantColor } from "@/lib/hooks/useDominantColor";
import { axisProps, barProps, gridProps, tooltipProps } from "@/lib/chartTheme";
import { TrackRow } from "./TrackRow";
import { DetailHero, Fact, NotPlayedNotice, RankCard, SectionTitle, StatTile } from "./ui";
import { apiFetch } from "@/lib/local-api";

interface AlbumData {
  album_id: string;
  album_name: string | null;
  image_url: string | null;
  isNew: boolean;
  overview: {
    plays: number;
    hours: number;
    unique_tracks: number;
    artist_name: string | null;
    first_play: string | null;
    last_play: string | null;
  };
  ranking: { rank: number; total_albums: number; percentile: number } | null;
  topTracks: Array<{ track_name: string; track_id: string; track_uri: string; plays: number }>;
  byYear: Array<{ year: number; plays: number }>;
  peakYear: { year: number; plays: number } | null;
}

export function AlbumDetail({ id }: { id: string }) {
  const [data, setData] = useState<AlbumData | null>(null);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    apiFetch(`/api/album/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d: AlbumData) => {
        if (cancelled) return;
        setData(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id]);

  const image = data?.image_url ?? null;
  const dominantColor = useDominantColor(image);

  if (!data) {
    return (
      <div className="max-w-[96rem] mx-auto px-4 md:px-8 xl:px-12 pt-6">
        <div className="h-72 glass-card animate-pulse" />
      </div>
    );
  }

  const ov = data.overview;
  const r = data.ranking;
  const albumName = data.album_name ?? "Unbekanntes Album";
  const artistName = ov.artist_name ?? null;

  return (
    <main className="max-w-[96rem] mx-auto px-4 md:px-8 xl:px-12 pt-6 space-y-6">
      <BackNavigation rankingHref="/stats/albums" rankingLabel="Alle Alben" />

      {data.isNew && <NotPlayedNotice>Du hast dieses Album noch nie gehört.</NotPlayedNotice>}

      <DetailHero image={image} icon={Disc3} eyebrow="Album" title={albumName} color={dominantColor}>
        {artistName && (
          <Link
            prefetch
            href={`/artist?name=${encodeURIComponent(artistName)}`}
            className="text-xl font-medium text-white/75 hover:text-white transition-colors mt-2 inline-block tracking-tight"
          >
            {artistName}
          </Link>
        )}
      </DetailHero>

      {!data.isNew && (
        <>
          {r && (
            <RankCard
              label="Album-Ranking"
              rank={r.rank}
              total={r.total_albums}
              unit="Alben"
              percentile={r.percentile}
            />
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatTile index={0} label="Streams" value={formatNumber(ov.plays)} />
            <StatTile index={1} label="Hörzeit" value={formatDuration(ov.hours * 60)} />
            <StatTile
              index={2}
              label="Songs"
              value={formatNumber(ov.unique_tracks)}
            />
            <StatTile
              index={3}
              label="Peak-Jahr"
              value={data.peakYear ? String(data.peakYear.year) : "–"}
              sublabel={data.peakYear ? `${formatNumber(data.peakYear.plays)} Streams` : undefined}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {data.topTracks.length > 0 && (
              <div className="glass-card p-6">
                <SectionTitle subtitle="Sortiert nach deinen Streams">
                  Songs aus diesem Album
                </SectionTitle>
                <div className="space-y-0.5">
                  {data.topTracks.map((t, i) => {
                    return (
                      <TrackRow
                        key={t.track_id}
                        rank={i + 1}
                        id={t.track_id}
                        name={t.track_name}
                        image={image}
                        href={`/track?id=${encodeURIComponent(t.track_id)}&from=album&album=${encodeURIComponent(id)}&albumName=${encodeURIComponent(albumName)}`}
                        right={
                          <span className="tabular-nums">
                            {formatNumber(t.plays)}{" "}
                            <span className="text-night-light text-sm">Streams</span>
                          </span>
                        }
                      />
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-6">
              {ov.first_play && ov.last_play && (
                <div className="glass-card p-6">
                  <SectionTitle>Chronik</SectionTitle>
                  <div className="grid grid-cols-2 gap-5">
                    <Fact label="Erstes Mal gehört">{formatDate(ov.first_play)}</Fact>
                    <Fact label="Zuletzt gehört">{formatDate(ov.last_play)}</Fact>
                  </div>
                </div>
              )}

              {data.byYear.length > 0 && (
                <div className="glass-card p-6">
                  <SectionTitle subtitle="Streams">
                    Pro Jahr
                  </SectionTitle>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.byYear} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid {...gridProps} />
                        <XAxis dataKey="year" {...axisProps} />
                        <YAxis {...axisProps} allowDecimals={false} />
                        <Tooltip {...tooltipProps} formatter={(v: number) => [formatNumber(v), "Streams"]} />
                        <Bar dataKey="plays" {...barProps} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
