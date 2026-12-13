/**
 * A static site: `next build` writes plain files to out/, which GitHub Pages
 * serves. PAGES_BASE_PATH is the repo path there (/real-wrapped), empty locally.
 */
const basePath = process.env.PAGES_BASE_PATH ?? "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  images: { unoptimized: true },
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: { position: "bottom-right" },
};

export default nextConfig;
