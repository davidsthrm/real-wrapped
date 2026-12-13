import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Makes the site installable: on the home screen or in the dock as its own window. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "real wrapped",
    short_name: "real wrapped",
    description: "what does your music actually sound like?",
    start_url: `${BASE}/`,
    display: "standalone",
    background_color: "#050505",
    theme_color: "#050505",
    lang: "en",
    icons: [
      { src: `${BASE}/icon.svg`, sizes: "any", type: "image/svg+xml" },
      { src: `${BASE}/apple-icon`, sizes: "180x180", type: "image/png" },
    ],
  };
}

export const dynamic = "force-static";
