import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  hasPermission,
  type AdminPermissionKey,
  type AdminUser,
} from "@/lib/adminPermissions";

export * from "@/lib/adminPermissions";

export const ADMIN_COOKIE = "pipo_admin_session";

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
    if (
      user.role !== "master" &&
      user.role !== "admin" &&
      user.role !== "media" &&
      user.role !== "editor"
    ) {
      return null;
    }
    if (user.active === false) return null;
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

export async function requireAdminPermission(perm: AdminPermissionKey): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.user, perm)) redirect("/admin");
  return session;
}

export async function requireMasterSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.user.role !== "master") redirect("/admin");
  return session;
}
