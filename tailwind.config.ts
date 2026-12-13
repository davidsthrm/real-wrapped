import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    /**
     * Festes Schriftraster. Es gibt nur diese Stufen, andere Größen (auch
     * text-[…px]) sind nicht vorgesehen. Sechs für Text:
     *   xs 11 · sm 13 · base 15 · lg 17 · xl 22 · 2xl 32
     * und vier Schaugrößen für große Zahlen und Seitentitel:
     *   3xl 48 · 4xl 64 · 5xl 96 · 6xl 160
     * Die Namen sind die von Tailwind, damit tailwind-merge sie als Größe erkennt.
     */
    fontSize: {
      xs: ["0.6875rem", { lineHeight: "1.3" }],
      sm: ["0.8125rem", { lineHeight: "1.4" }],
      base: ["0.9375rem", { lineHeight: "1.5" }],
      lg: ["1.0625rem", { lineHeight: "1.4" }],
      xl: ["1.375rem", { lineHeight: "1.25" }],
      "2xl": ["2rem", { lineHeight: "1.1" }],
      "3xl": ["3rem", { lineHeight: "1" }],
      "4xl": ["4rem", { lineHeight: "1" }],
      "5xl": ["6rem", { lineHeight: "1" }],
      "6xl": ["10rem", { lineHeight: "0.9" }],
    },
    /**
     * Feste Eckenradien: sm 4 (Diagramm-Zellen, Balken), md 10 (Bilder, Zeilen,
     * Menüpunkte), lg 16 (Kacheln in Karten), xl 28 (Karten, Sheets), full (Kapseln, Kreise).
     */
    borderRadius: {
      none: "0",
      DEFAULT: "4px",
      sm: "4px",
      md: "10px",
      lg: "16px",
      xl: "28px",
      full: "9999px",
    },
    extend: {
      colors: {
        accent: { DEFAULT: "#1DB954", bright: "#1ED760" },
        night: { black: "#101110", dark: "#050505", gray: "#535353", light: "#A7A7A7" },
      },
      fontFamily: {
        // System-Schrift: auf dem Mac San Francisco, wie in nativen Apps
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"SF Pro Text"',
          "Inter",
          "system-ui",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
