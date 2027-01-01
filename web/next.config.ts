import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // `/api/*` and `/media/*` are proxied by Route Handlers
  // (src/app/api/[...path]/route.ts and src/app/media/[...path]/route.ts) so
  // Django's required trailing slashes are preserved. Disable Next's automatic
  // trailing-slash redirects so those URLs reach the Route Handlers unchanged.
  skipTrailingSlashRedirect: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
