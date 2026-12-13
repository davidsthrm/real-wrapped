"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { FileArchive, Sparkles, Lock } from "lucide-react";
import { historyInfo, saveHistory } from "@/lib/data/store";
import { ExportError, parseExport } from "@/lib/data/parse";
import { Wordmark } from "./Logo";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Shows the pages once a history is stored in this browser; until then, the
 * welcome screen with the upload and the sample data.
 */
export function DataGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"checking" | "empty" | "ready">("checking");

  useEffect(() => {
    historyInfo()
      .then((info) => setState(info ? "ready" : "empty"))
      .catch(() => setState("empty"));
  }, []);

  if (state === "checking") return null;
  if (state === "empty") return <Welcome />;
  return <>{children}</>;
}

function Welcome() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function done() {
    // A fresh start: every page reads the new history from scratch
    window.location.assign(`${BASE}/`);
  }

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    setError(null);
    setBusy("Reading your export");
    try {
      const history = await parseExport(Array.from(list), setBusy);
      setBusy("Saving in this browser");
      await saveHistory(history);
      await done();
    } catch (err) {
      setBusy(null);
      setError(err instanceof ExportError ? err.message : "Something went wrong while reading the export.");
    }
  }

  async function useSample() {
    setError(null);
    setBusy("Making up a listening history");
    const { makeSampleHistory } = await import("@/lib/data/sample");
    await saveHistory(makeSampleHistory());
    await done();
  }

  return (
    <main className="max-w-2xl mx-auto px-5 pt-16 md:pt-24 pb-24">
      <Wordmark className="text-3xl md:text-4xl" />
      <h1 className="mt-10 text-2xl md:text-3xl font-semibold tracking-tight">
        what did you really listen to all year?
      </h1>
      <p className="mt-4 text-lg text-white/70 leading-relaxed">
        Drop your Spotify streaming history here and get a dashboard and a review of every calendar
        year since your account began, January to December.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`mt-10 glass-card p-8 flex flex-col items-center text-center transition-colors ${
          over ? "!bg-accent/15" : ""
        }`}
      >
        <FileArchive className="w-8 h-8 text-accent" />
        <div className="mt-4 text-lg font-medium">{busy ?? "Drop my_spotify_data.zip"}</div>
        <div className="mt-1 text-sm text-white/55">or the Streaming_History_Audio files inside it</div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" className="btn-primary" disabled={!!busy} onClick={() => input.current?.click()}>
            Choose file
          </button>
          <button
            type="button"
            disabled={!!busy}
            onClick={useSample}
            className="h-10 px-5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-base font-medium inline-flex items-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4" /> Try with sample data
          </button>
        </div>
        <input
          ref={input}
          type="file"
          accept=".zip,.json"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {error && <div className="mt-5 text-sm text-red-300 max-w-md">{error}</div>}
      </div>

      <div className="mt-8 space-y-4 text-base text-white/65 leading-relaxed">
        <p className="flex gap-3">
          <Lock className="w-4 h-4 mt-1 flex-shrink-0 text-white/45" />
          <span>
            Everything stays in this browser. The file is read here, IP addresses and other personal
            fields are dropped while reading, and nothing is uploaded.
          </span>
        </p>
        <p>
          No export yet? Ask for the <span className="text-white/85">Extended streaming history</span> on
          Spotify&apos;s privacy page. It can take Spotify a few weeks to send it. Until then, the sample data
          shows what you will get.
        </p>
        <p className="text-sm text-white/45">not affiliated with Spotify</p>
      </div>
    </main>
  );
}
