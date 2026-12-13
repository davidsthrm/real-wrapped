/**
 * The real wrapped mark: nine bars like a level meter. The same values are
 * used by src/app/icon.svg and src/app/apple-icon.tsx.
 */
export const LOGO_BARS = [34, 58, 82, 100, 64, 40, 76, 92, 52];

const BAR = 2;
const GAP = 1;
const HEIGHT = 20;
const max = Math.max(...LOGO_BARS);

/** Bar height relative to the full height (0–1), with a visible minimum */
export const barShare = (value: number) => Math.max(0.14, value / max);

/** floor: minimum bar height; higher in the wordmark so the bars still read as strokes */
export function LogoMark({ className, floor = 0.14, slim }: { className?: string; floor?: number; slim?: boolean }) {
  // Slim: in the wordmark the mark is a letter and must not look wider than a flowing "l"
  const bar = slim ? 1.5 : BAR;
  const gap = slim ? 0.75 : GAP;
  const width = LOGO_BARS.length * bar + (LOGO_BARS.length - 1) * gap;
  return (
    <svg viewBox={`0 0 ${width} ${HEIGHT}`} className={className} fill="currentColor" aria-hidden>
      {LOGO_BARS.map((value, i) => {
        const h = Math.max(floor, value / max) * HEIGHT;
        return <rect key={i} x={i * (bar + gap)} y={HEIGHT - h} width={bar} height={h} rx={slim ? 0.7 : 0.9} />;
      })}
    </svg>
  );
}

/**
 * The wordmark: the nine bars stand for the "l" in real. Below 640 px only the
 * mark stays (compact), there is no room for the text.
 */
export function Wordmark({ className, markClassName, compact }: { className?: string; markClassName?: string; compact?: boolean }) {
  const text = compact ? "hidden sm:inline" : undefined;
  return (
    <span className={`inline-flex items-baseline font-extrabold tracking-[-0.04em] leading-none whitespace-nowrap ${className ?? ""}`}>
      <span className="sr-only">real wrapped</span>
      <span aria-hidden className={text}>rea</span>
      <LogoMark slim floor={0.36} className={`h-[0.8em] w-auto shrink-0 mx-[0.06em] text-accent ${markClassName ?? ""}`} />
      <span aria-hidden className={`${text ?? ""} ml-[0.2em] text-white/55`}>wrapped</span>
    </span>
  );
}

export function Logo() {
  return <Wordmark compact className="text-lg" />;
}
