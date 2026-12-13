"use client";

import { apiFetch } from "@/lib/local-api";
/**
 * Filters and rankings in the browser. The dataset comes once from
 * /api/stats/explore (computed locally from your export); everything else
 * (year, genre, decade, time of day, days of the week) is counted here, so
 * every combination works on a static site.
 */

export interface Filters {
  /** Year the stream was played, e.g. "2024" */
  year: string;
  /** Genre name or a style like "family:deutsch" */
  genre: string;
  /** Decade the song was released: "2010", "1990", … or "older" */
  decade: string;
  /** Time of day: "0" mornings … "3" at night */
  time: string;
  /** "week" = Mon–Fri, "weekend" = Sat/Sun */
  days: string;
}

export const NO_FILTERS: Filters = { year: "", genre: "", decade: "", time: "", days: "" };

/** [name, image, genre indexes] */
type ArtistTuple = [string, string, number[]];
/** [album_id, name, artist, image] */
type AlbumTuple = [string, string, string, string];
/** [track_id, name, artist index, album index, release year (0 = unknown)] */
type TrackTuple = [string, string, number, number, number];

export interface ExploreData {
  imagePrefix: string;
  artists: ArtistTuple[];
  albums: AlbumTuple[];
  tracks: TrackTuple[];
  genres: string[];
  /** Columns of equal length: track, artist, year, weekday (1 = Mon), time of day, streams, seconds */
  plays: { t: number[]; a: number[]; y: number[]; w: number[]; d: number[]; c: number[]; s: number[] };
}

/** Styles group related Spotify genres ("german indie", "german pop" … → German). */
export const FAMILIES: Array<{ id: string; label: string; match: RegExp }> = [
  { id: "deutsch", label: "German", match: /german|deutsch|schlager/ },
  { id: "hiphop", label: "Hip-Hop & Rap", match: /hip hop|rap\b|drill|trap|grime|g-funk/ },
  { id: "elektro", label: "Electronic", match: /house|edm|techno|tekno|dance|trance|electro|hardstyle|big room|dubstep|drum and bass/ },
  { id: "indie", label: "Indie", match: /indie|alternative/ },
  { id: "pop", label: "Pop", match: /\bpop\b/ },
  { id: "rock", label: "Rock & Metal", match: /rock|metal|punk|grunge/ },
  { id: "latin", label: "Latin", match: /latin|reggaeton|urbano/ },
];

export const TIMES = [
  { id: "0", label: "Mornings", hint: "5–11 am" },
  { id: "1", label: "Daytime", hint: "11 am–5 pm" },
  { id: "2", label: "Evenings", hint: "5–11 pm" },
  { id: "3", label: "At night", hint: "11 pm–5 am" },
];

export const DECADES = [
  { id: "2020", label: "From the 2020s" },
  { id: "2010", label: "From the 2010s" },
  { id: "2000", label: "From the 2000s" },
  { id: "1990", label: "From the '90s" },
  { id: "1980", label: "From the '80s" },
  { id: "older", label: "Older" },
];

let request: Promise<ExploreData> | null = null;

export function loadExplore(): Promise<ExploreData> {
  request ??= apiFetch("/api/stats/explore")
    .then((r) => {
      if (!r.ok) throw new Error(`explore ${r.status}`);
      return r.json();
    })
    .catch((err) => {
      request = null;
      throw err;
    });
  return request;
}

const image = (data: ExploreData, short: string): string | null =>
  short ? (short.startsWith("http") ? short : data.imagePrefix + short) : null;

/** Genres for the select field, most played first. */
export function topGenres(data: ExploreData, limit = 40): string[] {
  const streams = new Array<number>(data.genres.length).fill(0);
  const { a, c } = data.plays;
  for (let i = 0; i < a.length; i++) {
    for (const g of data.artists[a[i]][2]) streams[g] += c[i];
  }
  return data.genres
    .map((name, i) => ({ name, streams: streams[i] }))
    .sort((x, y) => y.streams - x.streams)
    .slice(0, limit)
    .map((g) => g.name);
}

export function yearsIn(data: ExploreData): number[] {
  return Array.from(new Set(data.plays.y)).sort((x, y) => y - x);
}

/** Readable name of a genre filter, e.g. for headings. */
export function genreLabel(genre: string): string {
  if (!genre.startsWith("family:")) return genre;
  return FAMILIES.find((f) => `family:${f.id}` === genre)?.label ?? genre;
}

