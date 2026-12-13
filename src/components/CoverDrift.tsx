"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export interface DriftItem {
  key: string;
  href: string;
  image: string;
  label: string;
}

/**
 * Covers that drift slowly: vertically in columns (home, artist) or
 * horizontally in lanes (rankings). Neighbors move in opposite directions,
 * hover pauses everything, each cover links to its page. The list runs
 * twice so the loop is seamless; the second copy is hidden from screen
 * readers and keyboard. With reduced motion everything stands still.
 * Covers are unknown in this version, so callers usually pass no items.
 */
export function CoverDrift({
  items,
  axis,
  lanes,
  label,
  className,
  coverClassName,
  /** Seconds per cover and pass */
  pace = 4,
  /** Pad every lane to at least this many covers (repeated), so one copy is
   *  wider than the strip and the loop shows no gap */
  minPerLane = 0,
}: {
  items: DriftItem[];
  axis: "x" | "y";
  lanes: number;
  label: string;
  className?: string;
  coverClassName?: string;
  pace?: number;
  minPerLane?: number;
}) {
  const groups = Array.from({ length: lanes }, (_, l) => {
    const g = items.filter((_, i) => i % lanes === l);
    // repeat offset by one so the same cover never lands next to itself
    const out = [...g];
    for (let i = 0; g.length && out.length < minPerLane; i++) out.push(g[(i + 1) % g.length]);
    return out;
  }).filter((g) => g.length);
  if (!groups.length) return null;
  return (
    <div
      className={cn("cover-wall", axis === "x" ? "cover-wall-x flex flex-col gap-3 overflow-hidden" : "flex gap-3", className)}
      aria-label={label}
    >
      {groups.map((group, l) => (
        <div key={l} className={axis === "y" ? "flex-1 min-w-0" : undefined}>
          <div
            className={cn(
              "cover-track flex gap-3",
              axis === "y" ? "cover-track-y flex-col" : "cover-track-x w-max",
            )}
            style={{
              animationDuration: `${group.length * pace + l * 9}s`,
              animationDirection: l % 2 ? "reverse" : "normal",
            }}
          >
            {[...group, ...group].map((item, i) => {
              const copy = i >= group.length;
              return (
                <Link
                  key={`${item.key}-${i}`}
                  href={item.href}
                  title={item.label}
                  aria-hidden={copy || undefined}
                  tabIndex={copy ? -1 : undefined}
                  className={cn(
                    "block aspect-square flex-none overflow-hidden bg-white/[0.04] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.9)]",
                    "transition-transform duration-300 ease-[var(--ease-out)] focus-visible:scale-[1.05] [@media(hover:hover)_and_(pointer:fine)]:hover:scale-[1.05]",
                    "rounded-lg",
                    axis === "y" && "w-full",
                    coverClassName,
                  )}
                >
                  <img src={item.image} alt={copy ? "" : item.label} className="w-full h-full object-cover" />
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The first n rows with an image as covers; identical images (songs of one album) only once */
export function topCovers<T>(rows: T[], toItem: (row: T) => Omit<DriftItem, "image"> & { image: string | null }, n = 24): DriftItem[] {
  const seen = new Set<string>();
  const out: DriftItem[] = [];
  for (const row of rows) {
    const item = toItem(row);
    if (!item.image || seen.has(item.image)) continue;
    seen.add(item.image);
    out.push(item as DriftItem);
    if (out.length === n) break;
  }
  return out;
}
