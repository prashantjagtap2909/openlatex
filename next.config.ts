import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // OpenLaTeX is a fully static, frontend-only app: no API routes, no server data.
  output: "export",
  // Set NEXT_PUBLIC_BASE_PATH=/repo-name only for sub-path hosting
  // (e.g. a GitHub Pages project site). Empty/unset = serve from root.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  assetPrefix: process.env.NEXT_PUBLIC_BASE_PATH || "",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
