import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ADMIN_COOKIE, adminCookieOptions, apiInternalUrl, verifySameOrigin } from "@/lib/adminAuth";

const ALLOWED_ROOTS = new Set(["posts", "media", "inquiries", "comments", "devices", "stats", "partners", "plans", "customers", "users"]);

function validatePath(segments: string[]): string | null {
  if (segments.length === 0 || segments.length > 2) return null;
  if (!ALLOWED_ROOTS.has(segments[0])) return null;
  if (segments.length === 2 && !/^\d+$/.test(segments[1])) return null;
  return segments.join("/");
}

async function handle(req: Request, context: { params: Promise<{ path: string[] }> }) {
  const method = req.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD" && !verifySameOrigin(req)) {
    return NextResponse.json({ error: "Permintaan ditolak (origin tidak valid)." }, { status: 403 });
  }

  const { path } = await context.params;
  const cleanPath = validatePath(path);
  if (!cleanPath) {
    return NextResponse.json({ error: "Endpoint admin tidak dikenal." }, { status: 404 });
  }

  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ error: "Sesi berakhir. Silakan masuk kembali." }, { status: 401 });
  }

  const url = new URL(req.url);
  const target = `${apiInternalUrl()}/api/v1/admin/${cleanPath}${url.search}`;
  const headers = new Headers({ Authorization: `Bearer ${token}` });
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);

  let body: ArrayBuffer | undefined;
  if (method !== "GET" && method !== "HEAD") {
    body = await req.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Backend API sedang tidak tersedia." }, { status: 503 });
  }

  if (upstream.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  const payload = await upstream.text();
  const res = new NextResponse(payload, {
    status: upstream.status,
    headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
  });
  if (upstream.status === 401) {
    res.cookies.set(ADMIN_COOKIE, "", adminCookieOptions(0));
  }
  return res;
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