export interface ArtistRow {
  name: string;
  image: string | null;
  plays: number;
  minutes: number;
  tracks: number;
}
export interface TrackRow {
  id: string;
  name: string;
  artist: string;
  image: string | null;
  plays: number;
  minutes: number;
}
export interface AlbumRow {
  id: string;
  name: string;
  artist: string;
  image: string | null;
  plays: number;
  minutes: number;
  tracks: number;
}

export interface Ranking {
  artists: ArtistRow[];
  tracks: TrackRow[];
  albums: AlbumRow[];
  totalPlays: number;
  totalMinutes: number;
}

interface Tally {
  plays: number;
  seconds: number;
  tracks: number;
}

/** Counts all streams that match the filters and sorts by streams. */
export function rank(data: ExploreData, filters: Filters): Ranking {
  const { t, a, y, w, d, c, s } = data.plays;

  // Check the genre filter once per artist, the decade once per track
  let artistOk: Uint8Array | null = null;
  if (filters.genre) {
    const family = FAMILIES.find((f) => `family:${f.id}` === filters.genre);
    const wanted = new Set<number>();
    data.genres.forEach((name, i) => {
      if (family ? family.match.test(name) : name === filters.genre) wanted.add(i);
    });
    artistOk = new Uint8Array(data.artists.length);
    data.artists.forEach((artist, i) => {
      if (artist[2].some((g) => wanted.has(g))) artistOk![i] = 1;
    });
  }

  let trackOk: Uint8Array | null = null;
  if (filters.decade) {
    trackOk = new Uint8Array(data.tracks.length);
    data.tracks.forEach((track, i) => {
      const released = track[4];
      if (!released) return;
      const ok =
        filters.decade === "older"
          ? released < 1980
          : released >= Number(filters.decade) && released < Number(filters.decade) + 10;
      if (ok) trackOk![i] = 1;
    });
  }

  const year = filters.year ? Number(filters.year) : 0;
  const time = filters.time === "" ? -1 : Number(filters.time);

  const byArtist = new Map<number, Tally>();
  const byTrack = new Map<number, Tally>();
  const byAlbum = new Map<number, Tally>();
  const counted = new Set<number>();
  const trackCount = data.tracks.length;
  let totalPlays = 0;
  let totalSeconds = 0;

  const add = (map: Map<number, Tally>, key: number, i: number, newTrack: boolean) => {
    let tally = map.get(key);
    if (!tally) map.set(key, (tally = { plays: 0, seconds: 0, tracks: 0 }));
    tally.plays += c[i];
    tally.seconds += s[i];
    if (newTrack) tally.tracks += 1;
  };

  for (let i = 0; i < t.length; i++) {
    if (year && y[i] !== year) continue;
    if (time >= 0 && d[i] !== time) continue;
    if (filters.days === "week" && w[i] > 5) continue;
    if (filters.days === "weekend" && w[i] < 6) continue;
    if (artistOk && !artistOk[a[i]]) continue;
    if (trackOk && !trackOk[t[i]]) continue;

    totalPlays += c[i];
    totalSeconds += s[i];

    // Count each distinct track only once per artist or album
    const artistKey = a[i] * trackCount + t[i];
    const firstForArtist = !counted.has(artistKey);
    if (firstForArtist) counted.add(artistKey);
    add(byArtist, a[i], i, firstForArtist);

    const firstForTrack = !byTrack.has(t[i]);
    add(byTrack, t[i], i, firstForTrack);

    const album = data.tracks[t[i]][3];
    if (album >= 0) add(byAlbum, album, i, firstForTrack);
  }

  const sorted = (map: Map<number, Tally>) =>
    Array.from(map.entries()).sort(
      (x, z) => z[1].plays - x[1].plays || z[1].seconds - x[1].seconds || x[0] - z[0],
    );

  return {
    totalPlays,
    totalMinutes: totalSeconds / 60,
    artists: sorted(byArtist).map(([i, tally]) => ({
      name: data.artists[i][0],
      image: image(data, data.artists[i][1]),
      plays: tally.plays,
      minutes: tally.seconds / 60,
      tracks: tally.tracks,
    })),
    tracks: sorted(byTrack).map(([i, tally]) => {
      const [id, name, artist, album] = data.tracks[i];
      return {
        id,
        name,
        artist: artist >= 0 ? data.artists[artist][0] : "",
        image: album >= 0 ? image(data, data.albums[album][3]) : null,
        plays: tally.plays,
        minutes: tally.seconds / 60,
      };
    }),
    albums: sorted(byAlbum).map(([i, tally]) => ({
      id: data.albums[i][0],
      name: data.albums[i][1],
      artist: data.albums[i][2],
      image: image(data, data.albums[i][3]),
      plays: tally.plays,
      minutes: tally.seconds / 60,
      tracks: tally.tracks,
    })),
  };
}
