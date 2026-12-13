"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Music, Disc3, ExternalLink } from "lucide-react";
import { formatNumber, formatDate, formatDuration } from "@/lib/utils";
import { BackNavigation } from "./BackNavigation";
import { useDominantColor } from "@/lib/hooks/useDominantColor";
import { axisProps, barProps, gridProps, tooltipProps } from "@/lib/chartTheme";
import { heat } from "./Heatmap";
import { DetailHero, Fact, NotPlayedNotice, RankCard, SectionTitle, StatTile } from "./ui";
import { spotifyTrackUrl } from "@/lib/spotifyLink";
import { apiFetch } from "@/lib/local-api";

interface TrackData {
  track_id: string;
  isNew: boolean;
  /** Beim Import gecachte Spotify-Daten */
  meta?: {
    image_url: string | null;
    duration_ms: number | null;
    release_date: string | null;
    popularity: number | null;
  } | null;
  overview: {
    track_name: string | null;
    artist_name: string | null;
    album_id?: string | null;
    album_name?: string | null;
    plays: number;
    minutes: number;
    skip_count: number;
    shuffle_count: number;
    avg_completion: number | null;
    first_play: string | null;
    last_play: string | null;
    unique_days: number;
  };
  ranking: { rank: number; total_tracks: number; percentile: number } | null;
  artistRanking: { rank: number; total_tracks: number } | null;
  byYear: Array<{ year: number; plays: number }>;
  /** weekday: 0 = Sonntag … 6 = Samstag */
  heatmap: Array<{ weekday: number; hour: number; plays: number }>;
  longestStreak: number;
  peakYear: { year: number; plays: number } | null;
}

interface LiveTrackInfo {
  image: string | null;
  album: string | null;
  album_id?: string | null;
  duration_ms: number | null;
  popularity: number | null;
  release_date: string | null;
  name?: string | null;
  artist?: string | null;
}

const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

