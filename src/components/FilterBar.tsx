"use client";

import { useMemo } from "react";
import { X } from "lucide-react";
import {
  DECADES, FAMILIES, TIMES, topGenres, yearsIn, type ExploreData, type Filters,
} from "@/lib/explore";
import { isFiltered } from "@/lib/filters";
import { titleCase } from "@/lib/utils";

interface Props {
  data: ExploreData | null;
  filters: Filters;
  onChange: (key: keyof Filters, value: string) => void;
  onReset: () => void;
}

/** Eine Zeile Auswahlfelder. Was aktiv ist, leuchtet grün. */
export function FilterBar({ data, filters, onChange, onReset }: Props) {
  const years = useMemo(() => (data ? yearsIn(data) : []), [data]);
  const genres = useMemo(() => (data ? topGenres(data) : []), [data]);
  // Genres and release years need metadata this version does not have yet
  const hasReleaseYears = useMemo(() => !!data?.tracks.some((t) => t[4] > 0), [data]);

  const select = (
    key: keyof Filters,
    label: string,
    children: React.ReactNode,
  ) => (
    <select
      value={filters[key]}
      onChange={(e) => onChange(key, e.target.value)}
      className={`select-pill ${filters[key] ? "is-active" : ""}`}
      aria-label={label}
      title={label}
    >
      {children}
    </select>
  );

  return (
    // Auf dem Handy eine wischbare Zeile statt drei umbrechender
    <div className="flex md:flex-wrap items-center gap-2 max-md:overflow-x-auto max-md:-mx-4 max-md:px-4 no-scrollbar [&>*]:flex-none">
      {select(
        "year",
        "Gehört im Jahr",
        <>
          <option value="">Alle Jahre</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </>,
      )}

      {genres.length > 0 && select(
        "genre",
        "Genre",
        <>
          <option value="">Alle Genres</option>
          <optgroup label="Richtungen">
            {FAMILIES.map((f) => (
              <option key={f.id} value={`family:${f.id}`}>
                {f.label}
              </option>
            ))}
          </optgroup>
          <optgroup label="Genres">
            {genres.map((g) => (
              <option key={g} value={g}>
                {titleCase(g)}
              </option>
            ))}
          </optgroup>
        </>,
      )}

      {hasReleaseYears && select(
        "decade",
        "Erschienen im Jahrzehnt",
        <>
          <option value="">Jedes Jahrzehnt</option>
          {DECADES.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </>,
      )}

      {select(
        "time",
        "Tageszeit",
        <>
          <option value="">Jede Tageszeit</option>
          {TIMES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label} ({t.hint})
            </option>
          ))}
        </>,
      )}

      {select(
        "days",
        "Wochentage",
        <>
          <option value="">Jeder Wochentag</option>
          <option value="week">Werktags</option>
          <option value="weekend">Am Wochenende</option>
        </>,
      )}

      {isFiltered(filters) && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 h-8 px-3 rounded-full text-sm text-night-light hover:text-white hover:bg-white/[0.08] transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          Zurücksetzen
        </button>
      )}
    </div>
  );
}
