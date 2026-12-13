"use client";

import { topCovers } from "./CoverDrift";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { ExternalLink, User, Disc3 } from "lucide-react";
import { formatNumber, formatDate, formatHours, titleCase } from "@/lib/utils";
import { filterQuery, replaceFilters } from "@/lib/filters";
import { BackNavigation } from "./BackNavigation";
import { useDominantColor } from "@/lib/hooks/useDominantColor";
import { ACCENT, axisProps, barProps, gridProps, tooltipProps } from "@/lib/chartTheme";
import { TrackRow } from "./TrackRow";
import {
  Artwork, DetailHero, Fact, NotPlayedNotice, RankCard, SectionTitle, StatTile, 
} from "./ui";
import { apiFetch } from "@/lib/local-api";

interface ArtistData {
  artist_name: string;
  isNew: boolean;
  image_url?: string | null;
  followers?: number | null;
  genres?: string[];
  spotify_url?: string | null;
  overview: {
    plays: number;
    minutes: number;
    unique_tracks: number;
    first_play: string | null;
    last_play: string | null;
  };
  ranking: { rank: number; total_artists: number; percentile: number } | null;
  topTracks: Array<{
    track_name: string;
    track_id: string;
    plays: number;
    image_url?: string | null;
  }>;
  topAlbums?: Array<{
    album_id: string;
    album_name: string;
    image_url?: string | null;
    plays: number;
    minutes: number;
    unique_tracks: number;
  }>;
  byYear: Array<{ year: number; plays: number }>;
  timeline: Array<{ month: string; plays: number }>;
  peakYear: { year: number; plays: number } | null;
}

interface LiveArtistInfo {
  image: string | null;
  followers: number | null;
  genres: string[];
  url: string | null;
}

