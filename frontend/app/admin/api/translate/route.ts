import { NextResponse } from "next/server";

import { getAdminSession, verifySameOrigin } from "@/lib/adminAuth";
import {
  EXACT_ID_TO_EN,
  translateCtaToEn,
  translateLineDeterministic,
  translateMonthlyEqToEn,
  translatePeriodToEn,
  type PlanIndonesianInput,
} from "@/lib/autoTranslateEn";

async function translateFreeText(text: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (EXACT_ID_TO_EN[trimmed]) return EXACT_ID_TO_EN[trimmed];

  try {
    const url = new URL("https://translate.googleapis.com/translate_a/single");
    url.searchParams.set("client", "gtx");
    url.searchParams.set("sl", "id");
    url.searchParams.set("tl", "en");
    url.searchParams.set("dt", "t");
    url.searchParams.set("q", trimmed);

    const res = await fetch(url.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return translateLineDeterministic(trimmed);
    const json = (await res.json()) as unknown;
    if (!Array.isArray(json) || !Array.isArray(json[0])) {
      return translateLineDeterministic(trimmed);
    }
    const combined = (json[0] as unknown[])
      .map((chunk) => (Array.isArray(chunk) && typeof chunk[0] === "string" ? chunk[0] : ""))
      .join("")
      .trim();
    return combined || translateLineDeterministic(trimmed);
  } catch {
    return translateLineDeterministic(trimmed);
  }
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Origin tidak valid." }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Sesi berakhir." }, { status: 401 });
  }

  let body: Partial<PlanIndonesianInput>;
  try {
    body = (await req.json()) as Partial<PlanIndonesianInput>;
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const subtitle = String(body.subtitle ?? "");
  const period = String(body.period ?? "");
  const monthlyEq = String(body.monthly_eq ?? "");
  const bullets = String(body.bullets ?? "");
  const ctaLabel = String(body.cta_label ?? "");

  const bulletLines = bullets
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const [subtitleEn, ...bulletsEn] = await Promise.all([
    translateFreeText(subtitle),
    ...bulletLines.map((line) => translateFreeText(line)),
  ]);

  return NextResponse.json({
    subtitle_en: subtitleEn,
    period_en: translatePeriodToEn(period),
    monthly_eq_en: translateMonthlyEqToEn(monthlyEq),
    bullets_en: bulletsEn.join("\n"),
    cta_label_en: translateCtaToEn(ctaLabel),
  });
}
