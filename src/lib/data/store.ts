"use client";

/**
 * The parsed history, kept in this browser's IndexedDB so a reload does not
 * need the zip again. Nothing here is sent anywhere. `forgetHistory` deletes it.
 */

export interface HistoryColumns {
  /** local wall-clock time, "YYYY-MM-DD HH:MM:SS" */
  ts: string[];
  ms: number[];
  track: string[];
  artist: string[];
  album: (string | null)[];
  uri: string[];
  shuffle: number[];
  skipped: number[];
}

export interface History {
  source: "upload" | "sample";
  importedAt: string;
  columns: HistoryColumns;
}

const DB_NAME = "real-wrapped";
const STORE = "history";
const KEY = "current";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result as T);
        };
        tx.onerror = () => reject(tx.error);
      }),
  );
}

let cached: Promise<History | null> | null = null;

export function loadHistory(): Promise<History | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  cached ??= run<History | undefined>("readonly", (s) => s.get(KEY)).then((h) => h ?? null);
  return cached;
}

export async function saveHistory(history: History): Promise<void> {
  await run("readwrite", (s) => s.put(history, KEY));
  cached = Promise.resolve(history);
}

export async function forgetHistory(): Promise<void> {
  await run("readwrite", (s) => s.delete(KEY));
  cached = Promise.resolve(null);
}

/** Small summary for the UI, without loading the database. */
export async function historyInfo(): Promise<{ source: History["source"]; streams: number } | null> {
  const h = await loadHistory();
  return h ? { source: h.source, streams: h.columns.ts.length } : null;
}
