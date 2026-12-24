import { solutionSlugs } from "@/lib/solutions";
// Tujuan link navigasi. Urutan harus sama dengan nav.featureLinks / nav.solutionLinks di kamus i18n.
export const featureHrefs = [
  "/fitur-layanan",
  "/fitur-pesanan",
  "/fitur-antar-jemput",
  "/fitur-qris",
  "/fitur-pelanggan",
  "/fitur-karyawan",
  "/fitur-pengeluaran",
  "/fitur-laporan-usaha",
  "/fitur-top-up",
  "/fitur-history",
  "/fitur-tambah-outlet",
] as const;

// Halaman detail tiap solusi (rewrite ke app/solusi/[slug], lihat next.config.ts).
export const solutionHrefs = solutionSlugs.map((slug) => `/laundry-${slug}`);

// Warna tombol pil di mega-menu (diambil dari situs lama), dipakai berurutan dan berulang.
export const pillColors = [
  "#b6d845",
  "#47dcb0",
  "#d6a044",
  "#46b8dd",
  "#47dcb0",
  "#dc4444",
  "#d948c9",
  "#4458d9",
  "#6ad843",
] as const;

export const routes = {
  features: "/lihat-semua-fitur",
  pricing: "/harga",
  solutions: "/solusi-bisnis",
  articles: "/artikel",
  partnership: "/kemitraan",
  tryFree: "/contact-form-coba-gratis",
} as const;
