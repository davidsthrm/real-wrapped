"use client";

import { useEffect, useState } from "react";
import { cn, formatDate, formatNumber, formatPercent } from "@/lib/utils";
import { SectionTitle } from "./ui";
import { apiFetch } from "@/lib/local-api";

interface Trait {
  axis: string;
  value: number;
  left: string;
  right: string;
  description: string;
}

interface PersonalityData {
  personality: string;
  traits: Trait[];
}

interface InsightsData {
  topHour: { hour: number; plays: number };
  longestTrack: { track_name: string; artist_name: string; avg_min: number } | null;
  busiestDay: { day: string; plays: number; minutes: number } | null;
  mostSkipped: { track_name: string; artist_name: string; skip_rate: number } | null;
}

interface FunFact {
  headline: string;
  text: string;
}

interface Item {
  label: string;
  value: string;
  detail?: string;
}

function load<T>(url: string, set: (d: T) => void, fallback: T) {
  apiFetch(url)
    .then((r) => (r.ok ? r.json() : fallback))
    .then(set)
    .catch(() => set(fallback));
}

/**
 * Fun facts arrive as finished sentences (headline + text). Only the ones not
 * already shown in the stats above count here: total time and most played
 * song are dropped. They are recognized by their wording.
 */
function fromFacts(facts: FunFact[]): Item[] {
  const items: Item[] = [];
  const month = facts.find((f) => f.text.startsWith("Your biggest month"));
  if (month) {
    items.push({
      label: "Record month",
      value: month.headline,
      detail: month.text.replace(/^Your biggest month:\s*/, "").replace(/\.$/, ""),
    });
  }
  const streak = facts.find((f) => f.headline.endsWith("in a row"));
  if (streak) {
    items.push({
      label: "On repeat",
      value: streak.headline,
      detail: streak.text.replace(/\s*played this many times back to back\.$/, ""),
    });
  }
  const once = facts.find((f) => /^[\d,]+ songs$/.test(f.headline));
  if (once) items.push({ label: "Played just once", value: once.headline, detail: "and never again" });
  const late = facts.find((f) => /^\d{2}:\d{2}$/.test(f.headline));
  if (late) items.push({ label: "Latest stream", value: late.headline });
  return items;
}

/**
 * How you listen, in one section: the listening personality with its five axes,
 * then records and quirks. Repeats no numbers already shown above.
 */
export function Habits() {
  const [personality, setPersonality] = useState<PersonalityData | null | undefined>();
  const [insights, setInsights] = useState<InsightsData | null | undefined>();
  const [facts, setFacts] = useState<FunFact[] | undefined>();

  useEffect(() => {
    load<PersonalityData | null>("/api/stats/personality", setPersonality, null);
    load<InsightsData | null>("/api/stats/insights", setInsights, null);
    load<{ facts?: FunFact[] }>("/api/stats/fun-facts", (d) => setFacts(d.facts ?? []), {});
  }, []);

  if (personality === undefined || insights === undefined || facts === undefined) {
    return <div className="h-[28rem] glass-card animate-pulse" />;
  }

  const items: Item[] = [];
  if (insights?.topHour) {
    items.push({
      label: "Peak hour",
      value: `${insights.topHour.hour}:00`,
      detail: `${formatNumber(insights.topHour.plays)} streams in that hour`,
    });
  }
  if (insights?.busiestDay) {
    items.push({
      label: "Biggest day",
      value: formatDate(insights.busiestDay.day),
      detail: `${formatNumber(insights.busiestDay.plays)} streams, ${Math.round(insights.busiestDay.minutes / 60)} h`,
    });
  }
  if (insights?.longestTrack) {
    items.push({
      label: "Most patient with",
      value: insights.longestTrack.track_name,
      detail: `${insights.longestTrack.artist_name}, avg. ${insights.longestTrack.avg_min.toLocaleString("en-US")} min per stream`,
    });
  }
  if (insights?.mostSkipped) {
    items.push({
      label: "Almost always skipped",
      value: insights.mostSkipped.track_name,
      detail: `${insights.mostSkipped.artist_name}, ${formatPercent(insights.mostSkipped.skip_rate, 0)} skip rate`,
    });
  }
  items.push(...fromFacts(facts));

  if (!personality && items.length === 0) return null;

  return (
    <section className="glass-card p-6 md:p-8">
      <SectionTitle>How you listen</SectionTitle>

      {personality && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-x-12 gap-y-6">
          <div>
            <p className="text-sm text-night-light">Your listening personality</p>
            <p className="text-2xl font-bold tracking-[-0.03em] mt-1">{personality.personality}</p>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
            {personality.traits.map((t) => (
              <li key={t.axis}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className={cn(t.value < 50 ? "font-medium" : "text-white/55")}>{t.left}</span>
                  <span className={cn(t.value > 50 ? "font-medium" : "text-white/55")}>{t.right}</span>
                </div>
                <div
                  className="meter mt-2"
                  role="img"
                  aria-label={`${t.axis}: ${t.value}% between ${t.left} and ${t.right}`}
                >
                  <div style={{ width: `${t.value}%` }} />
                </div>
                <p className="text-sm text-night-light mt-2">{t.description}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {items.length > 0 && (
        <dl
          className={cn(
            "grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-7",
            personality && "mt-8 pt-8 border-t border-white/[0.08]",
          )}
        >
          {items.map((item) => (
            <div key={item.label} className="min-w-0">
              <dt className="text-sm text-night-light">{item.label}</dt>
              <dd className="text-lg font-semibold tracking-tight leading-snug line-clamp-2 mt-1">{item.value}</dd>
              {item.detail && <dd className="text-sm text-night-light mt-1">{item.detail}</dd>}
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
