import { Disc3, House, LineChart, MicVocal, Music2, type LucideIcon } from "lucide-react";

export type AreaKey = "review";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  area: AreaKey;
  match: (pathname: string) => boolean;
}

/**
 * Areas group the pages. This version has one, the review of what you
 * played, so the area switch at the top stays hidden. The pages of the
 * current area sit in the toolbar (at the bottom on phones): never more
 * than five.
 */
export const NAV: NavItem[] = [
  { href: "/", label: "Overview", icon: House, area: "review", match: (p) => p === "/" },
  {
    href: "/stats/artists",
    label: "Artists",
    icon: MicVocal,
    area: "review",
    match: (p) => p.startsWith("/stats/artists") || p.replace(/\/$/, "") === "/artist",
  },
  {
    href: "/stats/tracks",
    label: "Songs",
    icon: Music2,
    area: "review",
    match: (p) => p.startsWith("/stats/tracks") || p.replace(/\/$/, "") === "/track",
  },
  {
    href: "/stats/albums",
    label: "Albums",
    icon: Disc3,
    area: "review",
    match: (p) => p.startsWith("/stats/albums") || p.replace(/\/$/, "") === "/album",
  },
  {
    href: "/stats/timeline",
    label: "Timeline",
    icon: LineChart,
    area: "review",
    match: (p) => p.startsWith("/stats/timeline") || p.startsWith("/stats/streams"),
  },
];

export const AREAS: { key: AreaKey; label: string; href: string }[] = [
  { key: "review", label: "Review", href: "/" },
];

/** Which area a page belongs to; anything unknown counts as the review */
export function areaOf(pathname: string): AreaKey {
  return NAV.find((item) => item.match(pathname))?.area ?? "review";
}
