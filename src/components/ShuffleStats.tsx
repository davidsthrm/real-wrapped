"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { StatsListLayout } from "./StatsListLayout";
import { SectionTitle, StatTile } from "./ui";
import { axisProps, barProps, gridProps, tooltipProps } from "@/lib/chartTheme";
import { formatNumber, formatPercent } from "@/lib/utils";
import { apiFetch } from "@/lib/local-api";

interface Data {
  overall: {
    shuffle_plays: number;
    no_shuffle_plays: number;
    total_plays: number;
    shuffle_rate: number;
  };
  byYear: Array<{ year: number; shuffle_rate: number; total: number }>;
}

export function ShuffleStats() {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    apiFetch("/api/stats/shuffle-stats")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <StatsListLayout title="Shuffle">
        <div className="h-72 glass-card animate-pulse" />
      </StatsListLayout>
    );
  }

  const o = data.overall;

  return (
    <StatsListLayout
      title="Shuffle"
      subtitle={`${formatPercent(o.shuffle_rate)} deiner Streams liefen im Shuffle-Modus`}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatTile
          index={0}
          label="Mit Shuffle"
          value={formatNumber(o.shuffle_plays)}
          sublabel={`${formatPercent(o.shuffle_rate)} aller Streams`}
        />
        <StatTile
          index={1}
          label="Ohne Shuffle"
          value={formatNumber(o.no_shuffle_plays)}
          sublabel={`${formatPercent(100 - o.shuffle_rate)} aller Streams`}
        />
      </div>

      <div className="glass-card p-6">
        <SectionTitle subtitle="Anteil der Streams im Shuffle-Modus, in %">
          Shuffle-Anteil pro Jahr
        </SectionTitle>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.byYear} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="year" {...axisProps} />
              <YAxis {...axisProps} domain={[0, 100]} />
              <Tooltip {...tooltipProps} formatter={(v: number) => [formatPercent(v), "Shuffle-Anteil"]} />
              <Bar dataKey="shuffle_rate" {...barProps} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </StatsListLayout>
  );
}
