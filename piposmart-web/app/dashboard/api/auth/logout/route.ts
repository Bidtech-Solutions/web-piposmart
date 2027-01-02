import { NextResponse, type NextRequest } from "next/server";

import { verifyDashboardOrigin } from "@/lib/dashboard/csrf";
import { revokeUpstreamSession } from "@/lib/dashboard/revoke";
import { clearSessionCookieOnResponse, readStoredSession } from "@/lib/dashboard/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifyDashboardOrigin(req)) {
    return NextResponse.json({ status: false, message: "Origin permintaan tidak valid" }, { status: 403 });
  }

  const session = await readStoredSession();
  if (session) await revokeUpstreamSession(req, session);

  const res = NextResponse.json({ status: true, message: "Logout berhasil" });
  clearSessionCookieOnResponse(res);
  return res;
}