export function TrackDetail({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const from = searchParams.get("from");
  const fromAlbum = searchParams.get("album");
  const fromAlbumName = searchParams.get("albumName");
  const fromArtistParam = searchParams.get("artist");
  const [lastArtistContext, setLastArtistContext] = useState<string | null>(null);
  const [data, setData] = useState<TrackData | null>(null);

  useEffect(() => {
    setLastArtistContext(sessionStorage.getItem("lastArtistContext"));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    apiFetch(`/api/track/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d: TrackData) => {
        if (cancelled) return;
        setData(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id]);

  const image = data?.meta?.image_url ?? null;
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
  const ar = data.artistRanking;
  const fromArtist = fromArtistParam ?? lastArtistContext;

  const trackName = ov.track_name ?? "Unbekannter Song";
  const artistName = ov.artist_name ?? null;
  const albumId = ov.album_id ?? null;
  const albumName = ov.album_name ?? null;
  const durationMs = data.meta?.duration_ms ?? null;
  const releaseDate = data.meta?.release_date ?? null;
  const popularity = data.meta?.popularity ?? null;

  const starts = ov.plays + ov.skip_count;

  // Heatmap auf Montag-zuerst umrechnen
  const cells = new Map<string, number>();
  let cellMax = 0;
  for (const c of data.heatmap ?? []) {
    cells.set(`${(c.weekday + 6) % 7}-${c.hour}`, c.plays);
    if (c.plays > cellMax) cellMax = c.plays;
  }

  return (
    <main className="max-w-[96rem] mx-auto px-4 md:px-8 xl:px-12 pt-6 space-y-6">
      {from === "artist" && fromArtist ? (
        <BackNavigation always rankingHref={`/artist?name=${encodeURIComponent(fromArtist)}`} rankingLabel={fromArtist} />
      ) : from === "album" && fromAlbum ? (
        <BackNavigation
          always
          rankingHref={`/album?id=${encodeURIComponent(fromAlbum)}`}
          rankingLabel={fromAlbumName ?? albumName ?? "Album"}
        />
      ) : (
        <BackNavigation rankingHref="/stats/tracks" rankingLabel="Alle Songs" />
      )}


      {data.isNew && (
        <NotPlayedNotice>
          {ov.skip_count > 0
            ? `Du hast diesen Song ${ov.skip_count}× gestartet, aber nie länger als 30 Sekunden gehört.`
            : "Du hast diesen Song noch nie gehört."}
        </NotPlayedNotice>
      )}

      <DetailHero image={image} icon={Music} eyebrow="Song" title={trackName} color={dominantColor}>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 justify-center md:justify-start">
          {artistName && (
            <Link
              prefetch
              href={`/artist?name=${encodeURIComponent(artistName)}`}
              className="text-xl font-medium text-white/75 hover:text-white transition-colors tracking-tight"
            >
              {artistName}
            </Link>
          )}
          {albumId && albumName && (
            <Link
              href={`/album?id=${encodeURIComponent(albumId)}`}
              className="glass-pill inline-flex items-center gap-1.5 px-3 h-8 text-sm font-medium text-white/80 hover:text-white hover:bg-white/[0.14] transition-colors max-w-full"
            >
              <Disc3 className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{albumName}</span>
            </Link>
          )}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          {!id.startsWith("local-") && (
            <a
              href={spotifyTrackUrl(id)}
              target="_blank"
              rel="noreferrer"
              className="h-12 px-5 rounded-full bg-white/[0.1] hover:bg-white/[0.16] text-base font-medium inline-flex items-center gap-2 transition-colors"
            >
              <ExternalLink className="w-4 h-4" /> Open in Spotify
            </a>
          )}
        </div>
      </DetailHero>

      {!data.isNew && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {r && (
              <RankCard
                label="All-Time-Ranking"
                rank={r.rank}
                total={r.total_tracks}
                unit="Songs"
                percentile={r.percentile}
              />
            )}
            {ar && artistName && (
              <RankCard
                label={`Bei ${artistName}`}
                rank={ar.rank}
                total={ar.total_tracks}
                unit="Songs"
                note={
                  ar.rank === 1
                    ? `Dein meistgehörter Song von ${artistName}.`
                    : `Einer deiner Top ${ar.rank} von ${artistName}.`
                }
              />
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatTile index={0} label="Streams" value={formatNumber(ov.plays)} />
            <StatTile index={1} label="Hörzeit" value={formatDuration(ov.minutes)} />
            <StatTile
              index={2}
              label="Ø gehört"
              value={ov.avg_completion != null ? `${Math.round(ov.avg_completion)}%` : "–"}
              sublabel="der Songlänge pro Stream"
            />
            <StatTile index={3} label="Tage mit diesem Song" value={formatNumber(ov.unique_days)} />
          </div>

          {ov.first_play && ov.last_play && (
            <div className="glass-card p-6">
              <SectionTitle>Chronik</SectionTitle>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-x-5 gap-y-6">
                <Fact label="Erstes Mal">{formatDate(ov.first_play)}</Fact>
                <Fact label="Zuletzt">{formatDate(ov.last_play)}</Fact>
                <Fact label="Längste Streak">
                  {data.longestStreak} {data.longestStreak === 1 ? "Tag" : "Tage"} in Folge
                </Fact>
                {data.peakYear && (
                  <Fact label="Peak-Jahr">
                    {data.peakYear.year} · {formatNumber(data.peakYear.plays)} Streams
                  </Fact>
                )}
                <Fact label="Im Shuffle">
                  {ov.plays > 0 ? Math.round((ov.shuffle_count / ov.plays) * 100) : 0}%
                </Fact>
                <Fact label="Skip-Rate">
                  {starts > 0 ? Math.round((ov.skip_count / starts) * 100) : 0}%
                  <span className="text-base text-night-light font-normal">
                    {" "}
                    · {formatNumber(ov.skip_count)} von {formatNumber(starts)}
                  </span>
                </Fact>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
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

            {cellMax > 0 && (
              <div className="glass-card p-6">
                <SectionTitle subtitle="Streams pro Wochentag und Stunde">
                  Wann hörst du diesen Song?
                </SectionTitle>
                <div className="overflow-x-auto no-scrollbar">
                  <div className="min-w-[420px]">
                    <div className="grid grid-cols-[2rem_repeat(24,minmax(0,1fr))] gap-[3px] text-xs text-white/55 mb-1">
                      <span />
                      {Array.from({ length: 24 }, (_, h) => (
                        <span key={h} className="text-center tabular-nums">
                          {h % 4 === 0 ? h : ""}
                        </span>
                      ))}
                    </div>
                    {DAYS.map((day, dIdx) => (
                      <div
                        key={day}
                        className="grid grid-cols-[2rem_repeat(24,minmax(0,1fr))] gap-[3px] mb-[3px] items-center"
                      >
                        <span className="text-sm text-night-light">{day}</span>
                        {Array.from({ length: 24 }, (_, h) => {
                          const plays = cells.get(`${dIdx}-${h}`) ?? 0;
                          return (
                            <div
                              key={h}
                              className="aspect-square rounded-sm"
                              style={{ backgroundColor: heat(plays / cellMax) }}
                              title={`${day} ${h}:00 · ${plays} ${plays === 1 ? "Stream" : "Streams"}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {(durationMs || popularity != null || releaseDate) && (
        <div className="glass-card p-6">
          <SectionTitle>Über diesen Song</SectionTitle>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
            {durationMs && (
              <Fact label="Länge">
                {Math.floor(durationMs / 60000)}:
                {String(Math.floor((durationMs % 60000) / 1000)).padStart(2, "0")} min
              </Fact>
            )}
            {releaseDate && <Fact label="Erschienen">{formatDate(releaseDate)}</Fact>}
            {popularity != null && <Fact label="Spotify-Popularität">{popularity} / 100</Fact>}
          </div>
        </div>
      )}
    </main>
  );
}
