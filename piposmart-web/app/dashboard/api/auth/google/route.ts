import { NextResponse, type NextRequest } from "next/server";

import { pipoApiBaseUrl, pipoApiFetch, pipoDevApiBaseUrl } from "@/lib/dashboard/api";
import { verifyDashboardOrigin } from "@/lib/dashboard/csrf";
import { describeDeviceFromUA } from "@/lib/dashboard/device";
import { setSessionCookieOnResponse, type ApiEnv } from "@/lib/dashboard/session";
import { extractClientIP } from "@/lib/dashboard/signer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifyDashboardOrigin(req)) {
    return NextResponse.json({ status: false, message: "Origin permintaan tidak valid" }, { status: 403 });
  }

  let body: { idToken?: string };
  try {
    body = (await req.json()) as { idToken?: string };
  } catch {
    return NextResponse.json({ status: false, message: "Format permintaan tidak valid" }, { status: 400 });
  }

  const idToken = (body.idToken ?? "").trim();
  if (!idToken) {
    return NextResponse.json({ status: false, message: "ID Token Google diperlukan" }, { status: 400 });
  }

  const ua = req.headers.get("user-agent") ?? "PiposmartWeb/1.0";
  const clientIP = extractClientIP((name) => req.headers.get(name));

  const payload = JSON.stringify({
    idToken,
    platform: "web",
    device_name: describeDeviceFromUA(ua),
  });

  async function tryGoogle(apiEnv: ApiEnv) {
    try {
      return await pipoApiFetch("/auth/google", {
        method: "POST",
        clientIP,
        userAgent: ua,
        body: payload,
        apiEnv,
      });
    } catch (err) {
      console.error(`[dashboard-google] POST ${pipoApiBaseUrl(apiEnv)}/api/v1/auth/google gagal:`, err);
      return null;
    }
  }

  let resolvedEnv: ApiEnv = "prod";
  let upstream = await tryGoogle("prod");
  const prodData = (upstream?.ok && upstream.json?.data ? upstream.json.data : null) as Record<string, unknown> | null;
  const prodToken = typeof prodData?.access_token === "string" ? prodData.access_token : "";

  if (!prodToken && pipoDevApiBaseUrl()) {
    const devUpstream = await tryGoogle("dev");
    const devData = (devUpstream?.ok && devUpstream.json?.data ? devUpstream.json.data : null) as Record<string, unknown> | null;
    const devToken = typeof devData?.access_token === "string" ? devData.access_token : "";
    if (devToken || (!upstream && devUpstream)) {
      upstream = devUpstream;
      resolvedEnv = "dev";
    }
  }

  if (!upstream) {
    return NextResponse.json(
      { status: false, message: "Tidak dapat terhubung ke server PipoSmart API." },
      { status: 502 },
    );
  }

  if (!upstream.ok || !upstream.json?.data) {
    const msg = upstream.json?.message || upstream.json?.error || "Login Google gagal";
    return NextResponse.json({ status: false, message: msg }, { status: upstream.status || 401 });
  }

  const data = upstream.json.data as Record<string, unknown>;

  // User belum terdaftar → arahkan ke halaman registrasi membawa data Google terverifikasi.
  if (data.is_registered === false) {
    return NextResponse.json({
      status: true,
      message: upstream.json.message || "User belum terdaftar",
      data: {
        is_registered: false,
        email: data.email ?? "",
        name: data.name ?? "",
        google_id: data.google_id ?? "",
        email_verified: data.email_verified === true,
        registration_token: data.registration_token ?? "",
      },
    });
  }

  const accessToken = typeof data.access_token === "string" ? data.access_token : "";
  if (!accessToken) {
    return NextResponse.json({ status: false, message: "Server tidak mengembalikan token sesi" }, { status: 502 });
  }

  const safeData = { ...data };
  delete safeData.access_token;

  const res = NextResponse.json({
    status: true,
    message: upstream.json.message || "Google Login berhasil",
    api_env: resolvedEnv,
    data: safeData,
  });
  setSessionCookieOnResponse(res, accessToken, resolvedEnv);
  return res;
}
