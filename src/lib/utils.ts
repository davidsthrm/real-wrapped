import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** decodeURIComponent that doesn't throw on names with a literal "%". */
export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

/** 60.8 → "60.8%"; with `fixed` always the same number of decimals (for columns) */
export function formatPercent(n: number, digits = 1, fixed = false): string {
  const number = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: fixed ? digits : 0,
  }).format(n);
  return `${number}%`;
}

const ACRONYMS = new Set(["edm", "dj", "uk", "us", "nyc", "idm", "r&b", "rnb", "lo-fi"]);

/** "german indie pop" → "German Indie Pop", "edm" → "EDM" */
export function titleCase(text: string): string {
  if (ACRONYMS.has(text.toLowerCase())) return text.toUpperCase();
  return text.replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, letter: string) => sep + letter.toUpperCase());
}

export function formatHours(h: number): string {
  if (h >= 24) {
    const days = Math.floor(h / 24);
    const rest = Math.round(h % 24);
    return `${days}d ${rest}h`;
  }
  return `${Math.round(h)}h`;
}

/**
 * Formats the date of a timestamp string in US English.
 * Accepts: "2024-04-21", "2024-04-21T...", "2024-04-21 16:30:00".
 * Returns: "Apr 21, 2024".
 */
export function formatDate(input: string): string {
  // The first 10 characters are always YYYY-MM-DD
  const datePart = input.slice(0, 10);
  const [y, m, d] = datePart.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}


export function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return "0min";

  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);

  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

/**
 * Year from a query parameter. "all" or nothing → null (all years),
 * a four-digit number → that year, anything else → "invalid".
 */
export function yearParam(raw: string | null): number | null | "invalid" {
  if (!raw || raw === "all") return null;
  return /^\d{4}$/.test(raw) ? Number(raw) : "invalid";
}
