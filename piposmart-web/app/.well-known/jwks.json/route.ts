import { NextResponse } from "next/server";

import { getPublicJWKS } from "@/lib/dashboard/keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const doc = getPublicJWKS();
  return NextResponse.json(doc, {
    status: 200,
    headers: {
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
