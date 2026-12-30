import { NextResponse, type NextRequest } from "next/server";

import { pipoApiBaseUrl, pipoApiFetch, pipoDevApiBaseUrl } from "@/lib/dashboard/api";
import { verifyDashboardOrigin } from "@/lib/dashboard/csrf";
import { setSessionCookieOnResponse, type ApiEnv } from "@/lib/dashboard/session";
import { extractClientIP } from "@/lib/dashboard/signer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function describeDeviceFromUA(ua: string): string {
  const s = ua.toLowerCase();
  const browser = s.includes("edg/")
    ? "Edge"
    : s.includes("chrome/")
      ? "Chrome"
      : s.includes("firefox/")
        ? "Firefox"
        : s.includes("safari/")
          ? "Safari"
          : "Browser";
  const os = s.includes("windows")
    ? "Windows"
    : s.includes("mac os")
      ? "macOS"
      : s.includes("android")
        ? "Android"
        : s.includes("iphone") || s.includes("ipad")
          ? "iOS"
          : s.includes("linux")
            ? "Linux"
            : "Web";
  return `${browser} (${os})`;
}

export async function POST(req: NextRequest) {
  if (!verifyDashboardOrigin(req)) {
    return NextResponse.json({ status: false, message: "Origin permintaan tidak valid" }, { status: 403 });
  }

  let body: { email?: string; password?: string };
  try {
    body = (await req.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ status: false, message: "Format permintaan tidak valid" }, { status: 400 });
  }

  const email = (body.email ?? "").trim();
  const password = body.password ?? "";
  if (!email || !password) {
    return NextResponse.json({ status: false, message: "Email dan kata sandi wajib diisi" }, { status: 400 });
  }

  const ua = req.headers.get("user-agent") ?? "PiposmartWeb/1.0";
  const clientIP = extractClientIP((name) => req.headers.get(name));
  const payload = JSON.stringify({
    email,
    password,
    platform: "web",
    device_name: describeDeviceFromUA(ua),
  });

  async function tryLogin(apiEnv: ApiEnv) {
    try {
      const resp = await pipoApiFetch("/auth/login", {
        method: "POST",
        clientIP,
        userAgent: ua,
        body: payload,
        apiEnv,
      });
      return { resp, netErr: null as unknown };
    } catch (err) {
      console.error(`[dashboard-login] POST ${pipoApiBaseUrl(apiEnv)}/api/v1/auth/login gagal:`, err);
      return { resp: null, netErr: err };
    }
  }

  function extractToken(resp: Awaited<ReturnType<typeof pipoApiFetch>> | null) {
    if (!resp || !resp.ok || !resp.json?.data) return null;
    const data = resp.json.data as Record<string, unknown>;
    const token = typeof data.access_token === "string" ? data.access_token : "";
    if (!token) return null;
    return { data, token, message: resp.json.message || "Login berhasil" };
  }

  let resolvedEnv: ApiEnv = "prod";
  const primary = await tryLogin("prod");
  let success = extractToken(primary.resp);

  // Fallback otomatis ke api-dev.piposmart.com apabila login ke API utama gagal.
  let fallback: Awaited<ReturnType<typeof tryLogin>> | null = null;
  if (!success && pipoDevApiBaseUrl()) {
    fallback = await tryLogin("dev");
    const devSuccess = extractToken(fallback.resp);
    if (devSuccess) {
      resolvedEnv = "dev";
      success = devSuccess;
    }
  }

  if (!success) {
    if (primary.resp) {
      const msg = primary.resp.json?.message || primary.resp.json?.error || "Email atau kata sandi salah";
      return NextResponse.json({ status: false, message: msg }, { status: primary.resp.status || 401 });
    }
    if (fallback?.resp) {
      const msg = fallback.resp.json?.message || fallback.resp.json?.error || "Email atau kata sandi salah";
      return NextResponse.json({ status: false, message: msg }, { status: fallback.resp.status || 401 });
    }
    return NextResponse.json(
      { status: false, message: "Tidak dapat terhubung ke server PipoSmart API. Coba beberapa saat lagi." },
      { status: 502 },
    );
  }

  // Jangan pernah kembalikan access_token ke JavaScript browser.
  const safeData = { ...success.data };
  delete safeData.access_token;

  const res = NextResponse.json({
    status: true,
    message: success.message,
    api_env: resolvedEnv,
    data: safeData,
  });
  setSessionCookieOnResponse(res, success.token, resolvedEnv);
  return res;
}
