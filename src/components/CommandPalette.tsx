"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search, User, Music, Disc3, CornerDownLeft, LayoutGrid, Mic2, Music2,
  CalendarRange, Timer, SkipForward, Shuffle, SlidersHorizontal,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { loadExplore, type ExploreData } from "@/lib/explore";
import { filterQuery, replaceFilters } from "@/lib/filters";
import { formatNumber } from "@/lib/utils";
import { Artwork, Toast } from "./ui";

// ─── Öffnen/Schließen von überall ─────────────────────────────

let isOpen = false;
const listeners = new Set<() => void>();
function setOpen(next: boolean) {
  if (isOpen === next) return;
  isOpen = next;
  listeners.forEach((l) => l());
}
export const openPalette = () => setOpen(true);

function useOpen() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => isOpen,
    () => false,
  );
}

// ─── Einträge ─────────────────────────────────────────────────

interface Item {
  key: string;
  title: string;
  subtitle?: string;
  meta?: string;
  href: string;
  image?: string | null;
  icon: LucideIcon;
  /** Vor dem Navigieren ausführen (z. B. Filter setzen) */
  before?: () => void;
  /** Track-URI, wenn der Eintrag abspielbar ist */
}

interface Section {
  title: string;
  items: Item[];
}

const PAGES: Item[] = [
  { key: "p-home", title: "Übersicht", href: "/", icon: LayoutGrid },
  { key: "p-artists", title: "Artists", href: "/stats/artists", icon: Mic2 },
  { key: "p-tracks", title: "Songs", href: "/stats/tracks", icon: Music2 },
  { key: "p-albums", title: "Alben", href: "/stats/albums", icon: Disc3 },
  { key: "p-timeline", title: "Timeline", href: "/stats/timeline", icon: CalendarRange },
  { key: "p-hours", title: "Hörzeit", href: "/stats/hours", icon: Timer },
  { key: "p-skips", title: "Skips", href: "/stats/skips", icon: SkipForward },
  { key: "p-shuffle", title: "Shuffle", href: "/stats/shuffle", icon: Shuffle },
];

const SHORTCUTS: Item[] = [
  { label: "Was nachts läuft", filters: { time: "3" } },
].map((s, i) => ({
  key: `s-${i}`,
  title: s.label,
  subtitle: "Top-Songs",
  href: `/stats/tracks${filterQuery(s.filters)}`,
  icon: SlidersHorizontal,
  before: () => replaceFilters(s.filters),
}));

/** Kleinschreibung ohne Akzente, damit "moe" auch "moé" findet. */
const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

interface Library {
  data: ExploreData;
  artistText: string[];
  trackText: string[];
  albumText: string[];
  artistPlays: number[];
  trackPlays: number[];
  albumPlays: number[];
}

function buildLibrary(data: ExploreData): Library {
  const artistPlays = new Array<number>(data.artists.length).fill(0);
  const trackPlays = new Array<number>(data.tracks.length).fill(0);
  const albumPlays = new Array<number>(data.albums.length).fill(0);
  const { t, a, c } = data.plays;
  for (let i = 0; i < t.length; i++) {
    artistPlays[a[i]] += c[i];
    trackPlays[t[i]] += c[i];
    const album = data.tracks[t[i]][3];
    if (album >= 0) albumPlays[album] += c[i];
  }
  return {
    data,
    artistPlays,
    trackPlays,
    albumPlays,
    artistText: data.artists.map((x) => fold(x[0])),
    trackText: data.tracks.map((x) => fold(`${x[1]} ${x[2] >= 0 ? data.artists[x[2]][0] : ""}`)),
    albumText: data.albums.map((x) => fold(`${x[1]} ${x[2]}`)),
  };
}

/** Indizes der besten Treffer: Namensanfang zuerst, sonst nach Beliebtheit (= Reihenfolge). */
function match(texts: string[], tokens: string[], limit: number): number[] {
  const starts: number[] = [];
  const rest: number[] = [];
  for (let i = 0; i < texts.length && starts.length < limit; i++) {
    const text = texts[i];
    if (!tokens.every((tok) => text.includes(tok))) continue;
    if (text.startsWith(tokens[0])) starts.push(i);
    else if (rest.length < limit) rest.push(i);
  }
  return [...starts, ...rest].slice(0, limit);
}

