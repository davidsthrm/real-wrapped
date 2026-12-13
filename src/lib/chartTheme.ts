/**
 * Gemeinsames Aussehen für alle Recharts-Diagramme: eine Akzentfarbe,
 * dünne Marken, zurückhaltende Achsen und Hilfslinien.
 */

export const ACCENT = "#7B61FF";

export const axisProps = {
  stroke: "rgba(255,255,255,0.4)",
  tick: { fontSize: 11, fill: "rgba(255,255,255,0.5)" },
  tickLine: false,
  axisLine: false,
} as const;

export const gridProps = {
  stroke: "rgba(255,255,255,0.06)",
  vertical: false,
} as const;

export const barProps = {
  fill: ACCENT,
  radius: [4, 4, 0, 0] as [number, number, number, number],
  maxBarSize: 24,
} as const;

export const tooltipProps = {
  contentStyle: {
    background: "rgba(26,28,26,0.86)",
    backdropFilter: "blur(20px) saturate(180%)",
    WebkitBackdropFilter: "blur(20px) saturate(180%)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 14,
    boxShadow: "0 14px 34px -12px rgba(0,0,0,0.8)",
    padding: "8px 12px",
    fontSize: 13,
  },
  itemStyle: { color: "#fff", padding: 0 },
  labelStyle: { color: "rgba(255,255,255,0.6)", marginBottom: 2, fontSize: 12 },
  cursor: { fill: "rgba(255,255,255,0.05)" },
} as const;
