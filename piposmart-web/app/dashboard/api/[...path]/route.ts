import { NextResponse, type NextRequest } from "next/server";

import { pipoApiBaseUrl, pipoApiFetch } from "@/lib/dashboard/api";
import { verifyDashboardOrigin } from "@/lib/dashboard/csrf";
import { handleDemoApiRequest, isDemoModeEnabled, isDemoToken } from "@/lib/dashboard/demo";
import {
  clearSessionCookieOnResponse,
  isSessionIdle,
  readStoredSession,
  setSessionCookieOnResponse,
  shouldRefreshSession,
  type ApiEnv,
} from "@/lib/dashboard/session";
import { extractClientIP } from "@/lib/dashboard/signer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PUBLIC_PREFIXES = [
  "auth/register/",
  "auth/forgot-password/",
  "location/",
];

const ALLOWED_AUTH_PREFIXES = [
  "auth/me",
  "auth/sessions",
  "outlet/",
  "dashboard/",
  "finance/",
  "report/",
  "report-customer/",
  "summary/",
  "status/",
  "transactions",
  "pelanggan",
  "expenses",
  "layanan",
  "items",
  "parfums",
  "discounts",
  "raks",
  "inventory",
  "payment-methods",
  "employees",
  "roles",
  "subscriptions",
];

function isPublicEndpoint(relPath: string): boolean {
  return PUBLIC_PREFIXES.some((prefix) => relPath.startsWith(prefix));
}

function isAllowedEndpoint(relPath: string): boolean {
  if (isPublicEndpoint(relPath)) return true;
  return ALLOWED_AUTH_PREFIXES.some(
    (prefix) => relPath === prefix || relPath.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`) || relPath === prefix.replace(/\/$/, ""),
  );
}

async function handleProxy(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  if (!verifyDashboardOrigin(req)) {
    return NextResponse.json({ status: false, message: "Origin permintaan tidak valid" }, { status: 403 });
  }

  const { path: segments } = await context.params;
  const relPath = (segments ?? []).join("/").replace(/^\/+/, "");
  if (!relPath || relPath.includes("..") || !isAllowedEndpoint(relPath)) {
    return NextResponse.json({ status: false, message: "Endpoint tidak diizinkan" }, { status: 404 });
  }

  // Dashboard web hanya membaca metode pembayaran dan role; mengubahnya tetap di app.
  if (/^(payment-methods|roles)(\/|$)/.test(relPath) && req.method !== "GET") {
    return NextResponse.json({ status: false, message: "Metode tidak diizinkan" }, { status: 405 });
  }

  const publicRoute = isPublicEndpoint(relPath);
  const clientIP = extractClientIP((name) => req.headers.get(name));
  const ua = req.headers.get("user-agent") ?? "PiposmartWeb/1.0";

  let activeToken: string | undefined;
  let activeApiEnv: ApiEnv = "prod";
  let refreshedToken: string | null = null;

  if (!publicRoute) {
    const session = await readStoredSession();
    if (!session) {
      const res = NextResponse.json({ status: false, message: "Sesi berakhir. Silakan login kembali." }, { status: 401 });
      clearSessionCookieOnResponse(res);
      return res;
    }
    // Cookie dibiarkan: /auth/idle-logout masih perlu token untuk mencabut sesi di API.
    if (await isSessionIdle()) {
      return NextResponse.json(
        { status: false, code: "SESSION_IDLE", message: "Sesi berakhir karena lama tidak aktif. Silakan login kembali." },
        { status: 401 },
      );
    }
    activeToken = session.token;
    activeApiEnv = session.apiEnv === "dev" ? "dev" : "prod";

    if (isDemoToken(activeToken)) {
      if (!isDemoModeEnabled()) {
        const res = NextResponse.json({ status: false, message: "Mode demo tidak aktif" }, { status: 401 });
        clearSessionCookieOnResponse(res);
        return res;
      }
      let demoBody: Record<string, unknown> | undefined;
      if (req.method !== "GET" && req.method !== "HEAD") {
        demoBody = (await req.json().catch(() => undefined)) as Record<string, unknown> | undefined;
      }
      const demoResp = handleDemoApiRequest({
        token: activeToken,
        method: req.method,
        relPath,
        searchParams: req.nextUrl.searchParams,
        body: demoBody,
      });
      return NextResponse.json(demoResp.body, { status: demoResp.status });
    }

    // Auto-refresh token bila masa berlaku tersisa < 24 jam (mempertahankan sid).
    if (shouldRefreshSession(session)) {
      const refRes = await pipoApiFetch("/auth/refresh-token", {
        method: "POST",
        token: session.token,
        clientIP,
        userAgent: ua,
        apiEnv: activeApiEnv,
      }).catch(() => null);
      const refData = (refRes?.json?.data ?? {}) as Record<string, unknown>;
      if (refRes?.ok && typeof refData.access_token === "string" && refData.access_token) {
        activeToken = refData.access_token;
        refreshedToken = refData.access_token;
      }
    }
  }

  const query = req.nextUrl.search || "";
  const bodyBuf =
    req.method === "GET" || req.method === "HEAD"
      ? Buffer.alloc(0)
      : Buffer.from(await req.arrayBuffer());

  let upstream;
  try {
    upstream = await pipoApiFetch(`/${relPath}${query}`, {
      method: req.method,
      body: bodyBuf,
      contentType: req.headers.get("content-type") ?? undefined,
      token: activeToken,
      clientIP,
      userAgent: ua,
      apiEnv: activeApiEnv,
    });
  } catch (err) {
    const target = `${pipoApiBaseUrl(activeApiEnv)}/api/v1/${relPath}`;
    console.error(`[dashboard-proxy] ${req.method} ${target} gagal:`, err);
    const detail =
      process.env.NODE_ENV !== "production"
        ? err instanceof Error
          ? `${err.message}${(err as { cause?: unknown }).cause ? ` (${String((err as { cause?: unknown }).cause)})` : ""} -> ${target}`
          : `${String(err)} -> ${target}`
        : undefined;
    return NextResponse.json(
      { status: false, message: "Gagal menghubungi server API PipoSmart", ...(detail ? { detail } : {}) },
      { status: 502 },
    );
  }

  const res = upstream.json
    ? NextResponse.json(upstream.json, { status: upstream.status })
    : new NextResponse(upstream.rawText, {
        status: upstream.status,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });

  if (upstream.status === 401 && !publicRoute) {
    clearSessionCookieOnResponse(res);
  } else if (refreshedToken) {
    setSessionCookieOnResponse(res, refreshedToken, activeApiEnv);
  }
  return res;
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
