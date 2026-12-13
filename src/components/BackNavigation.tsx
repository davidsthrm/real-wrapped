"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

interface Props {
  /** Wenn diese Detail-Page von einem Ranking aus erreicht wurde, ist das die Ranking-URL. */
  rankingHref: string;
  rankingLabel: string;
  /** Ziel steht fest (z. B. Track wurde von einer Artist-Seite aus geöffnet). */
  always?: boolean;
}

export function BackNavigation({ rankingHref, rankingLabel, always = false }: Props) {
  const [cameFromRanking, setCameFromRanking] = useState(false);

  useEffect(() => {
    setCameFromRanking(sessionStorage.getItem("lastRankingPath") === rankingHref);
  }, [rankingHref]);

  const showRanking = always || cameFromRanking;

  const href = showRanking ? rankingHref : "/";
  const label = showRanking ? rankingLabel : "Übersicht";

  return (
    <Link
      href={href}
      className="glass-pill inline-flex items-center gap-1 h-9 pl-2 pr-4 text-sm font-medium text-white/80 hover:text-white hover:bg-white/[0.14] transition-colors max-w-full"
    >
      <ChevronLeft className="w-4 h-4 flex-shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );
}
