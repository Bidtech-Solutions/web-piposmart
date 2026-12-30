import type { MetadataRoute } from "next";

import { postsApi, safe } from "@/lib/api";
import { site } from "@/lib/site";

const STATIC_ROUTES = [
  "",
  "/fitur",
  "/lihat-semua-fitur",
  "/solusi",
  "/solusi-bisnis",
  "/harga",
  "/kemitraan",
  "/bantuan",
  "/artikel",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = site.url.replace(/\/+$/, "");
  const now = new Date();

  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" || route === "/artikel" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.8,
  }));

  const res = await safe(postsApi.list(1, 100), null);
  for (const post of res?.data ?? []) {
    if (!post.slug) continue;
    entries.push({
      url: `${baseUrl}/artikel/${encodeURIComponent(post.slug)}`,
      lastModified: post.updated_at ? new Date(post.updated_at) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return entries;
}
