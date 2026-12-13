"use client";

import { User, Music, Disc3 } from "lucide-react";
import { formatNumber, formatPercent } from "@/lib/utils";
import { useOverview, type OverviewData } from "@/lib/hooks/useOverview";
import { AnimatedNumber, Artwork, StatTile } from "./ui";

/** Hörzeit pro Jahr als kleine Säulen. */
function YearBars({ data }: { data: OverviewData["by_year"] }) {
  const max = Math.max(1, ...data.map((d) => d.hours));
  return (
    <div className="mt-auto pt-5" aria-hidden>
      <div className="flex items-end justify-between h-14">
        {data.map((d) => (
          <div
            key={d.year}
            className="w-6 rounded-t-sm bg-accent"
            style={{ height: `${Math.max((d.hours / max) * 100, 4)}%` }}
            title={`${d.year}: ${formatNumber(Math.round(d.hours))} Stunden`}
          />
        ))}
      </div>
      <div className="flex justify-between mt-1.5 text-xs text-white/55 tabular-nums">
        {data.map((d) => (
          <span key={d.year} className="w-6 text-center">
            {d.year}
          </span>
        ))}
      </div>
    </div>
  );
}

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const WEEKDAYS_ADVERB = ["montags", "dienstags", "mittwochs", "donnerstags", "freitags", "samstags", "sonntags"];

/** Der Wochentag mit den meisten Streams, z. B. "dienstags" */
function topWeekday(data: OverviewData["by_weekday"]) {
  const top = data.reduce((best, d) => (d.plays > best.plays ? d : best), data[0]);
  return top ? WEEKDAYS_ADVERB[top.weekday - 1] : null;
}

/** Streams pro Wochentag; der stärkste Tag ist hervorgehoben. */
function WeekdayBars({ data }: { data: OverviewData["by_weekday"] }) {
  const max = Math.max(1, ...data.map((d) => d.plays));
  return (
    <div className="mt-auto pt-5" aria-hidden>
      <div className="flex items-end justify-between h-10">
        {data.map((d) => (
          <div
            key={d.weekday}
            className={`w-3.5 rounded-t-sm ${d.plays === max ? "bg-accent" : "bg-white/20"}`}
            style={{ height: `${(d.plays / max) * 100}%` }}
            title={`${WEEKDAYS[d.weekday - 1]}: ${formatNumber(d.plays)} Streams`}
          />
        ))}
      </div>
      <div className="flex justify-between mt-1.5 text-xs text-white/55">
        {data.map((d) => (
          <span key={d.weekday} className={`w-3.5 text-center ${d.plays === max ? "text-accent font-medium" : ""}`}>
            {WEEKDAYS[d.weekday - 1]}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Kleines Bild mit ein, zwei Zeilen Text am Fuß einer Kachel. */
function Pick({
  image,
  icon,
  title,
  detail,
}: {
  image: string | null;
  icon: typeof Music;
  title: string;
  detail?: string;
}) {
  return (
    <div className="mt-auto pt-5 flex items-center gap-2.5 min-w-0">
      <Artwork src={image} alt="" icon={icon} className="!w-9 !h-9" />
      <div className="min-w-0">
        <div className="text-sm font-medium leading-snug line-clamp-2">{title}</div>
        {detail && <div className="text-sm text-night-light truncate">{detail}</div>}
      </div>
    </div>
  );
}

function Meter({ value }: { value: number }) {
  return (
    <div className="mt-auto pt-5">
      <div className="meter">
        <div style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
    </div>
  );
}

export function Overview() {
  const data = useOverview();

  if (!data) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="col-span-2 h-[190px] glass-card animate-pulse" />
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-[190px] glass-card animate-pulse" />
        ))}
      </div>
    );
  }

  const days = Math.max(
    1,
    (new Date(data.last_stream.slice(0, 10)).getTime() -
      new Date(data.first_stream.slice(0, 10)).getTime()) /
      86_400_000,
  );
  const topArtist = data.top_artists[0];
  const topAlbum = data.top_albums[0];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <StatTile
        index={0}
        className="col-span-2"
        label="Hörzeit"
        href="/stats/hours"
        value={
          <>
            <AnimatedNumber value={Math.round(data.total_hours)} />{" "}
            <span className="text-lg font-medium text-night-light">Stunden</span>
          </>
        }
        sublabel={`${Math.round(data.total_hours / 24)} Tage am Stück`}
      >
        <YearBars data={data.by_year} />
      </StatTile>

      <StatTile
        index={1}
        label="Streams"
        href="/stats/streams"
        value={<AnimatedNumber value={data.valid_plays} />}
        sublabel={
          topWeekday(data.by_weekday)
            ? `am meisten ${topWeekday(data.by_weekday)}`
            : `im Schnitt ${Math.round(data.valid_plays / days)} am Tag`
        }
      >
        <WeekdayBars data={data.by_weekday} />
      </StatTile>

      <StatTile
        index={2}
        label="Artists"
        href="/stats/artists"
        value={<AnimatedNumber value={data.unique_artists} />}
      >
        {topArtist && (
          <div className="mt-auto pt-5 flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
            <div className="flex -space-x-2.5 flex-shrink-0">
              {data.top_artists.map((a) => (
                <Artwork
                  key={a.name}
                  src={a.image_url}
                  alt=""
                  icon={User}
                  className="!w-9 !h-9 ring-2 ring-[#151615]"
                />
              ))}
            </div>
            <div className="text-sm min-w-0 leading-snug">
              <span className="text-night-light">allen voran </span>
              <span className="font-medium">{topArtist.name}</span>
            </div>
          </div>
        )}
      </StatTile>

      <StatTile
        index={3}
        label="Songs"
        href="/stats/tracks"
        value={<AnimatedNumber value={data.unique_tracks} />}
      >
        {data.top_track && (
          <Pick
            image={data.top_track.image_url}
            icon={Music}
            title={data.top_track.name}
            detail={data.top_track.artist}
          />
        )}
      </StatTile>

      <StatTile
        index={4}
        label="Alben"
        href="/stats/albums"
        value={<AnimatedNumber value={data.unique_albums} />}
      >
        {topAlbum && (
          <Pick image={topAlbum.image_url} icon={Disc3} title={topAlbum.name} detail={topAlbum.artist} />
        )}
      </StatTile>

      <StatTile
        index={5}
        label="Skip-Rate"
        href="/stats/skips"
        value={formatPercent(data.skip_rate)}
        sublabel="nach unter 30 Sekunden weiter"
      >
        <Meter value={data.skip_rate} />
      </StatTile>

      <StatTile
        index={6}
        label="Shuffle"
        href="/stats/shuffle"
        value={formatPercent(data.shuffle_rate)}
        sublabel="deiner Streams"
      >
        <Meter value={data.shuffle_rate} />
      </StatTile>
    </div>
  );
}
