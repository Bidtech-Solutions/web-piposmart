import "server-only";

import { headers } from "next/headers";

import { getDemoAuthContext, isDemoModeEnabled, isDemoToken } from "./demo";
import {
  normalizeOutlet,
  type AccountStatus,
  type DashboardUser,
  type OutletItem,
} from "./permissions";
import { decodeJwtClaims, readDashboardSession, type ApiEnv } from "./session";
import { extractClientIP, signApiRequest } from "./signer";

function normalizeApiUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function isLocalHostname(rawUrl: string): boolean {
  try {
    const host = new URL(normalizeApiUrl(rawUrl)).hostname.toLowerCase();
    return (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host === "host.docker.internal"
    );
  } catch {
    return false;
  }
}

/**
 * Menentukan apakah request keluar ke PipoSmart API perlu ditandatangani Ed25519 (JWKS).
 * - Production (`https://piposmart.com`): selalu bertanda tangan.
 * - Lokal (`localhost:3000`) -> Go API lokal (`localhost:8081`): tetap bertanda tangan.
 * - Lokal (`localhost:3000`) -> API remote (`api-dev.piposmart.com` / `api.piposmart.com`):
 *   lewati signature agar tidak ditolak 401 karena kunci lokal tidak ada di JWKS publik.
 */
function shouldSignRequest(targetBaseUrl: string): boolean {
  const override = process.env.PIPO_SIGN_REQUESTS?.trim().toLowerCase();
  if (override === "true" || override === "1") return true;
  if (override === "false" || override === "0") return false;

  const siteUrl = process.env.SITE_URL?.trim() || "http://localhost:3000";
  const isLocalApp = process.env.NODE_ENV !== "production" || isLocalHostname(siteUrl);
  if (isLocalApp && !isLocalHostname(targetBaseUrl)) {
    return false;
  }
  return true;
}

export function pipoDevApiBaseUrl(): string | null {
  const raw = process.env.DOMAIN_API_DEV?.trim();
  if (raw && /^(off|none|false|disabled)$/i.test(raw)) return null;
  const devUrl = normalizeApiUrl(raw || "api-dev.piposmart.com");
  const prodUrl = normalizeApiUrl(process.env.PIPO_API_URL?.trim() || "http://localhost:8081");
  if (!devUrl || devUrl.toLowerCase() === prodUrl.toLowerCase()) return null;
  return devUrl;
}

export function pipoApiBaseUrl(apiEnv: ApiEnv = "prod"): string {
  if (apiEnv === "dev") {
    const dev = pipoDevApiBaseUrl();
    if (dev) return dev;
  }
  const raw = process.env.PIPO_API_URL?.trim() || "http://localhost:8081";
  return normalizeApiUrl(raw);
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
    apiEnv?: ApiEnv;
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

  const targetBaseUrl = pipoApiBaseUrl(init?.apiEnv);
  const sigHeaders = shouldSignRequest(targetBaseUrl)
    ? signApiRequest({
        method,
        requestURI: fullPath,
        clientIP,
        body: bodyBuf,
      })
    : {};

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

  const res = await fetch(`${targetBaseUrl}${fullPath}`, {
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

// Sama seperti ApiClient.resolveUploadUrl di app mobile.
function resolveUploadUrl(value: unknown, apiEnv: ApiEnv): string | undefined {
  const path = typeof value === "string" ? value.trim() : "";
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  const base = pipoApiBaseUrl(apiEnv);
  if (path.startsWith("/")) return `${base}${path}`;
  return path.startsWith("uploads/") ? `${base}/${path}` : `${base}/uploads/${path}`;
}

export async function getDashboardAuthContext(): Promise<{
  user: DashboardUser;
  outlets: ReturnType<typeof normalizeOutlet>[];
  activeOutlet: ReturnType<typeof normalizeOutlet> | null;
  accountStatus: AccountStatus | null;
  token: string;
  apiEnv: ApiEnv;
} | null> {
  const session = await readDashboardSession();
  if (!session) return null;

  if (isDemoToken(session.token)) {
    if (!isDemoModeEnabled()) return null;
    const demoCtx = getDemoAuthContext(session.token);
    return demoCtx
      ? {
          ...demoCtx,
          accountStatus: {
            status: "ACTIVE",
            planCode: "PRO",
            planName: "PRO (Demo)",
            expiresAt: null,
            daysLeft: 30,
            hadMembership: true,
          },
          apiEnv: "prod",
        }
      : null;
  }

  const apiEnv: ApiEnv = session.apiEnv === "dev" ? "dev" : "prod";
  const claims = decodeJwtClaims(session.token);

  const [meRes, outletsRes] = await Promise.all([
    pipoApiFetch("/auth/me", { token: session.token, apiEnv }).catch(() => null),
    pipoApiFetch("/outlet/list", { token: session.token, apiEnv }).catch(() => null),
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
    photo: resolveUploadUrl(rawUser.usr_foto, apiEnv),
    roleName:
      (claims.actor_type ?? (rawUser.pg_id ? "pegawai" : "user")) === "user"
        ? "Owner"
        : String(rawRole?.rl_nama ?? rawRole?.nama ?? "Pegawai"),
    permissions: claims.permissions ?? {},
  };

  const rawOutlets = Array.isArray(outletsRes?.json?.data) ? (outletsRes.json.data as OutletItem[]) : [];
  const outlets = rawOutlets.map(normalizeOutlet).filter((o) => o.id !== "");
  const activeOutlet = outlets.find((o) => o.id === user.outletId) ?? outlets[0] ?? null;

  let accountStatus: AccountStatus | null = null;
  if (activeOutlet?.id) {
    const subRes = await pipoApiFetch(
      `/subscriptions/status?outlet_id=${encodeURIComponent(activeOutlet.id)}`,
      { token: session.token, apiEnv },
    ).catch(() => null);
    const subData = subRes?.ok ? (subRes.json?.data as Record<string, unknown> | undefined) : undefined;
    const access = (subData?.access ?? subData) as Record<string, unknown> | undefined;
    if (access && typeof access.status === "string" && access.status.trim() !== "") {
      accountStatus = {
        status: access.status.trim().toUpperCase(),
        planCode: String(access.plan_code ?? "").trim().toUpperCase(),
        planName: String(access.plan_nama ?? "").trim(),
        expiresAt: typeof access.expires_at === "string" ? access.expires_at : null,
        daysLeft: typeof access.days_left === "number" ? access.days_left : Number(access.days_left ?? 0) || 0,
        hadMembership: Boolean(access.had_membership),
      };
    }
  }

  return { user, outlets, activeOutlet, accountStatus, token: session.token, apiEnv };
}
