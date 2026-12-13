"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { WrappedModal } from "./WrappedModal";

export function WrappedTrigger({ years }: { years: number[] }) {
  const [openYear, setOpenYear] = useState<number | null>(null);

  // Platz freihalten, bis die Jahre geladen sind
  if (years.length === 0) return <div className="h-[168px] glass-card animate-pulse" />;
  const [latest, ...older] = years;

  return (
    <>
      <div className="glass-card relative overflow-hidden">
        <div className="relative p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold tracking-tight">Dein Jahr in Musik</h2>
            <button type="button" onClick={() => setOpenYear(latest)} className="btn-primary mt-5">
              {latest} ansehen
              <ArrowUpRight className="w-4 h-4" strokeWidth={2.6} />
            </button>
          </div>

          {older.length > 0 && (
            <div className="flex flex-wrap gap-2 md:max-w-[22rem] md:justify-end">
              {older.map((y, i) => (
                <motion.button
                  key={y}
                  type="button"
                  onClick={() => setOpenYear(y)}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.03 }}
                  whileTap={{ scale: 0.96 }}
                  className="glass-pill px-4 h-9 text-base font-medium tabular-nums hover:bg-white/[0.14] transition-colors"
                >
                  {y}
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </div>

      {openYear !== null && (
        <WrappedModal
          year={openYear}
          previousYear={years.includes(openYear - 1) ? openYear - 1 : undefined}
          onClose={() => setOpenYear(null)}
        />
      )}
    </>
  );
}
