"use client";

import { NoDataError } from "@/lib/db";
import { NextResponse, type NextRequest } from "./next-shim";

/**
 * `apiFetch("/api/stats/overview")` answers what the server used to answer,
 * computed in the browser from the history in DuckDB-WASM.
 */


// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loader = () => Promise<{ GET: (...args: any[]) => Promise<Response> }>;

const STATS: Record<string, Loader> = {
  calendar: () => import("./routes/calendar"),
  discoveries: () => import("./routes/discoveries"),
  explore: () => import("./routes/explore"),
  "fun-facts": () => import("./routes/fun-facts"),
  genres: () => import("./routes/genres"),
  "genres-evolution": () => import("./routes/genres-evolution"),
  heatmap: () => import("./routes/heatmap"),
  "hours-breakdown": () => import("./routes/hours-breakdown"),
  insights: () => import("./routes/insights"),
  "monthly-top": () => import("./routes/monthly-top"),
  "on-this-day": () => import("./routes/on-this-day"),
  overview: () => import("./routes/overview"),
  personality: () => import("./routes/personality"),
  race: () => import("./routes/race"),
  "shuffle-stats": () => import("./routes/shuffle-stats"),
  "skip-stats": () => import("./routes/skip-stats"),
  streaks: () => import("./routes/streaks"),
  timeline: () => import("./routes/timeline"),
  "top-artists": () => import("./routes/top-artists"),
  "top-tracks": () => import("./routes/top-tracks"),
  "track-discoveries": () => import("./routes/track-discoveries"),
  wrapped: () => import("./routes/wrapped"),
};

const DETAIL: Record<string, [Loader, string]> = {
  album: [() => import("./routes/album"), "id"],
  artist: [() => import("./routes/artist"), "name"],
  track: [() => import("./routes/track"), "id"],
};

function resolve(path: string): { load: Loader; params: Record<string, string> } | null {
  const parts = path.replace(/^\/api\//, "").split("/");
  if (parts[0] === "stats" && parts.length === 2 && STATS[parts[1]]) {
    return { load: STATS[parts[1]], params: {} };
  }
  if (parts.length === 2 && DETAIL[parts[0]]) {
    const [load, key] = DETAIL[parts[0]];
    // Handlers decode the segment themselves, as Next.js passed it
    return { load, params: { [key]: parts[1] } };
  }
  return null;
}

export async function apiFetch(input: string, _init?: RequestInit): Promise<Response> {
  const url = new URL(input, "http://local");
  const route = resolve(url.pathname);
  if (!route) return NextResponse.json({ error: "not_found" }, { status: 404 });
  try {
    const { GET } = await route.load();
    return await GET({ nextUrl: url }, { params: Promise.resolve(route.params) });
  } catch (err) {
    if (err instanceof NoDataError) return NextResponse.json({ error: "no_data" }, { status: 409 });
    console.error(err);
    return NextResponse.json({ error: "query_failed" }, { status: 500 });
  }
}
