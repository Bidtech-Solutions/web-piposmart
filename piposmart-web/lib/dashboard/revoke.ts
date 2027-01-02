import "server-only";

import type { NextRequest } from "next/server";

import { pipoApiFetch } from "./api";
import { isDemoToken } from "./demo";
import type { StoredSession } from "./session";
import { extractClientIP } from "./signer";

/** Mencabut hanya sesi web ini (sid) di API; sesi aplikasi mobile tetap aktif. */
export async function revokeUpstreamSession(req: NextRequest, session: StoredSession): Promise<void> {
  if (isDemoToken(session.token)) return;
  await pipoApiFetch("/auth/logout", {
    method: "POST",
    token: session.token,
    clientIP: extractClientIP((name) => req.headers.get(name)),
    userAgent: req.headers.get("user-agent") ?? "PiposmartWeb/1.0",
    apiEnv: session.apiEnv === "dev" ? "dev" : "prod",
  }).catch(() => {});
}
