import { NextResponse } from "next/server";

import { ADMIN_COOKIE, adminCookieOptions, apiInternalUrl, verifySameOrigin } from "@/lib/adminAuth";

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Permintaan ditolak (origin tidak valid)." }, { status: 403 });
  }

  let body: { email?: string; password?: string };
  try {
    body = (await req.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const forwardHeaders: Record<string, string> = { "Content-Type": "application/json" };
  for (const h of ["cf-connecting-ip", "x-forwarded-for", "x-real-ip"]) {
    const val = req.headers.get(h);
    if (val) forwardHeaders[h] = val;
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${apiInternalUrl()}/api/v1/auth/login`, {
      method: "POST",
      headers: forwardHeaders,
      body: JSON.stringify({ email: body.email ?? "", password: body.password ?? "" }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Server autentikasi sedang tidak dapat dihubungi." }, { status: 503 });
  }

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    const res = NextResponse.json(data, { status: upstream.status });
    const retryAfter = upstream.headers.get("retry-after");
    if (retryAfter) res.headers.set("Retry-After", retryAfter);
    return res;
  }

  const token = typeof data.token === "string" ? data.token : "";
  const expiresIn = typeof data.expires_in === "number" && data.expires_in > 0 ? data.expires_in : 60 * 60 * 24;
  if (!token) {
    return NextResponse.json({ error: "Respons autentikasi tidak valid." }, { status: 502 });
  }

  // Jangan kirim JWT mentah ke JavaScript browser; simpan hanya di HttpOnly cookie.
  const res = NextResponse.json({ user: data.user }, { status: 200 });
  res.cookies.set(ADMIN_COOKIE, token, adminCookieOptions(expiresIn));
  return res;
}
