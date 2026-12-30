import { NextResponse, type NextRequest } from "next/server";

import { pipoApiFetch } from "@/lib/dashboard/api";
import { verifyDashboardOrigin } from "@/lib/dashboard/csrf";
import { isDemoToken } from "@/lib/dashboard/demo";
import { clearSessionCookieOnResponse, readDashboardSession } from "@/lib/dashboard/session";
import { extractClientIP } from "@/lib/dashboard/signer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifyDashboardOrigin(req)) {
    return NextResponse.json({ status: false, message: "Origin permintaan tidak valid" }, { status: 403 });
  }

  const session = await readDashboardSession();
  if (session?.token && !isDemoToken(session.token)) {
    const clientIP = extractClientIP((name) => req.headers.get(name));
    const ua = req.headers.get("user-agent") ?? "PiposmartWeb/1.0";
    // Mencabut hanya sesi web saat ini (sid); sesi APK tetap aktif.
    await pipoApiFetch("/auth/logout", {
      method: "POST",
      token: session.token,
      clientIP,
      userAgent: ua,
      apiEnv: session.apiEnv === "dev" ? "dev" : "prod",
    }).catch(() => {});
  }

  const res = NextResponse.json({ status: true, message: "Logout berhasil" });
  clearSessionCookieOnResponse(res);
  return res;
}
