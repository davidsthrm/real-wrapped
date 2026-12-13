"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { formatNumber, formatPercent, titleCase } from "@/lib/utils";
import { filterQuery, replaceFilters } from "@/lib/filters";
import { SectionTitle } from "./ui";
import { apiFetch } from "@/lib/local-api";

interface Genre {
  genre: string;
  plays: number;
  share: number;
}

interface EvolutionPoint {
  year: string;
  [genre: string]: number | string;
}

type Mode = "snapshot" | "evolution";

export function Genres({ years }: { years: number[] }) {
  const [mode, setMode] = useState<Mode>("snapshot");
  const [year, setYear] = useState("all");
  const [data, setData] = useState<Genre[] | null>(null);
  const [evolution, setEvolution] = useState<{ data: EvolutionPoint[]; genres: string[] } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (mode !== "snapshot") return;
    let cancelled = false;
    setError(false);
    apiFetch(`/api/stats/genres?year=${year}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setData(Array.isArray(d) ? d : []);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [year, mode]);

  useEffect(() => {
    if (mode !== "evolution" || evolution) return;
    let cancelled = false;
    setError(false);
    apiFetch("/api/stats/genres-evolution")
      .then((r) => r.json())
      .then((res) => {
        if (!cancelled) setEvolution({ data: res.data ?? [], genres: res.genres ?? [] });
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, evolution]);

  const loading = mode === "snapshot" ? !data : !evolution;

  return (
    <div className="glass-card p-6">
      <SectionTitle
        subtitle={
          mode === "snapshot"
            ? "Anteil deiner Streams, Genres laut Spotify"
            : "Anteil deiner Streams pro Jahr"
        }
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="segmented" role="group" aria-label="Ansicht">
              <button type="button" aria-pressed={mode === "snapshot"} onClick={() => setMode("snapshot")}>
                Verteilung
              </button>
              <button type="button" aria-pressed={mode === "evolution"} onClick={() => setMode("evolution")}>
                Entwicklung
              </button>
            </div>
            {mode === "snapshot" && (
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="select-pill"
                aria-label="Zeitraum"
              >
                <option value="all">Alle Jahre</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}
          </div>
        }
      >
        Deine Genres
      </SectionTitle>

      {error ? (
        <p className="text-night-light text-base py-8 text-center">
          Daten konnten nicht geladen werden.
        </p>
      ) : loading ? (
        <div className="h-64 skeleton" />
      ) : mode === "snapshot" ? (
        <GenreBars data={data!} year={year === "all" ? "" : year} />
      ) : (
        <GenreMatrix data={evolution!.data} genres={evolution!.genres} />
      )}
    </div>
  );
}

/** Rangliste mit dünnen Balken — eine Farbe, die Länge trägt den Wert. */
function GenreBars({ data, year }: { data: Genre[]; year: string }) {
  if (data.length === 0) {
    return (
      <p className="text-night-light text-base py-8 text-center">
        Keine Genre-Daten für {year || "diesen Zeitraum"}.
      </p>
    );
  }
  const max = data[0].share || 1;
  const half = Math.ceil(data.length / 2);

  // Ein Klick öffnet die Artist-Rangliste für dieses Genre
  const bar = (g: Genre, i: number) => {
    const filters = { genre: g.genre, year };
    return (
    <Link
      key={g.genre}
      href={`/stats/artists${filterQuery(filters)}`}
      onClick={() => replaceFilters(filters)}
      title={`${formatNumber(g.plays)} Streams · Artists ansehen`}
      className="block group -mx-2 px-2 py-1 rounded-md hover:bg-white/[0.05] transition-colors"
    >
      <div className="flex items-baseline justify-between gap-3 mb-1.5 text-base">
        <span className="truncate">
          <span className="text-white/55 tabular-nums inline-block w-6">{i + 1}</span>
          {titleCase(g.genre)}
        </span>
        <span className="text-night-light tabular-nums flex-shrink-0">
          {formatPercent(g.share, 1, true)}
        </span>
      </div>
      <div className="meter">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${(g.share / max) * 100}%` }}
          transition={{ duration: 0.7, delay: i * 0.03, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </div>
    </Link>
    );
  };

  // Zwei Spalten, die Rangfolge läuft jeweils von oben nach unten
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-1.5">
      <div className="space-y-1.5">{data.slice(0, half).map((g, i) => bar(g, i))}</div>
      <div className="space-y-1.5">{data.slice(half).map((g, i) => bar(g, i + half))}</div>
    </div>
  );
}

/** Genre × Jahr: Die Farbstärke zeigt den Anteil, die Zahl steht in der Zelle. */
function GenreMatrix({ data, genres }: { data: EvolutionPoint[]; genres: string[] }) {
  if (data.length === 0 || genres.length === 0) {
    return <p className="text-night-light text-base py-8 text-center">Keine Entwicklungsdaten.</p>;
  }
  const max = Math.max(1, ...data.flatMap((row) => genres.map((g) => Number(row[g]) || 0)));

  return (
    <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
      <table className="w-full min-w-[560px] border-separate border-spacing-1 text-base">
        <thead>
          <tr>
            <th className="text-left font-normal text-white/55 text-sm pb-1">Genre</th>
            {data.map((row) => (
              <th key={row.year} className="font-normal text-white/55 text-sm pb-1 tabular-nums">
                {row.year}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {genres.map((g) => (
            <tr key={g}>
              <th className="text-left font-medium pr-3 whitespace-nowrap">{titleCase(g)}</th>
              {data.map((row) => {
                const value = Number(row[g]) || 0;
                const strength = value / max;
                return (
                  <td
                    key={row.year}
                    className="h-10 rounded-md text-center text-sm tabular-nums"
                    style={{
                      backgroundColor:
                        value === 0
                          ? "rgba(255,255,255,0.04)"
                          : `rgba(29,185,84,${0.1 + strength * 0.8})`,
                      color: strength > 0.55 ? "#000" : "rgba(255,255,255,0.85)",
                      fontWeight: strength > 0.55 ? 600 : 400,
                    }}
                    title={`${g} · ${row.year}: ${value}% deiner Streams`}
                  >
                    {value === 0 ? "–" : `${Math.round(value)}%`}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
