import "server-only";

import type { NextRequest } from "next/server";

import { site } from "@/lib/site";

function normalizeOrigin(raw: string): string {
  return raw.trim().replace(/\/+$/, "").toLowerCase();
}

/**
 * Verifies same-origin CSRF protection on state-changing requests to `/dashboard/api/*`.
 * In production, Origin must match `SITE_URL` (`https://${APP_DOMAIN}`).
 */
export function verifyDashboardOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const origin = req.headers.get("origin");
  if (!origin) return false;

  const allowed = new Set<string>();
  try {
    allowed.add(normalizeOrigin(new URL(site.url).origin));
  } catch {
    // ignore malformed SITE_URL
  }

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto =
    req.headers.get("x-forwarded-proto") ||
    (process.env.NODE_ENV === "production" ? "https" : "http");
  if (host) {
    allowed.add(normalizeOrigin(`${proto}://${host}`));
  }

  if (process.env.NODE_ENV !== "production") {
    allowed.add("http://localhost:3000");
    allowed.add("http://127.0.0.1:3000");
  }

  return allowed.has(normalizeOrigin(origin));
}
