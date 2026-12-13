"use client";

import { useState, useMemo, useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { formatNumber } from "@/lib/utils";

interface Props<T> {
  items: T[];
  loading: boolean;
  searchPlaceholder: string;
  filterFn: (item: T, query: string) => boolean;
  detailHref: (item: T) => string;
  renderItem: (item: T, position: number) => ReactNode;
  pageSize?: number;
}

export function PaginatedRanking<T>({
  items, loading, searchPlaceholder, filterFn, detailHref, renderItem,
  pageSize = 100,
}: Props<T>) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(pageSize);
  const query = search.trim().toLowerCase();

  // Position in der Gesamtrangliste — auch bei aktiver Suche
  const rankOf = useMemo(() => new Map(items.map((item, i) => [item, i + 1])), [items]);

  const filtered = useMemo(
    () => (query ? items.filter((it) => filterFn(it, query)) : items),
    [items, query, filterFn],
  );

  useEffect(() => {
    setShown(pageSize);
  }, [query, pageSize]);

  const visible = filtered.slice(0, shown);
  const hasMore = shown < filtered.length;

  function handleSearchKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && filtered.length > 0) {
      router.push(detailHref(filtered[0]));
    }
  }

  return (
    <>
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/55 pointer-events-none" />
        <input
          type="search"
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={handleSearchKey}
          className="field pl-11 pr-4 h-11 text-base"
        />
        {query && filtered.length > 0 && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white/55 hidden sm:block pointer-events-none">
            ↵ erstes Ergebnis öffnen
          </div>
        )}
      </div>

      {loading ? (
        <div className="glass-card p-2 space-y-1">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-14 skeleton" />
          ))}
        </div>
      ) : (
        <>
          <div className="glass-card p-2">
            {visible.map((item) => {
              const rank = rankOf.get(item) ?? 0;
              return <div key={rank}>{renderItem(item, rank)}</div>;
            })}
            {visible.length === 0 && (
              <div className="text-center py-12 text-night-light">
                {query ? `Keine Treffer für „${search}“` : "Zu dieser Auswahl gibt es keine Streams."}
              </div>
            )}
          </div>

          {hasMore ? (
            <button
              type="button"
              onClick={() => setShown(shown + pageSize)}
              className="glass-pill block mx-auto px-6 h-11 text-sm font-medium hover:bg-white/[0.14] transition-colors"
            >
              Nächste {Math.min(pageSize, filtered.length - shown)} laden
              <span className="text-night-light ml-2 tabular-nums">
                {formatNumber(shown)} von {formatNumber(filtered.length)}
              </span>
            </button>
          ) : (
            filtered.length > pageSize && (
              <div className="text-center text-sm text-white/55 py-2">
                Alle {formatNumber(filtered.length)} Einträge angezeigt
              </div>
            )
          )}
        </>
      )}
    </>
  );
}
