"use client";

import Link from "next/link";
import { Music } from "lucide-react";
import type { ReactNode } from "react";
import { Artwork } from "./ui";

interface Props {
  rank: number;
  id: string;
  name: string;
  artist?: string;
  image?: string | null;
  href: string;
  /** Rechte Spalte, z. B. Plays */
  right?: ReactNode;
  onNavigate?: () => void;
  /** Breite der Rang-Spalte für lange Listen */
  wide?: boolean;
  /** 0–1: Balken im Hintergrund, z. B. Plays relativ zu Platz 1 */
  bar?: number;
}

/** One track row: rank, cover, title, a number on the right. */
export function TrackRow({
  rank, name, artist, image, href, right, onNavigate, wide, bar,
}: Props) {
  return (
    <Link
      prefetch
      href={href}
      onClick={onNavigate}
      className="row group relative overflow-hidden"
    >
      {bar !== undefined && (
        <div
          className="absolute inset-y-0 left-0 rounded-md bg-gradient-to-r from-accent/[0.03] to-accent/[0.13] transition-all duration-500"
          style={{ width: `${Math.min(bar, 1) * 100}%` }}
        />
      )}
      <div
        className={`${wide ? "w-9" : "w-7"} flex-shrink-0 flex items-center justify-center text-base tabular-nums text-white/55`}
      >
        {rank}
      </div>

      <Artwork src={image} alt="" icon={Music} className="relative" />

      <div className="relative min-w-0 flex-1">
        <div
          className="font-medium truncate transition-colors group-hover:text-white"
        >
          {name}
        </div>
        {artist && <div className="text-sm text-night-light truncate">{artist}</div>}
      </div>

      {right && <div className="relative text-right text-base flex-shrink-0">{right}</div>}
    </Link>
  );
}
