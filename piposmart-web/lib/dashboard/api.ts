import "server-only";

import { headers } from "next/headers";

import { getDemoAuthContext, isDemoModeEnabled, isDemoToken } from "./demo";
import {
  normalizeOutlet,
  type DashboardUser,
  type OutletItem,
} from "./permissions";
import { decodeJwtClaims, readDashboardSession } from "./session";
import { extractClientIP, signApiRequest } from "./signer";

export function pipoApiBaseUrl(): string {
  const raw = process.env.PIPO_API_URL?.trim() || "http://localhost:8081";
  return raw.replace(/\/+$/, "");
}

export type PipoApiEnvelope<T = unknown> = {
  status?: boolean;
  message?: string;
  data?: T;
  error?: string;
};

export async function pipoApiFetch(
  apiPath: string,
  init?: {
    method?: string;
    body?: string | Buffer;
    contentType?: string;
    token?: string;
    clientIP?: string;
    userAgent?: string;
  },
): Promise<{ ok: boolean; status: number; rawText: string; json: PipoApiEnvelope | null }> {
  const method = (init?.method ?? "GET").toUpperCase();
  const normalizedPath = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
  const fullPath = normalizedPath.startsWith("/api/v1") ? normalizedPath : `/api/v1${normalizedPath}`;
  const bodyBuf =
    init?.body === undefined
      ? Buffer.alloc(0)
      : typeof init.body === "string"
        ? Buffer.from(init.body, "utf8")
        : init.body;

  let clientIP = init?.clientIP;
  let userAgent = init?.userAgent;
  if (!clientIP || !userAgent) {
    try {
      const hdrs = await headers();
      if (!clientIP) clientIP = extractClientIP((name) => hdrs.get(name));
      if (!userAgent) userAgent = hdrs.get("user-agent") ?? "PiposmartWeb/1.0";
    } catch {
      clientIP = clientIP ?? "127.0.0.1";
      userAgent = userAgent ?? "PiposmartWeb/1.0";
    }
  }

  const sigHeaders = signApiRequest({
    method,
    requestURI: fullPath,
    clientIP,
    body: bodyBuf,
  });

  const reqHeaders: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": userAgent,
    ...sigHeaders,
  };
  if (init?.contentType) {
    reqHeaders["Content-Type"] = init.contentType;
  } else if (bodyBuf.length > 0) {
    reqHeaders["Content-Type"] = "application/json";
  }
  if (init?.token) {
    reqHeaders.Authorization = `Bearer ${init.token}`;
  }

  const res = await fetch(`${pipoApiBaseUrl()}${fullPath}`, {
    method,
    headers: reqHeaders,
    body: method === "GET" || method === "HEAD" ? undefined : new Uint8Array(bodyBuf),
    cache: "no-store",
  });

  const rawText = await res.text();
  let json: PipoApiEnvelope | null = null;
  try {
    json = rawText ? (JSON.parse(rawText) as PipoApiEnvelope) : null;
  } catch {
    json = null;
  }
  return { ok: res.ok, status: res.status, rawText, json };
}

export async function getDashboardAuthContext(): Promise<{
  user: DashboardUser;
  outlets: ReturnType<typeof normalizeOutlet>[];
  activeOutlet: ReturnType<typeof normalizeOutlet> | null;
  token: string;
} | null> {
  const session = await readDashboardSession();
  if (!session) return null;

  if (isDemoToken(session.token)) {
    if (!isDemoModeEnabled()) return null;
    return getDemoAuthContext(session.token);
  }

  const claims = decodeJwtClaims(session.token);

  const [meRes, outletsRes] = await Promise.all([
    pipoApiFetch("/auth/me", { token: session.token }).catch(() => null),
    pipoApiFetch("/outlet/list", { token: session.token }).catch(() => null),
  ]);

  if (!meRes || !meRes.ok || !meRes.json?.data) {
    return null;
  }

  const rawUser = meRes.json.data as Record<string, unknown>;
  const rawRole = (rawUser.role ?? rawUser.Role) as Record<string, unknown> | undefined;

  const user: DashboardUser = {
    actorId: claims.actor_id ?? String(rawUser.usr_id ?? rawUser.pg_id ?? rawUser.id ?? ""),
    actorType: claims.actor_type ?? (rawUser.pg_id ? "pegawai" : "user"),
    outletId: claims.outlet_id ?? String(rawUser.usr_last_outlet ?? rawUser.pg_outlet ?? ""),
    roleId: claims.role_id ?? String(rawUser.pg_role ?? ""),
    packageId: claims.package_id ?? 0,
    name: String(rawUser.usr_nama ?? rawUser.pg_nama ?? rawUser.nama ?? "Pengguna"),
    email: String(rawUser.usr_email ?? rawUser.pg_email ?? rawUser.email ?? ""),
    phone: String(rawUser.usr_nohp ?? rawUser.pg_nohp ?? rawUser.no_hp ?? ""),
    photo: typeof rawUser.usr_foto === "string" ? rawUser.usr_foto : undefined,
    roleName:
      (claims.actor_type ?? (rawUser.pg_id ? "pegawai" : "user")) === "user"
        ? "Owner"
        : String(rawRole?.rl_nama ?? rawRole?.nama ?? "Pegawai"),
    permissions: claims.permissions ?? {},
  };

  const rawOutlets = Array.isArray(outletsRes?.json?.data) ? (outletsRes.json.data as OutletItem[]) : [];
  const outlets = rawOutlets.map(normalizeOutlet).filter((o) => o.id !== "");
  const activeOutlet = outlets.find((o) => o.id === user.outletId) ?? outlets[0] ?? null;

  return { user, outlets, activeOutlet, token: session.token };
}
