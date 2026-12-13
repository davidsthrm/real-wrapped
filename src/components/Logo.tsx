/**
 * The real wrapped mark: nine bars like a level meter. The same values are
 * used by src/app/icon.svg and src/app/apple-icon.tsx.
 */
export const LOGO_BARS = [34, 58, 82, 100, 64, 40, 76, 92, 52];

const BAR = 2;
const GAP = 1;
const HEIGHT = 20;
const max = Math.max(...LOGO_BARS);

/** Höhe eines Balkens relativ zur Gesamthöhe (0–1), mit sichtbarer Mindesthöhe */
export const barShare = (value: number) => Math.max(0.14, value / max);

/** floor: Mindesthöhe der Balken; im Schriftzug höher, damit sie als Striche lesbar bleiben */
export function LogoMark({ className, floor = 0.14, slim }: { className?: string; floor?: number; slim?: boolean }) {
  // Schmal: Im Schriftzug ist das Zeichen ein Buchstabe und darf nicht breiter wirken als ein „l“ mit Schwung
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
 * Der Schriftzug: Die neun Balken stehen für das „l“ in real. Unter 640 px
 * bleibt nur das Zeichen (compact), daneben ist dort kein Platz.
 */
export function Wordmark({ className, markClassName, compact }: { className?: string; markClassName?: string; compact?: boolean }) {
  const text = compact ? "hidden sm:inline" : undefined;
  return (
    <span className={`inline-flex items-baseline font-extrabold tracking-[-0.04em] leading-none whitespace-nowrap ${className ?? ""}`}>
      <span className="sr-only">Real Wrapped</span>
      <span aria-hidden className={text}>rea</span>
      <LogoMark slim floor={0.36} className={`h-[0.8em] w-auto shrink-0 mx-[0.06em] text-accent ${markClassName ?? ""}`} />
      <span aria-hidden className={`${text ?? ""} ml-[0.2em] text-white/55`}>wrapped</span>
    </span>
  );
}

export function Logo() {
  return <Wordmark compact className="text-lg" />;
}
