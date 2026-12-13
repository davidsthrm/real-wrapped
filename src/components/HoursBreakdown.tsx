"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { StatsListLayout } from "./StatsListLayout";
import { SectionTitle } from "./ui";
import { axisProps, barProps, gridProps, tooltipProps } from "@/lib/chartTheme";
import { formatNumber } from "@/lib/utils";
import { apiFetch } from "@/lib/local-api";

interface Data {
  totalHours?: number;
  byYear: Array<{ year: number; hours: number }>;
  byMonth: Array<{ month: string; hours: number }>;
  byWeekday: Array<{ weekday: number; hours: number }>;
  byHour: Array<{ hour: number; hours: number }>;
}

const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const hoursLabel = (v: number): [string, string] => [`${formatNumber(Math.round(v))} h`, "Hörzeit"];

export function HoursBreakdown() {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    apiFetch("/api/stats/hours-breakdown")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <StatsListLayout title="Hörzeit">
        <div className="h-72 glass-card animate-pulse" />
      </StatsListLayout>
    );
  }

  const totalHours = data.totalHours ?? data.byYear.reduce((s, y) => s + y.hours, 0);
  const weekdayData = data.byWeekday.map((w) => ({
    label: DAYS[w.weekday - 1] ?? "?",
    hours: w.hours,
  }));

  return (
    <StatsListLayout
      title="Hörzeit"
      subtitle={`${formatNumber(Math.round(totalHours))} Stunden, das sind ${Math.round(totalHours / 24)} Tage am Stück`}
    >
      <div className="glass-card p-6">
        <SectionTitle subtitle="Stunden">Pro Jahr</SectionTitle>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.byYear} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="year" {...axisProps} />
              <YAxis {...axisProps} />
              <Tooltip {...tooltipProps} formatter={hoursLabel} />
              <Bar dataKey="hours" {...barProps} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <SectionTitle subtitle="Stunden">Pro Wochentag</SectionTitle>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} />
                <Tooltip {...tooltipProps} formatter={hoursLabel} />
                <Bar dataKey="hours" {...barProps} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6">
          <SectionTitle subtitle="Stunden">Pro Tageszeit</SectionTitle>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byHour} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis
                  dataKey="hour"
                  {...axisProps}
                  interval={2}
                  tickFormatter={(h: number) => `${h}`}
                />
                <YAxis {...axisProps} />
                <Tooltip
                  {...tooltipProps}
                  formatter={hoursLabel}
                  labelFormatter={(h: number) => `${h}:00 Uhr`}
                />
                <Bar dataKey="hours" {...barProps} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </StatsListLayout>
  );
}
