import type { StaticImageData } from "next/image";

import type { FeatureIconKey } from "@/components/playful/FeatureIcon";

import ic_layanan_1 from "@/assets/icons/fitur/layanan-1.svg";
import ic_layanan_2 from "@/assets/icons/fitur/layanan-2.svg";
import ic_layanan_3 from "@/assets/icons/fitur/layanan-3.svg";
import ic_layanan_4 from "@/assets/icons/fitur/layanan-4.svg";
import ic_pesanan_1 from "@/assets/icons/fitur/pesanan-1.svg";
import ic_pesanan_2 from "@/assets/icons/fitur/pesanan-2.svg";
import ic_pesanan_3 from "@/assets/icons/fitur/pesanan-3.svg";
import ic_pesanan_4 from "@/assets/icons/fitur/pesanan-4.svg";
import ic_pelanggan_1 from "@/assets/icons/fitur/pelanggan-1.svg";
import ic_pelanggan_2 from "@/assets/icons/fitur/pelanggan-2.svg";
import ic_pelanggan_3 from "@/assets/icons/fitur/pelanggan-3.svg";
import ic_pelanggan_4 from "@/assets/icons/fitur/pelanggan-4.svg";
import ic_karyawan_1 from "@/assets/icons/fitur/karyawan-1.svg";
import ic_karyawan_2 from "@/assets/icons/fitur/karyawan-2.svg";
import ic_karyawan_3 from "@/assets/icons/fitur/karyawan-3.svg";
import ic_karyawan_4 from "@/assets/icons/fitur/karyawan-4.svg";
import ic_pengeluaran_1 from "@/assets/icons/fitur/pengeluaran-1.svg";
import ic_pengeluaran_2 from "@/assets/icons/fitur/pengeluaran-2.svg";
import ic_pengeluaran_3 from "@/assets/icons/fitur/pengeluaran-3.svg";
import ic_pengeluaran_4 from "@/assets/icons/fitur/pengeluaran-4.svg";
import ic_laporan_usaha_1 from "@/assets/icons/fitur/laporan-usaha-1.svg";
import ic_laporan_usaha_2 from "@/assets/icons/fitur/laporan-usaha-2.svg";
import ic_laporan_usaha_3 from "@/assets/icons/fitur/laporan-usaha-3.svg";
import ic_laporan_usaha_4 from "@/assets/icons/fitur/laporan-usaha-4.svg";
import ic_top_up_1 from "@/assets/icons/fitur/top-up-1.svg";
import ic_top_up_2 from "@/assets/icons/fitur/top-up-2.svg";
import ic_top_up_3 from "@/assets/icons/fitur/top-up-3.svg";
import ic_top_up_4 from "@/assets/icons/fitur/top-up-4.svg";
import ic_history_1 from "@/assets/icons/fitur/history-1.svg";
import ic_history_2 from "@/assets/icons/fitur/history-2.svg";
import ic_history_3 from "@/assets/icons/fitur/history-3.svg";
import ic_history_4 from "@/assets/icons/fitur/history-4.svg";
import ic_tambah_outlet_1 from "@/assets/icons/fitur/tambah-outlet-1.svg";
import ic_tambah_outlet_2 from "@/assets/icons/fitur/tambah-outlet-2.svg";
import ic_tambah_outlet_3 from "@/assets/icons/fitur/tambah-outlet-3.svg";
import ic_tambah_outlet_4 from "@/assets/icons/fitur/tambah-outlet-4.svg";

// Ikon putih per blok (diambil dari situs lama), dirender di atas lingkaran gradien. Urutan = featureDetail.items[slug].blocks.
export const featureIcons: Record<string, (StaticImageData | FeatureIconKey)[]> = {
  "antar-jemput": ["truck", "mapPin", "receiptText", "messageCircle"],
  qris: ["qrCode", "radar", "wallet", "shield"],
  layanan: [ic_layanan_1, ic_layanan_2, ic_layanan_3, ic_layanan_4] as StaticImageData[],
  pesanan: [ic_pesanan_1, ic_pesanan_2, ic_pesanan_3, ic_pesanan_4] as StaticImageData[],
  pelanggan: [ic_pelanggan_1, ic_pelanggan_2, ic_pelanggan_3, ic_pelanggan_4] as StaticImageData[],
  karyawan: [ic_karyawan_1, ic_karyawan_2, ic_karyawan_3, ic_karyawan_4] as StaticImageData[],
  pengeluaran: [ic_pengeluaran_1, ic_pengeluaran_2, ic_pengeluaran_3, ic_pengeluaran_4] as StaticImageData[],
  "laporan-usaha": [ic_laporan_usaha_1, ic_laporan_usaha_2, ic_laporan_usaha_3, ic_laporan_usaha_4] as StaticImageData[],
  "top-up": [ic_top_up_1, ic_top_up_2, ic_top_up_3, ic_top_up_4] as StaticImageData[],
  history: [ic_history_1, ic_history_2, ic_history_3, ic_history_4] as StaticImageData[],
  "tambah-outlet": [ic_tambah_outlet_1, ic_tambah_outlet_2, ic_tambah_outlet_3, ic_tambah_outlet_4] as StaticImageData[],
};
