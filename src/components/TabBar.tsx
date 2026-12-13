"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { NAV, areaOf } from "@/lib/nav";
import { openPalette } from "./CommandPalette";

/**
 * Tab-Bar auf dem Handy, wie in iOS: schwebt knapp über dem Home-Balken,
 * daneben die Suche als eigener runder Knopf. Darunter läuft der Inhalt in
 * einen dunklen Boden aus, damit die Leiste nicht mitten im Inhalt hängt.
 * Sie zeigt die Seiten des Bereichs, der oben im Umschalter gewählt ist. Auch auf dem iPad im Hochformat; ab
 * 1024 px (iPad quer, Mac) übernimmt die Toolbar.
 */
export function TabBar() {
  const pathname = usePathname();
  const area = areaOf(pathname);

  return (
    <>
      <div aria-hidden className="tab-scrim lg:hidden fixed inset-x-0 bottom-0 z-30 pointer-events-none" />
      <nav
        aria-label="Bereiche"
        className="lg:hidden fixed inset-x-0 bottom-[var(--tab-bottom)] z-40 px-3 flex items-center justify-center gap-2 pointer-events-none"
      >
        <ul className="glass-pill glass-bar pointer-events-auto flex-1 md:flex-none md:w-[440px] h-[62px] p-1 flex items-stretch">
          {NAV.filter((item) => item.area === area).map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <li key={item.href} className="flex-1 min-w-0">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`h-full rounded-full flex flex-col items-center justify-center gap-[3px] transition-colors ${
                    active ? "bg-white/[0.11] text-accent" : "text-white/70 active:bg-white/[0.06]"
                  }`}
                >
                  <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.3 : 1.9} />
                  <span className="text-xs font-medium leading-none tracking-[-0.01em] whitespace-nowrap">
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={openPalette}
          className="glass-pill glass-bar pointer-events-auto w-[62px] h-[62px] flex-shrink-0 flex items-center justify-center text-white/80 active:bg-white/[0.12]"
          aria-label="Suchen"
        >
          <Search className="w-[22px] h-[22px]" strokeWidth={2} />
        </button>
      </nav>
    </>
  );
}
