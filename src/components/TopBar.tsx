"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { AREAS, NAV, areaOf, type AreaKey } from "@/lib/nav";
import { DataMenu } from "./DataMenu";
import { openPalette } from "./CommandPalette";
import { Logo } from "./Logo";

/** Zuletzt besuchte Seite je Bereich: Zurück im Rückblick landest du, wo du warst */
const lastIn: Partial<Record<AreaKey, string>> = {};

/** Rückblick oder Labor. Steht auf jeder Breite oben, die Seiten darunter wechseln mit */
function AreaSwitch({ pathname }: { pathname: string }) {
  const current = areaOf(pathname);
  useEffect(() => {
    lastIn[current] = pathname;
  }, [current, pathname]);
  // One area until the lab is back: no switch needed
  if (AREAS.length < 2) return null;
  return (
    <div role="group" aria-label="Bereich" className="flex-shrink-0 h-9 p-0.5 rounded-full bg-white/[0.06] flex items-stretch">
      {AREAS.map((area) => {
        const on = area.key === current;
        return (
          <Link
            key={area.key}
            href={on ? area.href : lastIn[area.key] ?? area.href}
            aria-current={on ? "true" : undefined}
            className={`px-3 rounded-full text-sm font-medium flex items-center transition-colors ${
              on ? "bg-white text-black" : "text-white/60 hover:text-white"
            }`}
          >
            {area.label}
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Schwebende Glas-Toolbar, wie die Titelleiste einer Mac-App. Auf dem Handy
 * bleiben hier Logo, Bereich und Profil; die Seiten wandern in die Tab-Bar.
 */
export function TopBar() {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const area = areaOf(pathname);

  // Auf schmalen Bildschirmen scrollt die Navigation — den aktiven Eintrag sichtbar halten
  useEffect(() => {
    const active = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav.current && active) {
      nav.current.scrollTo({
        left: active.offsetLeft - (nav.current.clientWidth - active.offsetWidth) / 2,
        behavior: "smooth",
      });
    }
  }, [pathname]);

  return (
    <>
    <div aria-hidden className="top-scrim lg:hidden fixed inset-x-0 top-0 z-30 pointer-events-none" />
    <header
      className="sticky z-40 pointer-events-none mb-2"
      style={{ top: "max(0.75rem, env(safe-area-inset-top))" }}
    >
      <div className="max-w-[96rem] mx-auto px-4 md:px-8 xl:px-12">
      <div className="glass-pill glass-bar pointer-events-auto h-[52px] pl-2 pr-2 flex items-center gap-2">
        <Link
          href="/"
          className="flex items-center px-2 sm:pl-3 sm:pr-3.5 h-9 rounded-full hover:bg-white/[0.07] transition-colors flex-shrink-0"
          aria-label="Real Wrapped, zur Übersicht"
        >
          <Logo />
        </Link>

        <div className="flex-1 lg:flex-none flex justify-center">
          <AreaSwitch pathname={pathname} />
        </div>
        <nav
          ref={nav}
          className="hidden lg:block relative flex-1 min-w-0 overflow-x-auto no-scrollbar"
        >
          <ul className="flex items-center gap-0.5 w-max mx-auto">
            {NAV.filter((item) => item.area === area).map((item) => {
              const active = item.match(pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`block px-2.5 xl:px-3.5 h-9 leading-9 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? "bg-white/[0.14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                        : "text-white/60 hover:text-white hover:bg-white/[0.06]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <button
          type="button"
          onClick={openPalette}
          className="hidden lg:flex flex-shrink-0 h-9 rounded-full items-center gap-2 px-2.5 xl:pl-3 xl:pr-2 text-sm text-white/60 hover:text-white bg-white/[0.06] hover:bg-white/[0.1] transition-colors"
          aria-label="Suchen"
          title="Suchen (⌘K)"
        >
          <Search className="w-4 h-4" />
          <span className="hidden xl:inline">Suchen</span>
          <kbd className="hidden xl:inline text-xs text-white/55 px-1.5 py-0.5 rounded-sm bg-white/[0.08]">
            ⌘K
          </kbd>
        </button>

        <div className="flex-shrink-0">
          <DataMenu />
        </div>
      </div>
      </div>
    </header>
    </>
  );
}
