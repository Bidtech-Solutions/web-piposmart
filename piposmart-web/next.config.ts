import type { NextConfig } from "next";

// Internal URL of the CMS Go backend (in Docker: http://backend:8080, local dev: http://localhost:8080).
// Only public CMS paths are rewritten so legacy /api/v1/media/* URLs and public browser
// interactions (comments, inquiries, post views) stay same-origin without exposing /api/v1/admin/*.
const cmsInternalUrl = process.env.CMS_INTERNAL_URL ?? process.env.API_INTERNAL_URL ?? "http://localhost:8080";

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
      { protocol: "https", hostname: "cms.piposmart.com" },
    ],
  },
  async redirects() {
    return [
      // URL lama di WordPress diarahkan permanen ke rute baru.
      { source: "/kemitraan-2", destination: "/kemitraan", permanent: true },
      { source: "/artikel-page", destination: "/artikel", permanent: true },
      // Rute S&K & Kebijakan Privasi berada di /snk/terms dan /snk/privacy-policy.
      { source: "/snk", destination: "/snk/terms", permanent: true },
      { source: "/snk/privacy-police", destination: "/snk/privacy-policy", permanent: true },
      { source: "/privacy", destination: "/snk/privacy-policy", permanent: true },
      { source: "/syarat-ketentuan", destination: "/snk/terms", permanent: true },
      { source: "/kebijakan-privasi", destination: "/snk/privacy-policy", permanent: true },
      // Pintasan auth menuju dashboard.
      { source: "/login", destination: "/dashboard/login", permanent: false },
      { source: "/register", destination: "/dashboard/register", permanent: false },
    ];
  },
  async rewrites() {
    return [
      { source: "/api/v1/media/:path*", destination: `${cmsInternalUrl}/api/v1/media/:path*` },
      { source: "/api/v1/posts/:slug/view", destination: `${cmsInternalUrl}/api/v1/posts/:slug/view` },
      { source: "/api/v1/posts/:slug/comments", destination: `${cmsInternalUrl}/api/v1/posts/:slug/comments` },
      { source: "/api/v1/inquiries", destination: `${cmsInternalUrl}/api/v1/inquiries` },
      // URL publik tetap /fitur-layanan dst. (sama dengan situs lama); route aslinya app/fitur/[slug].
      { source: "/fitur-:slug", destination: "/fitur/:slug" },
      // Sama untuk solusi: /laundry-satuan dst. -> app/solusi/[slug].
      { source: "/laundry-:slug", destination: "/solusi/:slug" },
    ];
  },
};

export default nextConfig;
