"use client";

import type { History, HistoryColumns } from "./store";

/**
 * A made-up listening history, generated in the browser from a fixed seed.
 * Artists, albums and songs are invented; nothing here comes from a real
 * person's export. It exists so the site can be tried before Spotify has
 * sent your own data.
 */

const FIRST = [
  "Velvet", "Paper", "Nova", "Quiet", "Golden", "Neon", "Silver", "Midnight", "Glass", "Hollow",
  "Electric", "Wild", "Lunar", "Saffron", "Cobalt", "Amber", "Static", "Northern", "Crystal", "Lucky",
  "Violet", "Echo", "Wooden", "Paper", "Atlas", "Summer", "Copper", "Little", "Distant", "Marble",
];
const SECOND = [
  "Harbor", "Moons", "Kites", "Rivers", "Foxes", "Parade", "Engines", "Gardens", "Signals", "Tides",
  "Lights", "Hearts", "Wolves", "Cities", "Echoes", "Bloom", "Static", "Satellites", "Lanterns", "Waves",
  "Pilots", "Dreams", "Season", "Machines", "Birds", "Arcade", "Orchard", "Club", "Choir", "Avenue",
];
const WORDS = [
  "slow", "light", "dance", "fire", "home", "blue", "late", "ocean", "gold", "runaway", "after", "glow",
  "honey", "night", "drive", "falling", "paper", "sugar", "storm", "fever", "orbit", "velvet", "sunday",
  "echo", "wire", "satellite", "bloom", "shadow", "tender", "static", "silver", "riot", "ghost", "garden",
  "highway", "neon", "summer", "tide", "lantern", "window", "radio", "smoke", "cherry", "rain", "kite",
];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Song {
  uri: string;
  title: string;
  album: string;
  ms: number;
  weight: number;
}

interface Artist {
  name: string;
  songs: Song[];
  weight: number;
  /** active between these day indices: tastes change over the years */
  from: number;
  to: number;
}

const pad = (n: number) => String(n).padStart(2, "0");
const cap = (w: string) => w[0].toUpperCase() + w.slice(1);

export function makeSampleHistory(): History {
  const rnd = mulberry32(2018);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  const title = (n: number) => {
    const words = new Set<string>();
    while (words.size < n) words.add(pick(WORDS));
    return [...words].map((w, i) => (i === 0 ? cap(w) : w)).join(" ");
  };

  const start = new Date(Date.UTC(2023, 2, 14));
  const end = new Date(Date.UTC(2026, 10, 30));
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);

  // Artists with Zipf-like popularity, each with a few albums
  const names = new Set<string>();
  while (names.size < 140) names.add(`${rnd() < 0.3 ? "The " : ""}${pick(FIRST)} ${pick(SECOND)}`);
  let songId = 0;
  const artists: Artist[] = [...names].map((name, rank) => {
    const songs: Song[] = [];
    const albums = rank < 12 ? 3 + Math.floor(rnd() * 2) : 1 + Math.floor(rnd() * 3);
    for (let a = 0; a < albums; a++) {
      const album = title(1 + Math.floor(rnd() * 2));
      const tracks = 5 + Math.floor(rnd() * 8);
      for (let t = 0; t < tracks; t++) {
        songs.push({
          uri: `spotify:track:sample${String(songId++).padStart(16, "0")}`,
          title: title(1 + Math.floor(rnd() * 3)),
          album,
          ms: Math.round((140 + rnd() * 140) * 1000),
          weight: 1 / Math.pow(t + 1 + rnd() * 3, 0.7),
        });
      }
    }
    const from = rank < 15 ? 0 : Math.floor(rnd() * days * 0.9);
    const to = Math.min(days, from + Math.floor(days * (0.3 + rnd() * 0.9)));
    return { name, songs, weight: 1 / Math.pow(rank + 1, 0.75), from, to };
  });

  const choose = <T extends { weight: number }>(xs: T[]): T => {
    const total = xs.reduce((s, x) => s + x.weight, 0);
    let r = rnd() * total;
    for (const x of xs) if ((r -= x.weight) <= 0) return x;
    return xs[xs.length - 1];
  };

  // Hours people tend to listen: commute, afternoon, evening
  const HOUR_WEIGHTS = [1, 0.5, 0.2, 0.1, 0.1, 0.3, 1.2, 3, 3.2, 2, 1.5, 1.6, 2, 1.8, 1.7, 2, 2.4, 3, 3.2, 3, 2.8, 2.6, 2, 1.4];
  const hours = HOUR_WEIGHTS.map((weight, hour) => ({ hour, weight }));

  const cols: HistoryColumns = { ts: [], ms: [], track: [], artist: [], album: [], uri: [], shuffle: [], skipped: [] };

  for (let d = 0; d < days; d++) {
    const day = new Date(start.getTime() + d * 86_400_000);
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    const sessions = Math.floor(rnd() * (weekend ? 4 : 3)) + (rnd() < 0.85 ? 1 : 0);
    const active = artists.filter((a) => d >= a.from && d <= a.to);
    if (active.length === 0) continue;

    for (let s = 0; s < sessions; s++) {
      const shuffle = rnd() < 0.45;
      let t = new Date(day);
      t.setUTCHours(choose(hours).hour, Math.floor(rnd() * 60), Math.floor(rnd() * 60));
      const length = 4 + Math.floor(rnd() * 18);
      // A session sticks to a few artists
      const mood = Array.from({ length: 3 }, () => pick(active));

      for (let i = 0; i < length; i++) {
        const artist = rnd() < 0.6 ? pick(mood) : choose(active);
        const song = choose(artist.songs);
        const skipped = rnd() < (shuffle ? 0.22 : 0.12);
        const ms = skipped ? Math.floor(2000 + rnd() * 25000) : rnd() < 0.9 ? song.ms : Math.floor(song.ms * (0.4 + rnd() * 0.5));

        cols.ts.push(
          `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())} ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`,
        );
        cols.ms.push(ms);
        cols.track.push(song.title);
        cols.artist.push(artist.name);
        cols.album.push(song.album);
        cols.uri.push(song.uri);
        cols.shuffle.push(shuffle ? 1 : 0);
        cols.skipped.push(skipped ? 1 : 0);
        t = new Date(t.getTime() + ms + 500);
      }
    }
  }

  return { source: "sample", importedAt: new Date().toISOString(), columns: cols };
}
