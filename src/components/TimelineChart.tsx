"use client";

import { useEffect, useState } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { ACCENT, axisProps, gridProps, tooltipProps } from "@/lib/chartTheme";
import { SectionTitle } from "./ui";
import { apiFetch } from "@/lib/local-api";

interface TimelineEntry {
  month: string;
  plays: number;
  hours: number;
  unique_artists: number;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2024-07" → "Jul 2024" */
function monthLabel(key: string): string {
  const [y, m] = key.split("-");
  return `${MONTHS[Number(m) - 1] ?? m} ${y}`;
}

export function TimelineChart() {
  const [data, setData] = useState<TimelineEntry[] | null>(null);

  useEffect(() => {
    apiFetch("/api/stats/timeline")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData([]));
  }, []);

  if (!data) {
    return <div className="glass-card h-[400px] animate-pulse" />;
  }

  // One axis label per year (at January) instead of labeling every month
  const yearTicks = data.filter((d) => d.month.endsWith("-01")).map((d) => d.month);

  return (
    <div className="glass-card p-6">
      <SectionTitle subtitle="Hours per month">
        Listening time over the years
      </SectionTitle>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="timelineFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={ACCENT} stopOpacity={0.28} />
                <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid {...gridProps} />
            <XAxis
              dataKey="month"
              ticks={yearTicks}
              tickFormatter={(m: string) => m.slice(0, 4)}
              {...axisProps}
            />
            <YAxis {...axisProps} />
            <Tooltip
              {...tooltipProps}
              cursor={{ stroke: "rgba(255,255,255,0.25)", strokeWidth: 1 }}
              labelFormatter={(m: string) => monthLabel(m)}
              formatter={(value: number) => [`${value} h`, "Listening time"]}
            />
            <Area
              type="monotone"
              dataKey="hours"
              stroke={ACCENT}
              strokeWidth={2}
              fill="url(#timelineFill)"
              activeDot={{ r: 4, stroke: "#0b0b0b", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
