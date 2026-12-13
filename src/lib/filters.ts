"use client";

import { useEffect, useSyncExternalStore } from "react";
import { NO_FILTERS, type Filters } from "@/lib/explore";

/**
 * The active filters of the rankings (artists, songs, albums). They apply to
 * all three pages together and live in the URL, so the back button, reloads
 * and shared links show the same state.
 */

const KEYS = Object.keys(NO_FILTERS) as Array<keyof Filters>;

let current: Filters = NO_FILTERS;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function isFiltered(filters: Filters): boolean {
  return KEYS.some((k) => filters[k] !== "");
}

/** "?genre=german+indie&year=2024", empty when nothing is filtered. */
export function filterQuery(filters: Partial<Filters>): string {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

function writeUrl() {
  const url = window.location.pathname + filterQuery(current) + window.location.hash;
  window.history.replaceState(window.history.state, "", url);
}

/** Replace the filters (e.g. when you click a genre on the home page). */
export function replaceFilters(next: Partial<Filters>) {
  current = { ...NO_FILTERS, ...next };
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * For the ranking pages: on open, reads the filters from the URL (or writes
 * the still active ones into it) and then keeps URL and state in sync.
 */
export function useFilters() {
  const filters = useSyncExternalStore(subscribe, () => current, () => NO_FILTERS);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (KEYS.some((k) => params.has(k))) {
      const fromUrl = { ...NO_FILTERS };
      for (const key of KEYS) fromUrl[key] = params.get(key) ?? "";
      current = fromUrl;
      emit();
    } else if (isFiltered(current)) {
      writeUrl();
    }
  }, []);

  function setFilter(key: keyof Filters, value: string) {
    current = { ...current, [key]: value };
    writeUrl();
    emit();
  }

  function reset() {
    current = NO_FILTERS;
    writeUrl();
    emit();
  }

  return { filters, setFilter, reset };
}
