import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ADMIN_COOKIE, adminCookieOptions, apiInternalUrl, verifySameOrigin } from "@/lib/adminAuth";

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Permintaan ditolak (origin tidak valid)." }, { status: 403 });
  }

  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (token) {
    // Cabut sesi di backend (naikkan token_version) agar JWT lama langsung hangus.
    await fetch(`${apiInternalUrl()}/api/v1/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }).catch(() => {});
  }

  const res = new NextResponse(null, { status: 204 });
  res.cookies.set(ADMIN_COOKIE, "", adminCookieOptions(0));
  return res;
}
