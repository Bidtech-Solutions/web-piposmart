import { NextResponse, type NextRequest } from "next/server";

import { DASH_PATH_HEADER } from "@/lib/dashboard/idle";

const COOKIE_NAME = process.env.NODE_ENV === "production" ? "__Host-pipo_session" : "pipo_session";

function applySecurityHeaders(res: NextResponse) {
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "same-origin");
  return res;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Route handler API dashboard menangani auth & CSRF sendiri.
  if (pathname.startsWith("/dashboard/api/")) {
    return applySecurityHeaders(NextResponse.next());
  }

  const isAuthPage =
    pathname === "/dashboard/login" ||
    pathname.startsWith("/dashboard/login/") ||
    pathname === "/dashboard/register" ||
    pathname.startsWith("/dashboard/register/") ||
    pathname === "/dashboard/forgot-password" ||
    pathname.startsWith("/dashboard/forgot-password/");

  const hasCookie = Boolean(request.cookies.get(COOKIE_NAME)?.value);

  // Cek cepat (optimistic) di proxy: validasi token sebenarnya dilakukan di dashboard/(app)/layout.tsx.
  if (!isAuthPage && !hasCookie) {
    const loginUrl = new URL("/dashboard/login", request.url);
    if (pathname !== "/dashboard") {
      loginUrl.searchParams.set("next", pathname);
    }
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  const headers = new Headers(request.headers);
  headers.set(DASH_PATH_HEADER, pathname + request.nextUrl.search);
  return applySecurityHeaders(NextResponse.next({ request: { headers } }));
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*"],
};
