import { NextResponse, type NextRequest } from "next/server";

import { verifyDashboardOrigin } from "@/lib/dashboard/csrf";
import { buildDemoToken, isDemoModeEnabled, type DemoPreset } from "@/lib/dashboard/demo";
import { setSessionCookieOnResponse } from "@/lib/dashboard/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isDemoModeEnabled()) {
    return NextResponse.json({ status: false, message: "Mode demo tidak aktif" }, { status: 404 });
  }

  if (!verifyDashboardOrigin(req)) {
    return NextResponse.json({ status: false, message: "Origin permintaan tidak valid" }, { status: 403 });
  }

  let preset: DemoPreset = "owner";
  try {
    const body = (await req.json()) as { preset?: string };
    if (body?.preset === "kasir") preset = "kasir";
  } catch {
    // Default ke owner demo bila body kosong.
  }

  const res = NextResponse.json({
    status: true,
    message: `Berhasil masuk sebagai ${preset === "kasir" ? "Kasir Demo" : "Owner Demo"}`,
    data: { preset, demo: true },
  });
  setSessionCookieOnResponse(res, buildDemoToken(preset));
  return res;
}
