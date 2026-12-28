import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ADMIN_COOKIE, adminCookieOptions, apiInternalUrl, verifySameOrigin } from "@/lib/adminAuth";

export async function PUT(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Permintaan ditolak (origin tidak valid)." }, { status: 403 });
  }

  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ error: "Sesi telah berakhir." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${apiInternalUrl()}/api/v1/auth/me`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Server backend sedang tidak dapat dihubungi." }, { status: 503 });
  }

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    return NextResponse.json(data, { status: upstream.status });
  }

  const res = NextResponse.json({ user: data.user }, { status: 200 });
  if (typeof data.token === "string" && data.token) {
    const expiresIn = typeof data.expires_in === "number" && data.expires_in > 0 ? data.expires_in : 60 * 60 * 24;
    res.cookies.set(ADMIN_COOKIE, data.token, adminCookieOptions(expiresIn));
  }
  return res;
}
