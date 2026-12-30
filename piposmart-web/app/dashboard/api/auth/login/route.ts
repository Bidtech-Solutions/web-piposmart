import { NextResponse, type NextRequest } from "next/server";

import { pipoApiBaseUrl, pipoApiFetch } from "@/lib/dashboard/api";
import { verifyDashboardOrigin } from "@/lib/dashboard/csrf";
import { setSessionCookieOnResponse } from "@/lib/dashboard/session";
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

  let upstream;
  try {
    upstream = await pipoApiFetch("/auth/login", {
      method: "POST",
      clientIP,
      userAgent: ua,
      body: JSON.stringify({
        email,
        password,
        platform: "web",
        device_name: describeDeviceFromUA(ua),
      }),
    });
  } catch (err) {
    console.error(`[dashboard-login] POST ${pipoApiBaseUrl()}/api/v1/auth/login gagal:`, err);
    return NextResponse.json(
      { status: false, message: "Tidak dapat terhubung ke server PipoSmart API. Coba beberapa saat lagi." },
      { status: 502 },
    );
  }

  if (!upstream.ok || !upstream.json?.data) {
    const msg = upstream.json?.message || upstream.json?.error || "Email atau kata sandi salah";
    return NextResponse.json({ status: false, message: msg }, { status: upstream.status || 401 });
  }

  const data = upstream.json.data as Record<string, unknown>;
  const accessToken = typeof data.access_token === "string" ? data.access_token : "";
  if (!accessToken) {
    return NextResponse.json({ status: false, message: "Server tidak mengembalikan token sesi" }, { status: 502 });
  }

  // Jangan pernah kembalikan access_token ke JavaScript browser.
  const safeData = { ...data };
  delete safeData.access_token;

  const res = NextResponse.json({
    status: true,
    message: upstream.json.message || "Login berhasil",
    data: safeData,
  });
  setSessionCookieOnResponse(res, accessToken);
  return res;
}
