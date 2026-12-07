import type { NextConfig } from "next";

// Where the Go API lives. In production Traefik routes web.piposmart.com/api/*
// straight to the backend, so this rewrite is only used in local dev.
const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "web.piposmart.com" },
      { protocol: "https", hostname: "piposmart.com" },
    ],
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiInternalUrl}/api/:path*` }];
  },
};

export default nextConfig;
