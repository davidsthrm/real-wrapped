"use client";

import { useEffect, useSyncExternalStore } from "react";
import { NO_FILTERS, type Filters } from "@/lib/explore";

/**
 * Die aktiven Filter der Ranglisten (Artists, Tracks, Alben). Sie gelten für
 * alle drei Seiten gemeinsam und stehen in der URL, damit Zurück-Button,
 * Neuladen und geteilte Links denselben Stand zeigen.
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

/** "?genre=german+indie&year=2024" — leer, wenn nichts gefiltert ist. */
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

/** Filter ersetzen (z. B. beim Klick auf ein Genre auf der Startseite). */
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
 * Für die Ranglisten-Seiten: liest beim Öffnen die Filter aus der URL (oder
 * trägt die noch aktiven dort ein) und hält URL und Zustand danach synchron.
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
