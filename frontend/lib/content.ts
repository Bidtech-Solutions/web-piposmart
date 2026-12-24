// Mitra, paket, dan pelanggan dari dashboard. Bila API tidak bisa dihubungi, mitra dan paket
// memakai data bawaan supaya halaman tetap tampil.
import { PACKAGES_EN, PACKAGES_ID, PARTNER_LOGOS, type PackagePlan } from "@/components/playful/siteData";
import { contentApi, safe, type Customer } from "@/lib/api";

export type PartnerLogo = { src: string; name: string };

export async function getPartners(): Promise<PartnerLogo[]> {
  const res = await safe(contentApi.partners(), null);
  return res ? res.data.map((p) => ({ src: p.logo_url, name: p.name })) : [...PARTNER_LOGOS];
}

const lines = (value: string) => value.split("\n").map((line) => line.trim()).filter(Boolean);

export async function getPlans(locale: string): Promise<PackagePlan[]> {
  const isEn = locale === "en";
  const res = await safe(contentApi.plans(), null);
  if (!res) return isEn ? PACKAGES_EN : PACKAGES_ID;
  // Kolom Inggris yang kosong memakai isi Indonesia.
  const pick = (id: string, en: string) => (isEn && en ? en : id);
  return res.data.map((p) => ({
    name: p.name,
    featured: p.featured,
    price: p.price,
    strikePrice: p.strike_price,
    subtitle: pick(p.subtitle, p.subtitle_en),
    period: pick(p.period, p.period_en),
    monthlyEq: pick(p.monthly_eq, p.monthly_eq_en),
    bullets: lines(pick(p.bullets, p.bullets_en)),
    waHref: p.wa_url,
    ctaLabel: pick(p.cta_label, p.cta_label_en) || (isEn ? "Subscribe Now" : "Berlangganan"),
  }));
}

export async function getCustomers(): Promise<Customer[]> {
  const res = await safe(contentApi.customers(), null);
  return res?.data ?? [];
}
