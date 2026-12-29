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
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // URL lama di WordPress (/kemitraan-2) diarahkan permanen ke /kemitraan.
      { source: "/kemitraan-2", destination: "/kemitraan", permanent: true },
      // Rute S&K & Kebijakan Privasi berada di /snk/terms dan /snk/privacy-policy.
      { source: "/snk", destination: "/snk/terms", permanent: true },
      { source: "/snk/privacy-police", destination: "/snk/privacy-policy", permanent: true },
      { source: "/privacy", destination: "/snk/privacy-policy", permanent: true },
      { source: "/syarat-ketentuan", destination: "/snk/terms", permanent: true },
      { source: "/kebijakan-privasi", destination: "/snk/privacy-policy", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${apiInternalUrl}/api/:path*` },
      // URL publik tetap /fitur-layanan dst. (sama dengan situs lama); route aslinya app/fitur/[slug].
      { source: "/fitur-:slug", destination: "/fitur/:slug" },
      // Sama untuk solusi: /laundry-satuan dst. -> app/solusi/[slug].
      { source: "/laundry-:slug", destination: "/solusi/:slug" },
    ];
  },
};

export default nextConfig;
