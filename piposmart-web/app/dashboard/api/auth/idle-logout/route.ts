import { NextResponse, type NextRequest } from "next/server";

import { safeDashboardPath } from "@/lib/dashboard/idle";
import { clearSessionCookieOnResponse, isSessionIdle, readStoredSession } from "@/lib/dashboard/session";
import { revokeUpstreamSession } from "@/lib/dashboard/revoke";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Location relatif: aman di belakang reverse proxy.
function redirectTo(path: string) {
  return new NextResponse(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
}

/** Mengakhiri sesi web yang sudah melewati batas tidak aktif. Sesi yang masih aktif tidak disentuh. */
export async function GET(req: NextRequest) {
  const next = safeDashboardPath(req.nextUrl.searchParams.get("next"));
  const loginPath = `/dashboard/login?next=${encodeURIComponent(next)}`;

  const session = await readStoredSession();
  if (!session) {
    const res = redirectTo(loginPath);
    clearSessionCookieOnResponse(res);
    return res;
  }
  if (!(await isSessionIdle())) return redirectTo(next);

  await revokeUpstreamSession(req, session);
  const res = redirectTo(`${loginPath}&reason=idle`);
  clearSessionCookieOnResponse(res);
  return res;
}
