// Copies the DuckDB-WASM engine into public/duckdb, so the site serves it
// itself and no request goes to a CDN.
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const from = join("node_modules", "@duckdb", "duckdb-wasm", "dist");
const to = join("public", "duckdb");
mkdirSync(to, { recursive: true });
for (const file of [
  "duckdb-eh.wasm",
  "duckdb-browser-eh.worker.js",
  "duckdb-mvp.wasm",
  "duckdb-browser-mvp.worker.js",
]) {
  copyFileSync(join(from, file), join(to, file));
}
