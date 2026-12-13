"use client";

import { apiFetch } from "@/lib/local-api";
/**
 * Filtern und Ranglisten im Browser. Der Datensatz kommt einmal von
 * /api/stats/explore; alles Weitere (Jahr, Genre, Jahrzehnt, Tageszeit,
 * Wochentage) wird hier gezählt — so funktioniert jede Kombination auch auf
 * der Live-Seite, die nur statische Dateien hat.
 */

export interface Filters {
  /** Jahr, in dem gehört wurde, z. B. "2024" */
  year: string;
  /** Genre-Name oder eine Richtung wie "family:deutsch" */
  genre: string;
  /** Erscheinungsjahrzehnt des Songs: "2010", "1990", … oder "older" */
  decade: string;
  /** Tageszeit: "0" morgens … "3" nachts */
  time: string;
  /** "week" = Mo–Fr, "weekend" = Sa/So */
  days: string;
}

export const NO_FILTERS: Filters = { year: "", genre: "", decade: "", time: "", days: "" };

/** [name, bild, genre-indizes] */
type ArtistTuple = [string, string, number[]];
/** [album_id, name, artist, bild] */
type AlbumTuple = [string, string, string, string];
/** [track_id, name, artist-index, album-index, erscheinungsjahr (0 = unbekannt)] */
type TrackTuple = [string, string, number, number, number];

export interface ExploreData {
  imagePrefix: string;
  artists: ArtistTuple[];
  albums: AlbumTuple[];
  tracks: TrackTuple[];
  genres: string[];
  /** Spalten gleicher Länge: Track, Artist, Jahr, Wochentag (1 = Mo), Tageszeit, Streams, Sekunden */
  plays: { t: number[]; a: number[]; y: number[]; w: number[]; d: number[]; c: number[]; s: number[] };
}

/** Richtungen fassen verwandte Spotify-Genres zusammen ("german indie", "german pop" … → Deutsch). */
export const FAMILIES: Array<{ id: string; label: string; match: RegExp }> = [
  { id: "deutsch", label: "Deutsch", match: /german|deutsch|schlager/ },
  { id: "hiphop", label: "Hip-Hop & Rap", match: /hip hop|rap\b|drill|trap|grime|g-funk/ },
  { id: "elektro", label: "Elektronisch", match: /house|edm|techno|tekno|dance|trance|electro|hardstyle|big room|dubstep|drum and bass/ },
  { id: "indie", label: "Indie", match: /indie|alternative/ },
  { id: "pop", label: "Pop", match: /\bpop\b/ },
  { id: "rock", label: "Rock & Metal", match: /rock|metal|punk|grunge/ },
  { id: "latin", label: "Latin", match: /latin|reggaeton|urbano/ },
];

export const TIMES = [
  { id: "0", label: "Morgens", hint: "5–11 Uhr" },
  { id: "1", label: "Tagsüber", hint: "11–17 Uhr" },
  { id: "2", label: "Abends", hint: "17–23 Uhr" },
  { id: "3", label: "Nachts", hint: "23–5 Uhr" },
];

export const DECADES = [
  { id: "2020", label: "Aus den 2020ern" },
  { id: "2010", label: "Aus den 2010ern" },
  { id: "2000", label: "Aus den 2000ern" },
  { id: "1990", label: "Aus den 90ern" },
  { id: "1980", label: "Aus den 80ern" },
  { id: "older", label: "Älter" },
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

/** Genres für das Auswahlfeld: die meistgehörten zuerst. */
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

/** Lesbarer Name eines Genre-Filters, z. B. für Überschriften. */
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

/** Zählt alle Streams, die zu den Filtern passen, und sortiert nach Streams. */
export function rank(data: ExploreData, filters: Filters): Ranking {
  const { t, a, y, w, d, c, s } = data.plays;

  // Genre-Filter einmal pro Artist auswerten, Jahrzehnt einmal pro Track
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

    // "verschiedene Tracks" pro Artist bzw. Album nur einmal zählen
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
