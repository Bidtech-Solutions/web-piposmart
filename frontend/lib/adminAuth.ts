import "server-only";

import { cookies } from "next/headers";

export const ADMIN_COOKIE = "pipo_admin_session";

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: "admin" | "editor";
};

export type AdminSession = {
  token: string;
  user: AdminUser;
};

export function apiInternalUrl() {
  return process.env.API_INTERNAL_URL ?? "http://localhost:8080";
}

export function adminCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge,
  };
}

/** Verifikasi same-origin (proteksi CSRF) pada setiap mutasi admin. */
export function verifySameOrigin(req: Request): boolean {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase();
  if (!host) return false;

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  return false;
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token) return null;

  try {
    const res = await fetch(`${apiInternalUrl()}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const user = (await res.json()) as AdminUser;
    if (user.role !== "admin" && user.role !== "editor") return null;
    return { token, user };
  } catch {
    return null;
  }
}

export async function adminBackendFetch<T>(path: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(`${apiInternalUrl()}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
