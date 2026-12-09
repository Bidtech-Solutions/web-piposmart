import type { StaticImageData } from "next/image";

import heroHistory from "@/assets/images/misc/fitur-history.webp";
import heroKaryawan from "@/assets/images/misc/fitur-karyawan.webp";
import heroLaporan from "@/assets/images/misc/fitur-laporan-usaha.webp";
import heroLayanan from "@/assets/images/misc/fitur-layanan.webp";
import heroPelanggan from "@/assets/images/misc/fitur-pelanggan.webp";
import heroPengeluaran from "@/assets/images/misc/fitur-pengeluaran.webp";
import heroPesanan from "@/assets/images/misc/fitur-pesanan.webp";
import heroOutlet from "@/assets/images/misc/fitur-tambah-outlet.webp";
import heroTopUp from "@/assets/images/misc/fitur-topup.webp";
import contentHistory from "@/assets/images/misc/konten-history.webp";
import contentKaryawan from "@/assets/images/misc/konten-karyawan.webp";
import contentLaporan from "@/assets/images/misc/konten-laporan.webp";
import contentOutlet from "@/assets/images/misc/konten-outlet.webp";
import contentPelanggan from "@/assets/images/misc/konten-pelanggan.webp";
import contentPengeluaran from "@/assets/images/misc/konten-pengeluaran.webp";
import contentPesanan from "@/assets/images/misc/konten-pesanan.webp";
import contentTopUp from "@/assets/images/misc/konten-topup.webp";
import { featureHrefs } from "@/lib/nav";

export type FeatureSlug =
  | "layanan"
  | "pesanan"
  | "pelanggan"
  | "karyawan"
  | "pengeluaran"
  | "laporan-usaha"
  | "top-up"
  | "history"
  | "tambah-outlet";

type FeatureAssets = { hero: StaticImageData; content?: StaticImageData; video?: string };

// Kunci sama dengan featureDetail.items di kamus i18n. Layanan memakai video (public/video) alih-alih gambar konten.
export const featureAssets: Record<FeatureSlug, FeatureAssets> = {
  layanan: { hero: heroLayanan, video: "/video/fitur-layanan.mp4" },
  pesanan: { hero: heroPesanan, content: contentPesanan },
  pelanggan: { hero: heroPelanggan, content: contentPelanggan },
  karyawan: { hero: heroKaryawan, content: contentKaryawan },
  pengeluaran: { hero: heroPengeluaran, content: contentPengeluaran },
  "laporan-usaha": { hero: heroLaporan, content: contentLaporan },
  "top-up": { hero: heroTopUp, content: contentTopUp },
  history: { hero: heroHistory, content: contentHistory },
  "tambah-outlet": { hero: heroOutlet, content: contentOutlet },
};

// Slug diturunkan dari featureHrefs ("/fitur-top-up" -> "top-up"); urutannya sama dengan nav.featureLinks.
export const featureSlugs = featureHrefs.map((href) => href.replace(/^\/fitur-/, "") as FeatureSlug);

export function isFeatureSlug(value: string): value is FeatureSlug {
  return (featureSlugs as string[]).includes(value);
}

export function featureHref(slug: FeatureSlug) {
  return `/fitur-${slug}`;
}
