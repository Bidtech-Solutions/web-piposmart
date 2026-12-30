import { NextResponse, type NextRequest } from "next/server";

import { pipoApiFetch } from "@/lib/dashboard/api";
import { verifyDashboardOrigin } from "@/lib/dashboard/csrf";
import {
  buildDemoToken,
  isDemoModeEnabled,
  isValidDemoOutlet,
  parseDemoToken,
} from "@/lib/dashboard/demo";
import {
  clearSessionCookieOnResponse,
  readDashboardSession,
  setSessionCookieOnResponse,
} from "@/lib/dashboard/session";
import { extractClientIP } from "@/lib/dashboard/signer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifyDashboardOrigin(req)) {
    return NextResponse.json({ status: false, message: "Origin permintaan tidak valid" }, { status: 403 });
  }

  const session = await readDashboardSession();
  if (!session) {
    const res = NextResponse.json({ status: false, message: "Sesi berakhir" }, { status: 401 });
    clearSessionCookieOnResponse(res);
    return res;
  }

  let body: { outlet_id?: string };
  try {
    body = (await req.json()) as { outlet_id?: string };
  } catch {
    return NextResponse.json({ status: false, message: "Format permintaan tidak valid" }, { status: 400 });
  }

  const outletId = (body.outlet_id ?? "").trim();
  if (!outletId) {
    return NextResponse.json({ status: false, message: "Outlet ID wajib diisi" }, { status: 400 });
  }

  const demoInfo = parseDemoToken(session.token);
  if (demoInfo) {
    if (!isDemoModeEnabled()) {
      const res = NextResponse.json({ status: false, message: "Mode demo tidak aktif" }, { status: 401 });
      clearSessionCookieOnResponse(res);
      return res;
    }
    if (!isValidDemoOutlet(demoInfo.preset, outletId)) {
      return NextResponse.json({ status: false, message: "Outlet demo tidak ditemukan" }, { status: 400 });
    }
    const res = NextResponse.json({ status: true, message: "Berhasil pindah outlet (Demo)" });
    setSessionCookieOnResponse(res, buildDemoToken(demoInfo.preset, outletId));
    return res;
  }

  const clientIP = extractClientIP((name) => req.headers.get(name));
  const ua = req.headers.get("user-agent") ?? "PiposmartWeb/1.0";

  const apiEnv = session.apiEnv === "dev" ? "dev" : "prod";
  const upstream = await pipoApiFetch("/outlet/switch", {
    method: "POST",
    token: session.token,
    clientIP,
    userAgent: ua,
    apiEnv,
    body: JSON.stringify({ outlet_id: outletId }),
  });

  if (!upstream.ok) {
    const res = NextResponse.json(
      { status: false, message: upstream.json?.message || "Gagal berpindah outlet" },
      { status: upstream.status || 400 },
    );
    if (upstream.status === 401) clearSessionCookieOnResponse(res);
    return res;
  }

  const data = (upstream.json?.data ?? {}) as Record<string, unknown>;
  const nextToken = typeof data.token === "string" ? data.token : typeof data.access_token === "string" ? data.access_token : "";

  const res = NextResponse.json({ status: true, message: "Berhasil pindah outlet" });
  if (nextToken) {
    setSessionCookieOnResponse(res, nextToken, apiEnv);
  }
  return res;
}
