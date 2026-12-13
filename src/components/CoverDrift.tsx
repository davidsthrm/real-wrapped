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
 * Cover, die langsam durchlaufen: senkrecht in Spalten (Startseite, Artist)
 * oder waagerecht in Bahnen (Ranglisten). Nachbarn laufen gegeneinander,
 * Hover hält alles an, jedes Cover führt zu seiner Seite. Die Liste läuft
 * doppelt, damit die Schleife nahtlos ist; die zweite Kopie ist für
 * Screenreader und Tastatur unsichtbar. Bei reduzierter Bewegung steht alles.
 */
export function CoverDrift({
  items,
  axis,
  lanes,
  label,
  className,
  coverClassName,
  /** Sekunden pro Cover und Durchlauf */
  pace = 4,
  /** Jede Bahn auf mindestens so viele Cover auffüllen (wiederholt), damit eine
   *  Kopie breiter ist als der Streifen und beim Umlauf keine Lücke klafft */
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
    // um eine Stelle versetzt wiederholen, damit gleiche Cover nicht nebeneinander landen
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

/** Die ersten n Zeilen mit Bild als Cover; gleiche Bilder (Songs eines Albums) nur einmal */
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