export function ArtistDetail({ name }: { name: string }) {
  const [data, setData] = useState<ArtistData | null>(null);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    apiFetch(`/api/artist/${encodeURIComponent(name)}`)
      .then((r) => r.json())
      .then((d: ArtistData) => {
        if (cancelled) return;
        setData(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [name]);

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
  const genres = data.genres?.length ? data.genres : ([]);
  const followers = data.followers ?? null;
  const spotifyUrl = data.spotify_url ?? null;

  return (
    <main className="max-w-[96rem] mx-auto px-4 md:px-8 xl:px-12 pt-6 space-y-6">
      <BackNavigation rankingHref="/stats/artists" rankingLabel="Alle Artists" />

      {data.isNew && <NotPlayedNotice>Du hast {data.artist_name} noch nie gehört.</NotPlayedNotice>}

      <DetailHero
        image={image}
        icon={User}
        eyebrow="Artist"
        title={data.artist_name}
        color={dominantColor}
        wall={{
          label: `Alben und Songs von ${data.artist_name}`,
          items: topCovers(
            [
              ...(data.topAlbums ?? []).map((a) => ({ key: a.album_id, href: `/album?id=${encodeURIComponent(a.album_id)}`, image: a.image_url ?? null, label: a.album_name })),
              ...data.topTracks.map((t) => ({ key: t.track_id, href: `/track?id=${encodeURIComponent(t.track_id)}`, image: t.image_url ?? null, label: t.track_name })),
            ],
            (x) => x,
            16,
          ),
        }}
      >
        {genres.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-4 justify-center md:justify-start">
            {genres.slice(0, 4).map((g) => (
              <Link
                key={g}
                href={`/stats/artists${filterQuery({ genre: g })}`}
                onClick={() => replaceFilters({ genre: g })}
                className="glass-pill text-sm px-3 py-1 text-white/80 hover:text-white hover:bg-white/[0.14] transition-colors"
              >
                {titleCase(g)}
              </Link>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 mt-5 justify-center md:justify-start">
          {spotifyUrl && (
            <a href={spotifyUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
              <ExternalLink className="w-4 h-4" strokeWidth={2.4} /> Auf Spotify öffnen
            </a>
          )}
          {followers != null && (
            <span className="text-night-light text-base">
              {formatNumber(followers)} Spotify-Follower
            </span>
          )}
        </div>
      </DetailHero>

      {!data.isNew && (
        <>
          {r && (
            <RankCard
              label="Dein Ranking"
              rank={r.rank}
              total={r.total_artists}
              unit="Artists"
              percentile={r.percentile}
            />
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatTile index={0} label="Streams" value={formatNumber(ov.plays)} />
            <StatTile index={1} label="Hörzeit" value={formatHours(ov.minutes / 60)} sublabel={`${formatNumber(ov.minutes)} Minuten`} />
            <StatTile index={2} label="Songs" value={formatNumber(ov.unique_tracks)} />
            <StatTile
              index={3}
              label="Peak-Jahr"
              value={data.peakYear ? String(data.peakYear.year) : "–"}
              sublabel={data.peakYear ? `${formatNumber(data.peakYear.plays)} Streams` : undefined}
            />
          </div>

          {ov.first_play && ov.last_play && (
            <div className="glass-card p-6">
              <SectionTitle>Chronik</SectionTitle>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <Fact label="Erstes Mal gehört">{formatDate(ov.first_play)}</Fact>
                <Fact label="Zuletzt gehört">{formatDate(ov.last_play)}</Fact>
                {data.peakYear && (
                  <Fact label="Stärkste Phase">
                    {data.peakYear.year} · {formatNumber(data.peakYear.plays)} Streams
                  </Fact>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {data.timeline.length > 0 && (
              <div className="glass-card p-6">
                <SectionTitle subtitle="Streams pro Monat">
                  Verlauf
                </SectionTitle>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.timeline} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="artistTimeline" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={ACCENT} stopOpacity={0.28} />
                          <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid {...gridProps} />
                      <XAxis dataKey="month" {...axisProps} minTickGap={48} />
                      <YAxis {...axisProps} allowDecimals={false} />
                      <Tooltip
                        {...tooltipProps}
                        cursor={{ stroke: "rgba(255,255,255,0.25)", strokeWidth: 1 }}
                        formatter={(v: number) => [formatNumber(v), "Streams"]}
                      />
                      <Area
                        type="monotone"
                        dataKey="plays"
                        stroke={ACCENT}
                        strokeWidth={2}
                        fill="url(#artistTimeline)"
                        activeDot={{ r: 4, stroke: "#0b0b0b", strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {data.byYear.length > 0 && (
              <div className="glass-card p-6">
                <SectionTitle subtitle="Streams">
                  Pro Jahr
                </SectionTitle>
                <div className="h-60">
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {data.topTracks.length > 0 && (
              <div className="glass-card p-6">
                <SectionTitle>Deine Top-Songs</SectionTitle>
                <div className="space-y-0.5">
                  {data.topTracks.map((t, i) => (
                    <TrackRow
                      key={t.track_id}
                      rank={i + 1}
                      id={t.track_id}
                      name={t.track_name}
                      image={t.image_url}
                      href={`/track?id=${encodeURIComponent(t.track_id)}&from=artist&artist=${encodeURIComponent(data.artist_name)}`}
                      onNavigate={() => sessionStorage.setItem("lastArtistContext", data.artist_name)}
                      right={
                        <span className="tabular-nums">
                          {formatNumber(t.plays)}{" "}
                          <span className="text-night-light text-sm">Streams</span>
                        </span>
                      }
                    />
                  ))}
                </div>
              </div>
            )}

            {(data.topAlbums ?? []).length > 0 && (
              <div className="glass-card p-6">
                <SectionTitle>Deine Top-Alben</SectionTitle>
                <div className="space-y-0.5">
                  {(data.topAlbums ?? []).map((a, i) => (
                    <Link
                      prefetch
                      key={a.album_id}
                      href={`/album?id=${encodeURIComponent(a.album_id)}`}
                      className="row group"
                    >
                      <span className="text-white/55 text-base w-7 text-center tabular-nums flex-shrink-0">
                        {i + 1}
                      </span>
                      <Artwork src={a.image_url} alt="" icon={Disc3} />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{a.album_name}</div>
                        <div className="text-sm text-night-light">
                          {formatNumber(a.unique_tracks)} {a.unique_tracks === 1 ? "Song" : "Songs"}
                        </div>
                      </div>
                      <div className="text-base flex-shrink-0 tabular-nums">
                        {formatNumber(a.plays)}{" "}
                        <span className="text-night-light text-sm">Streams</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </main>
  );
}
