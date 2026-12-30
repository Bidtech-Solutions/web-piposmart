// Mitra, paket, dan pelanggan dari dashboard. Bila API tidak bisa dihubungi, mitra dan paket
// memakai data bawaan supaya halaman tetap tampil.
import { PACKAGES, PARTNER_LOGOS, type PackagePlan } from "@/components/playful/siteData";
import { contentApi, safe, type Customer } from "@/lib/api";

export type PartnerLogo = { src: string; name: string };

export async function getPartners(): Promise<PartnerLogo[]> {
  const res = await safe(contentApi.partners(), null);
  return res ? res.data.map((p) => ({ src: p.logo_url, name: p.name })) : [...PARTNER_LOGOS];
}

const lines = (value: string) => value.split("\n").map((line) => line.trim()).filter(Boolean);

export async function getPlans(): Promise<PackagePlan[]> {
  const res = await safe(contentApi.plans(), null);
  if (!res) return PACKAGES;
  return res.data.map((p) => ({
    name: p.name,
    featured: p.featured,
    price: p.price,
    strikePrice: p.strike_price,
    subtitle: p.subtitle,
    period: p.period,
    monthlyEq: p.monthly_eq,
    bullets: lines(p.bullets),
    waHref: p.wa_url,
    ctaLabel: p.cta_label || "Berlangganan",
  }));
}

export async function getCustomers(): Promise<Customer[]> {
  const res = await safe(contentApi.customers(), null);
  return res?.data ?? [];
}
