"use client";

import type { AsyncDuckDBConnection } from "@duckdb/duckdb-wasm";
import { loadHistory, type History } from "@/lib/data/store";

/**
 * DuckDB running in the browser (WebAssembly). The streaming history lives
 * only here and in this browser's IndexedDB; no query leaves the device.
 * The engine files are served by the site itself (scripts/copy-duckdb.mjs).
 */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export class NoDataError extends Error {
  constructor() {
    super("no_data");
  }
}

let ready: Promise<AsyncDuckDBConnection> | null = null;

async function start(): Promise<AsyncDuckDBConnection> {
  const history = await loadHistory();
  if (!history) throw new NoDataError();

  const duckdb = await import("@duckdb/duckdb-wasm");
  const files = `${location.origin}${BASE}/duckdb`;
  const bundle = await duckdb.selectBundle({
    mvp: { mainModule: `${files}/duckdb-mvp.wasm`, mainWorker: `${files}/duckdb-browser-mvp.worker.js` },
    eh: { mainModule: `${files}/duckdb-eh.wasm`, mainWorker: `${files}/duckdb-browser-eh.worker.js` },
  });
  const worker = new Worker(bundle.mainWorker!);
  const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
  await db.instantiate(bundle.mainModule);
  await db.open({
    query: { castBigIntToDouble: true, castDecimalToDouble: true, castTimestampToDate: true },
  });
  const conn = await db.connect();
  // Never fetch extensions from the internet
  await conn.query(`SET autoinstall_known_extensions = false`);
  await conn.query(`SET autoload_known_extensions = false`);
  await buildTables(conn, history);
  return conn;
}

/** The tables the queries expect, filled from the history in the browser. */
async function buildTables(conn: AsyncDuckDBConnection, history: History) {
  const arrow = await import("apache-arrow");
  const { ts, ms, track, artist, album, uri, shuffle, skipped } = history.columns;
  const table = arrow.tableFromArrays({
    ts_text: ts,
    ms_played: Float64Array.from(ms),
    track_name: track,
    artist_name: artist,
    album_name: album,
    track_uri: uri,
    shuffle: shuffle.map(Boolean),
    skipped: skipped.map(Boolean),
  });
  await conn.insertArrowTable(table, { name: "raw_streams" });

  await conn.query(`
    CREATE TABLE streams AS
    SELECT
      CAST(ts_text AS TIMESTAMP) AS ts,
      CAST(ms_played AS BIGINT) AS ms_played,
      track_name,
      artist_name,
      album_name,
      track_uri,
      replace(track_uri, 'spotify:track:', '') AS track_id,
      CASE WHEN album_name IS NOT NULL
        THEN 'local-' || md5(concat_ws(chr(31), album_name, artist_name)) END AS album_id,
      shuffle,
      skipped
    FROM raw_streams
  `);
  await conn.query(`DROP TABLE raw_streams`);

  // No Spotify API in this version: covers, genres and release years stay unknown
  await conn.query(`
    CREATE TABLE track_metadata (
      track_id VARCHAR, track_uri VARCHAR, name VARCHAR, artist VARCHAR, artist_id VARCHAR,
      album VARCHAR, album_id VARCHAR, album_image_url VARCHAR, preview_url VARCHAR,
      popularity INTEGER, duration_ms INTEGER, explicit BOOLEAN, release_date VARCHAR,
      fetched_at TIMESTAMP
    )
  `);
  await conn.query(`
    CREATE TABLE artists AS
    SELECT DISTINCT
      artist_name AS name,
      NULL::VARCHAR AS artist_id,
      NULL::VARCHAR AS image_url,
      NULL::INTEGER AS followers,
      NULL::VARCHAR[] AS genres
    FROM streams
    WHERE artist_name IS NOT NULL
  `);
  await conn.query(`
    CREATE TABLE albums AS
    SELECT album_id, mode(album_name) AS name, mode(artist_name) AS artist, NULL::VARCHAR AS image_url
    FROM streams
    WHERE album_id IS NOT NULL
    GROUP BY album_id
  `);
}

function connection(): Promise<AsyncDuckDBConnection> {
  ready ??= start().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}

/** Runs SQL and returns plain objects (numbers, strings, arrays). */
export async function query<T = Record<string, unknown>>(sql: string): Promise<T[]> {
  const conn = await connection();
  const result = await conn.query(sql);
  return result.toArray().map((row) => convertRow(row.toJSON())) as T[];
}

function convertRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) out[k] = convertValue(v);
  return out;
}

const pad = (n: number) => String(n).padStart(2, "0");

function convertValue(v: unknown): unknown {
  if (typeof v === "bigint") return Number(v);
  // Timestamps are wall-clock times without a zone: keep them that way
  if (v instanceof Date) {
    return (
      `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}-${pad(v.getUTCDate())}` +
      `T${pad(v.getUTCHours())}:${pad(v.getUTCMinutes())}:${pad(v.getUTCSeconds())}`
    );
  }
  if (v && typeof v === "object") {
    // Arrow lists and structs
    if (typeof (v as { toArray?: unknown }).toArray === "function") {
      return Array.from((v as { toArray: () => ArrayLike<unknown> }).toArray(), convertValue);
    }
    if (typeof (v as { toJSON?: unknown }).toJSON === "function") {
      return convertRow((v as { toJSON: () => Record<string, unknown> }).toJSON());
    }
  }
  return v;
}
