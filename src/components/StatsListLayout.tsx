"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";
import { CoverDrift, type DriftItem } from "./CoverDrift";

interface Props {
  title: string;
  subtitle?: string;
  /** The top of the list scrolls next to the title and follows the filters */
  covers?: { items: DriftItem[]; label: string };
  children: ReactNode;
}

/** Frame for the stats subpages: large title, content below. */
export function StatsListLayout({ title, subtitle, covers, children }: Props) {
  const items = covers?.items ?? [];
  // New filters, new top: the lane is rebuilt and fades in
  const signature = items.slice(0, 6).map((i) => i.key).join("|");
  // From 8 covers one strip scrolls, from 16 two lanes. Each lane is filled up
  // to 16 covers (16 × 76 px is wider than any strip)
  const hasCovers = !!covers && items.length >= 8;
  const lanes = items.length >= 16 ? 2 : 1;
  return (
    <main className="max-w-[96rem] mx-auto px-4 md:px-8 xl:px-12 pt-6 space-y-6">
      <motion.header
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
        className="pt-6 pb-1 px-1 md:flex md:items-center md:gap-10"
      >
        <div className={hasCovers ? "md:shrink-0 md:max-w-[50%]" : "min-w-0"}>
          <h1 className="text-2xl md:text-4xl font-bold tracking-[-0.035em] leading-[1.02]">{title}</h1>
          {subtitle && <p className="text-night-light mt-3 md:text-lg">{subtitle}</p>}
        </div>
        {hasCovers && covers && (
          <div key={signature} className="drift-in flex-1 min-w-0 -mx-4 mt-6 md:mx-0 md:mt-0">
            <CoverDrift
              items={items}
              axis="x"
              lanes={lanes}
              minPerLane={16}
              pace={5}
              label={covers.label}
              className="hidden md:flex"
              coverClassName="w-16"
            />
            <CoverDrift
              items={items}
              axis="x"
              lanes={1}
              minPerLane={12}
              label={covers.label}
              className="md:hidden"
              coverClassName="w-14"
            />
          </div>
        )}
      </motion.header>

      {children}
    </main>
  );
}
