import { NextResponse, type NextRequest } from "next/server";

import { verifyDashboardOrigin } from "@/lib/dashboard/csrf";
import { readDashboardSession, setActivityCookieOnResponse } from "@/lib/dashboard/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Dipanggil berkala selama dashboard terbuka, untuk memundurkan batas tidak aktif. */
export async function POST(req: NextRequest) {
  if (!verifyDashboardOrigin(req)) {
    return NextResponse.json({ status: false, message: "Origin permintaan tidak valid" }, { status: 403 });
  }
  if (!(await readDashboardSession())) {
    return NextResponse.json({ status: false, message: "Sesi berakhir. Silakan login kembali." }, { status: 401 });
  }
  const res = NextResponse.json({ status: true });
  setActivityCookieOnResponse(res);
  return res;
}
