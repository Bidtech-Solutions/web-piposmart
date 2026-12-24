import type { StaticImageData } from "next/image";

import heroAntar from "@/assets/images/misc/fitur-antar-jemput.webp";
import heroQris from "@/assets/images/misc/fitur-qris.webp";
import heroHistory from "@/assets/images/misc/fitur-history.webp";
import heroKaryawan from "@/assets/images/misc/fitur-karyawan.webp";
import heroLaporan from "@/assets/images/misc/fitur-laporan-usaha.webp";
import heroLayanan from "@/assets/images/misc/fitur-layanan.webp";
import heroPelanggan from "@/assets/images/misc/fitur-pelanggan.webp";
import heroPengeluaran from "@/assets/images/misc/fitur-pengeluaran.webp";
import heroPesanan from "@/assets/images/misc/fitur-pesanan.webp";
import heroOutlet from "@/assets/images/misc/fitur-tambah-outlet.webp";
import heroTopUp from "@/assets/images/misc/fitur-topup.webp";
import layarLayanan from "@/public/assets/layar/fitur-layanan.webp";
import layarPesanan from "@/public/assets/layar/fitur-pesanan.webp";
import layarAntar from "@/public/assets/layar/fitur-antar-jemput.webp";
import layarQris from "@/public/assets/layar/fitur-qris.webp";
import layarPelanggan from "@/public/assets/layar/fitur-pelanggan.webp";
import layarKaryawan from "@/public/assets/layar/fitur-karyawan.webp";
import layarPengeluaran from "@/public/assets/layar/fitur-pengeluaran.webp";
import layarLaporan from "@/public/assets/layar/fitur-laporan-usaha.webp";
import layarTopUp from "@/public/assets/layar/fitur-top-up.webp";
import layarHistory from "@/public/assets/layar/fitur-history.webp";
import layarOutlet from "@/public/assets/layar/fitur-tambah-outlet.webp";
import { featureHrefs } from "@/lib/nav";

export type FeatureSlug =
  | "layanan"
  | "pesanan"
  | "antar-jemput"
  | "qris"
  | "pelanggan"
  | "karyawan"
  | "pengeluaran"
  | "laporan-usaha"
  | "top-up"
  | "history"
  | "tambah-outlet";

type FeatureAssets = { hero?: StaticImageData; content: StaticImageData };

// Kunci sama dengan featureDetail.items di kamus i18n. content = tangkapan layar aplikasi.
export const featureAssets: Record<FeatureSlug, FeatureAssets> = {
  layanan: { hero: heroLayanan, content: layarLayanan },
  pesanan: { hero: heroPesanan, content: layarPesanan },
  "antar-jemput": { hero: heroAntar, content: layarAntar },
  qris: { hero: heroQris, content: layarQris },
  pelanggan: { hero: heroPelanggan, content: layarPelanggan },
  karyawan: { hero: heroKaryawan, content: layarKaryawan },
  pengeluaran: { hero: heroPengeluaran, content: layarPengeluaran },
  "laporan-usaha": { hero: heroLaporan, content: layarLaporan },
  "top-up": { hero: heroTopUp, content: layarTopUp },
  history: { hero: heroHistory, content: layarHistory },
  "tambah-outlet": { hero: heroOutlet, content: layarOutlet },
};

// Slug diturunkan dari featureHrefs ("/fitur-top-up" -> "top-up"); urutannya sama dengan nav.featureLinks.
export const featureSlugs = featureHrefs.map((href) => href.replace(/^\/fitur-/, "") as FeatureSlug);

export function isFeatureSlug(value: string): value is FeatureSlug {
  return (featureSlugs as string[]).includes(value);
}

export function featureHref(slug: FeatureSlug) {
  return `/fitur-${slug}`;
}
