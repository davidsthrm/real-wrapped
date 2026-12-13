"use client";

import type { History, HistoryColumns } from "./store";

/**
 * Reads Spotify's "Extended streaming history" export in the browser.
 *
 * Only these fields are kept: time, milliseconds played, track, artist, album,
 * track URI, shuffle, skipped. Everything else, including the IP address,
 * country, platform and offline/incognito flags, is dropped while reading.
 * Podcasts and audiobooks are left out.
 */

interface RawStream {
  ts?: string;
  ms_played?: number;
  master_metadata_track_name?: string | null;
  master_metadata_album_artist_name?: string | null;
  master_metadata_album_album_name?: string | null;
  spotify_track_uri?: string | null;
  episode_name?: string | null;
  audiobook_title?: string | null;
  shuffle?: boolean | null;
  skipped?: boolean | null;
}

export class ExportError extends Error {}

const AUDIO_FILE = /Streaming_History_Audio_[^/]*\.json$/i;
/** The faster "Account data" export: no track IDs, no albums, only one year */
const BASIC_FILE = /StreamingHistory(_music_)?\d*\.json$/i;

/** Accepts the zip as Spotify sends it, or the JSON files from inside it. */
export async function parseExport(files: File[], onProgress?: (msg: string) => void): Promise<History> {
  const texts: string[] = [];
  let sawBasic = false;

  for (const file of files) {
    if (/\.zip$/i.test(file.name)) {
      onProgress?.(`Unpacking ${file.name}`);
      const { unzip } = await import("fflate");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const entries = await new Promise<Record<string, Uint8Array>>((resolve, reject) =>
        unzip(
          bytes,
          {
            filter: (f) => {
              if (BASIC_FILE.test(f.name)) sawBasic = true;
              return AUDIO_FILE.test(f.name);
            },
          },
          (err, out) => (err ? reject(new ExportError("This zip could not be opened.")) : resolve(out)),
        ),
      );
      const decoder = new TextDecoder();
      for (const data of Object.values(entries)) texts.push(decoder.decode(data));
    } else if (AUDIO_FILE.test(file.name)) {
      texts.push(await file.text());
    } else if (BASIC_FILE.test(file.name)) {
      sawBasic = true;
    }
  }

  if (texts.length === 0) {
    throw new ExportError(
      sawBasic
        ? "This is the “Account data” export. real wrapped needs the “Extended streaming history”, which you can request on the same Spotify privacy page."
        : "No Streaming_History_Audio files found. Drop the zip from Spotify’s “Extended streaming history” export.",
    );
  }

  const cols: HistoryColumns = { ts: [], ms: [], track: [], artist: [], album: [], uri: [], shuffle: [], skipped: [] };
  const seen = new Set<string>();

  for (let i = 0; i < texts.length; i++) {
    onProgress?.(`Reading file ${i + 1} of ${texts.length}`);
    let rows: RawStream[];
    try {
      rows = JSON.parse(texts[i]);
    } catch {
      throw new ExportError("One of the files is not valid JSON.");
    }
    texts[i] = "";
    if (!Array.isArray(rows)) continue;

    for (const r of rows) {
      const uri = r.spotify_track_uri;
      const track = r.master_metadata_track_name;
      if (!r.ts || !uri || !track || r.episode_name || r.audiobook_title) continue;
      // The same stream can appear in two files when exports overlap
      const key = `${r.ts}|${uri}`;
      if (seen.has(key)) continue;
      seen.add(key);

      cols.ts.push(localTime(r.ts));
      cols.ms.push(r.ms_played ?? 0);
      cols.track.push(track);
      cols.artist.push(r.master_metadata_album_artist_name ?? "Unknown artist");
      cols.album.push(r.master_metadata_album_album_name ?? null);
      cols.uri.push(uri);
      cols.shuffle.push(r.shuffle ? 1 : 0);
      cols.skipped.push(r.skipped ? 1 : 0);
    }
  }

  if (cols.ts.length === 0) throw new ExportError("The export contains no music streams.");
  return { source: "upload", importedAt: new Date().toISOString(), columns: cols };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Spotify writes UTC; the app counts in the time zone of this browser. */
function localTime(utc: string): string {
  const d = new Date(utc);
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
}
