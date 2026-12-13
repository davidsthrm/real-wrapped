"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { User } from "lucide-react";
import { StatsListLayout } from "./StatsListLayout";
import { TrackRow } from "./TrackRow";
import { Artwork, SectionTitle } from "./ui";
import { axisProps, barProps, gridProps, tooltipProps } from "@/lib/chartTheme";
import { formatNumber, formatPercent } from "@/lib/utils";
import { apiFetch } from "@/lib/local-api";

interface Track {
  track_name: string;
  artist_name: string;
  track_id: string;
  track_uri: string;
  skip_count: number;
  total_plays: number;
  skip_rate: number;
  image_url: string | null;
}

interface Artist {
  artist_name: string;
  skip_count: number;
  total_plays: number;
  skip_rate: number;
  image_url: string | null;
}

interface Data {
  topSkipped: Track[];
  topSkippedArtists: Artist[];
  overall: { skip_rate: number; total_skips: number; total_plays: number };
  byYear?: Array<{ year: number; skip_rate: number; total: number }>;
}

export function SkipStats() {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    apiFetch("/api/stats/skip-stats")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <StatsListLayout title="Skips">
        <div className="h-72 glass-card animate-pulse" />
      </StatsListLayout>
    );
  }

  return (
    <StatsListLayout
      title="Skips"
      subtitle={`You skipped ${formatNumber(data.overall.total_skips)} of ${formatNumber(data.overall.total_plays)} started songs within 30 seconds, that's ${formatPercent(data.overall.skip_rate)}`}
    >

      {data.byYear && data.byYear.length > 0 && (
        <div className="glass-card p-6">
          <SectionTitle subtitle="Share of started songs you skipped, in %">
            Skip rate per year
          </SectionTitle>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byYear} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="year" {...axisProps} />
                <YAxis {...axisProps} domain={[0, 100]} />
                <Tooltip {...tooltipProps} formatter={(v: number) => [formatPercent(v), "Skip rate"]} />
                <Bar dataKey="skip_rate" {...barProps} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="glass-card p-6">
          <SectionTitle subtitle="Songs with the most skips">
            Most skipped
          </SectionTitle>
          <div className="space-y-0.5">
            {data.topSkipped.slice(0, 30).map((t, i) => (
              <TrackRow
                key={t.track_id}
                rank={i + 1}
                id={t.track_id}
                name={t.track_name}
                artist={t.artist_name}
                image={t.image_url}
                href={`/track?id=${encodeURIComponent(t.track_id)}`}
                right={
                  <>
                    <div className="font-medium tabular-nums">
                      {formatNumber(t.skip_count)}{" "}
                      <span className="text-night-light text-sm font-normal">skips</span>
                    </div>
                    <div className="text-sm text-night-light tabular-nums">
                      {formatPercent(t.skip_rate, 0)} of {formatNumber(t.total_plays)}
                    </div>
                  </>
                }
              />
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <SectionTitle subtitle="At least 20 started songs">
            Artists with the highest skip rate
          </SectionTitle>
          <div className="space-y-0.5">
            {data.topSkippedArtists.slice(0, 30).map((a, i) => (
              <Link
                prefetch
                key={a.artist_name}
                href={`/artist?name=${encodeURIComponent(a.artist_name)}`}
                className="row group"
              >
                <span className="w-7 text-white/55 text-base tabular-nums text-center flex-shrink-0">
                  {i + 1}
                </span>
                <Artwork src={a.image_url} alt="" icon={User} />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{a.artist_name}</div>
                  <div className="text-sm text-night-light tabular-nums">
                    {formatNumber(a.total_plays)} started
                  </div>
                </div>
                <div className="text-right text-base flex-shrink-0">
                  <div className="font-medium tabular-nums">{formatPercent(a.skip_rate, 0)}</div>
                  <div className="text-sm text-night-light tabular-nums">
                    {formatNumber(a.skip_count)} skips
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </StatsListLayout>
  );
}
