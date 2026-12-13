import { Disc3, House, LineChart, MicVocal, Music2, type LucideIcon } from "lucide-react";

export type AreaKey = "rueckblick" | "labor";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  area: AreaKey;
  match: (pathname: string) => boolean;
}

/**
 * Zwei Bereiche: Der Rückblick beschreibt, was du gehört hast. Das Labor
 * rechnet damit weiter (Karte, Empfehlungen, Playlists). Oben schaltet ein
 * Umschalter zwischen beiden, daneben (auf dem Handy unten) stehen die Seiten
 * des aktuellen Bereichs: nie mehr als fünf.
 */
export const NAV: NavItem[] = [
  { href: "/", label: "Übersicht", icon: House, area: "rueckblick", match: (p) => p === "/" },
  {
    href: "/stats/artists",
    label: "Artists",
    icon: MicVocal,
    area: "rueckblick",
    match: (p) => p.startsWith("/stats/artists") || p === "/artist",
  },
  {
    href: "/stats/tracks",
    label: "Songs",
    icon: Music2,
    area: "rueckblick",
    match: (p) => p.startsWith("/stats/tracks") || p === "/track",
  },
  {
    href: "/stats/albums",
    label: "Alben",
    icon: Disc3,
    area: "rueckblick",
    match: (p) => p.startsWith("/stats/albums") || p === "/album",
  },
  {
    href: "/stats/timeline",
    label: "Timeline",
    icon: LineChart,
    area: "rueckblick",
    match: (p) => p.startsWith("/stats/timeline") || p.startsWith("/stats/streams"),
  },
];

export const AREAS: { key: AreaKey; label: string; href: string }[] = [
  { key: "rueckblick", label: "Rückblick", href: "/" },
];

/** Zu welchem Bereich eine Seite gehört; alles Unbekannte zählt zum Rückblick */
export function areaOf(pathname: string): AreaKey {
  return NAV.find((item) => item.match(pathname))?.area ?? "rueckblick";
}
