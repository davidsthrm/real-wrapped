"use client";

import { useEffect, useState } from "react";
import { formatNumber } from "@/lib/utils";
import { SectionTitle } from "./ui";
import { apiFetch } from "@/lib/local-api";

interface Cell {
  weekday: number;
  hour: number;
  minutes: number;
  plays: number;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAYS_FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Color strength for a share of 0–1: one color, faint → strong. */
export function heat(strength: number): string {
  if (strength <= 0) return "rgba(255,255,255,0.045)";
  return `rgba(123,97,255,${0.14 + Math.min(strength, 1) * 0.86})`;
}

export function Heatmap() {
  const [data, setData] = useState<Cell[] | null>(null);
  const [hover, setHover] = useState<Cell | null>(null);

  useEffect(() => {
    apiFetch("/api/stats/heatmap")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData([]));
  }, []);

  const map = new Map<string, Cell>();
  let max = 0;
  for (const c of data ?? []) {
    map.set(`${c.weekday}-${c.hour}`, c);
    if (c.minutes > max) max = c.minutes;
  }

  return (
    <div className="glass-card p-6">
      <SectionTitle
        subtitle="Minutes listened by weekday and hour"
        right={
          <div className="text-sm text-night-light h-9 flex items-center tabular-nums" aria-live="polite">
            {hover ? (
              <>
                <span className="text-white font-medium mr-2">
                  {DAYS_FULL[hover.weekday]}, {hover.hour}:00
                </span>
                {formatNumber(Math.round(hover.minutes))} min, {formatNumber(hover.plays)} streams
              </>
            ) : null}
          </div>
        }
      >
        When do you listen?
      </SectionTitle>

      {!data ? (
        <div className="h-60 skeleton" />
      ) : (
        <>
          <div className="overflow-x-auto no-scrollbar">
            <div className="min-w-[640px]">
              <div className="grid grid-cols-[2.25rem_repeat(24,minmax(0,1fr))] gap-1 text-xs text-white/55 mb-1">
                <span />
                {Array.from({ length: 24 }, (_, h) => (
                  <span key={h} className="text-center tabular-nums">
                    {h % 3 === 0 ? h : ""}
                  </span>
                ))}
              </div>
              {DAYS.map((day, dIdx) => (
                <div
                  key={day}
                  className="grid grid-cols-[2.25rem_repeat(24,minmax(0,1fr))] gap-1 mb-1 items-center"
                >
                  <span className="text-sm text-night-light">{day}</span>
                  {Array.from({ length: 24 }, (_, h) => {
                    const cell = map.get(`${dIdx}-${h}`) ?? {
                      weekday: dIdx,
                      hour: h,
                      minutes: 0,
                      plays: 0,
                    };
                    return (
                      <div
                        key={h}
                        className="h-7 rounded-sm transition-transform hover:scale-110 hover:z-10 relative"
                        style={{ backgroundColor: heat(max > 0 ? cell.minutes / max : 0) }}
                        onMouseEnter={() => setHover(cell)}
                        onMouseLeave={() => setHover(null)}
                        title={`${DAYS_FULL[dIdx]} ${h}:00: ${Math.round(cell.minutes)} min, ${cell.plays} streams`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 mt-4 text-xs text-white/55">
            <span>less</span>
            {[0, 0.25, 0.5, 0.75, 1].map((s) => (
              <span key={s} className="w-3.5 h-3.5 rounded-sm" style={{ backgroundColor: heat(s) }} />
            ))}
            <span>more</span>
          </div>
        </>
      )}
    </div>
  );
}
