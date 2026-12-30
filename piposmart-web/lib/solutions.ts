import type { StaticImageData } from "next/image";

import dua from "@/assets/images/solusi/solusi-bisnis-dua.webp";
import empat from "@/assets/images/solusi/solusi-bisnis-empat.webp";
import enam from "@/assets/images/solusi/solusi-bisnis-enam.webp";
import lima from "@/assets/images/solusi/solusi-bisnis-lima.webp";
import satu from "@/assets/images/solusi/solusi-bisnis-satu.webp";
import tiga from "@/assets/images/solusi/solusi-bisnis-tiga.webp";

// Urutan sama dengan nav.solutionLinks dan solutionsPage.items di kamus i18n.
export const solutionSlugs = ["satuan", "kiloan", "koin", "express", "hotel-bisnis", "self-service"] as const;
export type SolutionSlug = (typeof solutionSlugs)[number];

export const isSolutionSlug = (v: string): v is SolutionSlug => (solutionSlugs as readonly string[]).includes(v);
export const solutionHref = (slug: SolutionSlug) => `/laundry-${slug}`;

export const solutionImages: Record<SolutionSlug, StaticImageData> = {
  satuan: satu,
  kiloan: dua,
  koin: tiga,
  express: empat,
  "hotel-bisnis": lima,
  "self-service": enam,
};
