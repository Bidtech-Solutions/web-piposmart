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

  let body: { idToken?: string; email?: string; name?: string };
  try {
    body = (await req.json()) as { idToken?: string; email?: string; name?: string };
  } catch {
    return NextResponse.json({ status: false, message: "Format permintaan tidak valid" }, { status: 400 });
  }

  const idToken = (body.idToken ?? "").trim();
  if (!idToken) {
    return NextResponse.json({ status: false, message: "ID Token Apple diperlukan" }, { status: 400 });
  }

  const ua = req.headers.get("user-agent") ?? "PiposmartWeb/1.0";
  const clientIP = extractClientIP((name) => req.headers.get(name));

  let upstream;
  try {
    upstream = await pipoApiFetch("/auth/apple", {
      method: "POST",
      clientIP,
      userAgent: ua,
      body: JSON.stringify({
        idToken,
        email: (body.email ?? "").trim(),
        name: (body.name ?? "").trim(),
        platform: "web",
        device_name: describeDeviceFromUA(ua),
      }),
    });
  } catch (err) {
    console.error(`[dashboard-apple] POST ${pipoApiBaseUrl()}/api/v1/auth/apple gagal:`, err);
    return NextResponse.json(
      { status: false, message: "Tidak dapat terhubung ke server PipoSmart API." },
      { status: 502 },
    );
  }

  if (!upstream.ok || !upstream.json?.data) {
    const msg = upstream.json?.message || upstream.json?.error || "Login Apple gagal";
    return NextResponse.json({ status: false, message: msg }, { status: upstream.status || 401 });
  }

  const data = upstream.json.data as Record<string, unknown>;

  if (data.is_registered === false) {
    return NextResponse.json({
      status: true,
      message: upstream.json.message || "User belum terdaftar",
      data: {
        is_registered: false,
        email: data.email ?? "",
        name: data.name ?? "",
        apple_id: data.apple_id ?? "",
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
    message: upstream.json.message || "Apple Login berhasil",
    data: safeData,
  });
  setSessionCookieOnResponse(res, accessToken);
  return res;
}
