import { NextResponse, type NextRequest } from "next/server";

import { pipoApiBaseUrl, pipoApiFetch } from "@/lib/dashboard/api";
import { verifyDashboardOrigin } from "@/lib/dashboard/csrf";
import { describeDeviceFromUA } from "@/lib/dashboard/device";
import { setSessionCookieOnResponse } from "@/lib/dashboard/session";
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

  let upstream;
  try {
    upstream = await pipoApiFetch("/auth/google", {
      method: "POST",
      clientIP,
      userAgent: ua,
      body: JSON.stringify({
        idToken,
        platform: "web",
        device_name: describeDeviceFromUA(ua),
      }),
    });
  } catch (err) {
    console.error(`[dashboard-google] POST ${pipoApiBaseUrl()}/api/v1/auth/google gagal:`, err);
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
    data: safeData,
  });
  setSessionCookieOnResponse(res, accessToken);
  return res;
}
