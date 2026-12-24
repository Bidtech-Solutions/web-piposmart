import type { Metadata } from "next";

import CollectionManager, { type CollectionConfig } from "@/components/admin/CollectionManager";

export const metadata: Metadata = { title: "Paket" };

const config: CollectionConfig = {
  resource: "plans",
  title: "Paket Langganan",
  description: "Paket dan harga yang tampil di beranda dan halaman Harga.",
  noun: "paket",
  detailKey: "price",
  fields: [
    { key: "name", label: "Nama paket", type: "text", required: true },
    { key: "price", label: "Harga", type: "text", required: true, hint: "Contoh: Rp858.000" },
    { key: "strike_price", label: "Harga coret", type: "text" },
    { key: "period", label: "Periode", type: "text", hint: "Contoh: / Tahun" },
    { key: "monthly_eq", label: "Keterangan harga bulanan", type: "text" },
    { key: "subtitle", label: "Deskripsi singkat", type: "text" },
    { key: "bullets", label: "Daftar fitur", type: "textarea", hint: "Satu fitur per baris." },
    { key: "cta_label", label: "Teks tombol", type: "text" },
    { key: "wa_url", label: "Tautan tombol (WhatsApp)", type: "text", hint: "Diawali https://wa.me/" },
    { key: "subtitle_en", label: "Deskripsi singkat (Inggris)", type: "text", hint: "Kolom Inggris yang kosong memakai isi Indonesia." },
    { key: "period_en", label: "Periode (Inggris)", type: "text" },
    { key: "monthly_eq_en", label: "Keterangan harga bulanan (Inggris)", type: "text" },
    { key: "bullets_en", label: "Daftar fitur (Inggris)", type: "textarea" },
    { key: "cta_label_en", label: "Teks tombol (Inggris)", type: "text" },
    { key: "sort_order", label: "Urutan tampil", type: "number" },
    { key: "featured", label: "Tandai sebagai paket unggulan", type: "checkbox" },
    { key: "active", label: "Tampilkan di situs", type: "checkbox" },
  ],
};

export default function AdminPlansPage() {
  return <CollectionManager config={config} />;
}
