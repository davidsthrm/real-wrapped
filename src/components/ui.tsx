"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn, formatNumber, formatPercent } from "@/lib/utils";
import { CoverDrift, type DriftItem } from "./CoverDrift";

/** Section heading: text only, with an optional one-line explanation. */
export function SectionTitle({
  children,
  subtitle,
  right,
  className,
}: {
  children: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 flex-wrap mb-5", className)}>
      <div className="min-w-0">
        <h2 className="text-xl font-semibold tracking-tight leading-tight">{children}</h2>
        {subtitle && <p className="text-night-light text-sm mt-1">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

/** Counts up to the value when it appears. */
export function AnimatedNumber({
  value,
  format = formatNumber,
}: {
  value: number;
  format?: (n: number) => string;
}) {
  const [shown, setShown] = useState(value);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    const start = performance.now();
    const duration = 900;
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min((now - start) / duration, 1);
      setShown(value * (1 - Math.pow(1 - t, 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{format(Math.round(shown))}</>;
}

/** Stat tile. With `href` it becomes a link; `children` leaves room for a small chart of the number. */
export function StatTile({
  label,
  value,
  sublabel,
  href,
  index = 0,
  className,
  children,
}: {
  label: string;
  value: ReactNode;
  sublabel?: ReactNode;
  href?: string;
  index?: number;
  className?: string;
  children?: ReactNode;
}) {
  const body = (
    <>
      <div className="label">{label}</div>
      <div className="text-2xl font-bold tracking-tight leading-none mt-2">
        {value}
      </div>
      {sublabel && <div className="text-sm text-night-light mt-2 text-balance">{sublabel}</div>}
      {children}
    </>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.3) }}
      className={cn("h-full", className)}
    >
      {href ? (
        <Link href={href} className="glass-card card-hover flex flex-col h-full p-5">
          {body}
        </Link>
      ) : (
        <div className="glass-card flex flex-col h-full p-5">{body}</div>
      )}
    </motion.div>
  );
}

/** "#X of Y" with a percentile bar. */
export function RankCard({
  label,
  rank,
  total,
  unit,
  percentile,
  note,
}: {
  label: string;
  rank: number;
  total: number;
  unit: string;
  percentile?: number;
  note?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="glass-card p-6 h-full"
    >
      <div className="flex flex-col md:flex-row md:items-center gap-5">
        <div>
          <div className="label mb-1.5">{label}</div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-bold tracking-tight">
              <span className="text-accent">#</span>
              {formatNumber(rank)}
            </span>
            <span className="text-base text-night-light">
              of {formatNumber(total)} {unit}
            </span>
          </div>
        </div>
        {percentile !== undefined && (
          <div className="flex-1 md:ml-4 min-w-0">
            <div className="text-sm text-night-light mb-2 flex items-center justify-between gap-3">
              <span>
                Top {formatPercent(Math.max(100 - percentile, 0.1))} of your {unit}
              </span>
            </div>
            <div className="meter">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percentile}%` }}
                transition={{ duration: 1.1, delay: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
              />
            </div>
          </div>
        )}
      </div>
      {note && <div className="text-sm text-night-light mt-4 leading-relaxed">{note}</div>}
    </motion.div>
  );
}

/** Short status message. */
export function Toast({ children, local = false }: { children: ReactNode; local?: boolean }) {
  if (!children) return null;
  return (
    <div
      role="status"
      className={cn("toast z-50", local ? "absolute top-3 right-3" : "fixed top-20 right-6")}
    >
      {children}
    </div>
  );
}

/** Cover or artist image with an icon placeholder. */
export function Artwork({
  src,
  alt,
  icon: Icon,
  className,
}: {
  src?: string | null;
  alt: string;
  icon: LucideIcon;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "w-10 h-10 flex-shrink-0 overflow-hidden flex items-center justify-center bg-white/[0.06] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]",
        "rounded-md",
        className,
      )}
    >
      {src ? (
        <img src={src} alt={alt} loading="lazy" className="w-full h-full object-cover" />
      ) : (
        <Icon className="w-4 h-4 text-white/45" />
      )}
    </div>
  );
}

/** Notice for something you've never played. */
export function NotPlayedNotice({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5 flex items-center gap-4"
    >
      <span className="w-10 h-10 rounded-md bg-white/[0.07] flex items-center justify-center flex-shrink-0">
        <Sparkles className="w-5 h-5 text-accent" />
      </span>
      <div>
        <div className="font-semibold mb-0.5">Not discovered yet</div>
        <div className="text-base text-night-light">{children}</div>
      </div>
    </motion.div>
  );
}

/** Header of the detail pages: image, title and extra info, tinted by the image. */
export function DetailHero({
  image,
  icon: Icon,
  eyebrow,
  title,
  color,
  wall,
  children,
}: {
  image: string | null;
  /** Covers that scroll on the right of the header (e.g. an artist's albums) */
  wall?: { items: DriftItem[]; label: string };
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  /** "r,g,b" of the image's dominant color */
  color: string;
  children?: ReactNode;
}) {
  return (
    <div className="glass-card relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none transition-colors duration-700"
        style={{
          background: `linear-gradient(135deg, rgba(${color},0.26), rgba(${color},0.05) 45%, transparent 70%)`,
        }}
      />
      <div
        className="absolute -top-32 -left-24 w-[26rem] h-[26rem] rounded-full blur-[100px] opacity-60 pointer-events-none transition-colors duration-700"
        style={{ backgroundColor: `rgba(${color},0.4)` }}
      />
      {wall && wall.items.length >= 6 && (
        <CoverDrift
          items={wall.items}
          axis="y"
          lanes={2}
          pace={14}
          label={wall.label}
          className="absolute inset-y-0 right-6 w-[17rem] hidden lg:flex"
        />
      )}
      <div
        className={cn(
          "relative p-6 md:p-10 flex flex-col md:flex-row gap-6 md:gap-9 items-center md:items-end",
          wall && wall.items.length >= 6 && "lg:pr-[20rem]",
        )}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
          className={cn(
            "w-44 h-44 md:w-56 md:h-56 flex-shrink-0 overflow-hidden bg-white/[0.06] flex items-center justify-center shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9),inset_0_0_0_1px_rgba(255,255,255,0.08)]",
            "rounded-xl",
          )}
        >
          {image ? (
            <img src={image} alt="" className="w-full h-full object-cover" />
          ) : (
            <Icon className="w-16 h-16 text-white/45" />
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.2, 0.8, 0.2, 1] }}
          className="flex-1 min-w-0 text-center md:text-left"
        >
          <div className="label mb-2">{eyebrow}</div>
          <h1 className="text-2xl md:text-4xl font-bold tracking-[-0.035em] leading-[1.02] break-words">
            {title}
          </h1>
          {children}
        </motion.div>
      </div>
    </div>
  );
}

/** Labeled value in a fact grid. */
export function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="label mb-1.5">{label}</div>
      <div className="text-lg font-medium tracking-tight">{children}</div>
    </div>
  );
}