function searchLibrary(lib: Library, query: string): Section[] {
  const tokens = fold(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const { data } = lib;
  const img = (short: string) =>
    short ? (short.startsWith("http") ? short : data.imagePrefix + short) : null;

  const artists = match(lib.artistText, tokens, 4).map<Item>((i) => ({
    key: `a-${i}`,
    title: data.artists[i][0],
    subtitle: "Artist",
    meta: `${formatNumber(lib.artistPlays[i])} Streams`,
    href: `/artist?name=${encodeURIComponent(data.artists[i][0])}`,
    image: img(data.artists[i][1]),
    icon: User,
  }));
  const tracks = match(lib.trackText, tokens, 5).map<Item>((i) => {
    const [id, name, artist, album] = data.tracks[i];
    return {
      key: `t-${i}`,
      title: name,
      subtitle: artist >= 0 ? data.artists[artist][0] : "Song",
      meta: `${formatNumber(lib.trackPlays[i])} Streams`,
      href: `/track?id=${encodeURIComponent(id)}`,
      image: album >= 0 ? img(data.albums[album][3]) : null,
      icon: Music,
    };
  });
  const albums = match(lib.albumText, tokens, 4).map<Item>((i) => ({
    key: `al-${i}`,
    title: data.albums[i][1],
    subtitle: data.albums[i][2] || "Album",
    meta: `${formatNumber(lib.albumPlays[i])} Streams`,
    href: `/album?id=${encodeURIComponent(data.albums[i][0])}`,
    image: img(data.albums[i][3]),
    icon: Disc3,
  }));

  return [
    { title: "Artists", items: artists },
    { title: "Songs", items: tracks },
    { title: "Alben", items: albums },
  ].filter((s) => s.items.length > 0);
}

// ─── Komponente ───────────────────────────────────────────────

/** Spotlight-artige Suche: deine Bibliothek, Seiten, fertige Filter — per ⌘K. */
export function CommandPalette() {
  const open = useOpen();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [library, setLibrary] = useState<Library | null>(null);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  // Tastatur: ⌘K / Strg+K schaltet um, "/" öffnet, Esc schließt
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? "");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!isOpen);
      } else if (e.key === "/" && !typing && !isOpen) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "Escape" && isOpen) {
        e.stopPropagation();
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  // Beim Öffnen: Bibliothek laden, Eingabe zurücksetzen, Seite dahinter festhalten
  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    if (!library) {
      loadExplore()
        .then((d) => setLibrary(buildLibrary(d)))
        .catch(() => {});
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open, library]);

  // Spotify-Katalog nur dazuholen, wenn eingeloggt (sonst still weglassen)
  const sections = useMemo<Section[]>(() => {
    const q = query.trim();
    if (!q) {
      return [
        { title: "Gehe zu", items: PAGES },
        { title: "Ausprobieren", items: SHORTCUTS },
      ];
    }
    const folded = fold(q);
    const pages = PAGES.filter((p) => fold(p.title).includes(folded));
    const found = library ? searchLibrary(library, q) : [];
    return [
      ...found,
      ...(pages.length > 0 ? [{ title: "Gehe zu", items: pages }] : []),
    ];
  }, [query, library]);

  const flat = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  // Aktiven Eintrag beim Navigieren mit den Pfeiltasten im Blick halten
  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return <Toast>{status}</Toast>;

  function go(item: Item) {
    item.before?.();
    setOpen(false);
    router.push(item.href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && flat[active]) {
      e.preventDefault();
      const item = flat[active];
      go(item);
    }
  }

  let index = -1;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center px-3 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Suche"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15 }}
        className="absolute inset-0 bg-black/55 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
        className="glass-sheet glass-bar relative w-full max-w-[640px] !rounded-lg overflow-hidden flex flex-col max-h-[70vh]"
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 px-5 h-14 border-b border-white/[0.07] flex-shrink-0">
          <Search className="w-[18px] h-[18px] text-white/55 flex-shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Artist, Song, Album oder Seite…"
            className="flex-1 bg-transparent outline-none focus-visible:outline-none text-lg placeholder:text-white/45"
            aria-label="Suchbegriff"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="text-xs text-white/55 px-1.5 py-0.5 rounded-sm bg-white/[0.07]">esc</kbd>
        </div>

        <div ref={list} className="overflow-y-auto p-2 flex-1">
          {flat.length === 0 ? (
            <div className="py-10 text-center text-base text-night-light">
              {query.trim() && !library ? "Lädt deine Bibliothek…" : `Nichts gefunden für „${query.trim()}“`}
            </div>
          ) : (
            sections.map((section) => (
              <div key={section.title} className="mb-1.5 last:mb-0">
                <div className="px-3 pt-2 pb-1 text-sm text-white/55">{section.title}</div>
                {section.items.map((item) => {
                  index += 1;
                  const i = index;
                  const isActive = i === active;
                  return (
                    <div
                      key={item.key}
                      data-active={isActive}
                      onMouseMove={() => setActive(i)}
                      onClick={() => go(item)}
                      className={`flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer ${
                        isActive ? "bg-white/[0.09]" : ""
                      }`}
                    >
                      {item.image !== undefined ? (
                        <Artwork src={item.image} alt="" icon={item.icon} className="!w-9 !h-9" />
                      ) : (
                        <span className="w-9 h-9 rounded-md bg-white/[0.06] flex items-center justify-center flex-shrink-0">
                          <item.icon className="w-4 h-4 text-white/60" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-base font-medium truncate">{item.title}</div>
                        {item.subtitle && (
                          <div className="text-sm text-night-light truncate">{item.subtitle}</div>
                        )}
                      </div>
                      {item.meta && (
                        <span className="text-sm text-white/55 tabular-nums flex-shrink-0">{item.meta}</span>
                      )}
                      {isActive && <CornerDownLeft className="w-3.5 h-3.5 text-white/45 flex-shrink-0" />}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
