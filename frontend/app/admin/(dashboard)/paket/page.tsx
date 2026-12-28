import type { Metadata } from "next";

import CollectionManager, { type CollectionConfig } from "@/components/admin/CollectionManager";
import { requireAdminPermission } from "@/lib/adminAuth";

export const metadata: Metadata = { title: "Paket" };

const config: CollectionConfig = {
  resource: "plans",
  title: "Paket Langganan",
  description: "Paket dan harga yang tampil di beranda dan halaman Harga.",
  noun: "paket",
  detailKey: "price",
  modalWidth: "wide",
  autoTranslatePlan: true,
  fields: [
    {
      key: "name",
      label: "Nama paket",
      type: "select",
      required: true,
      options: ["Basic", "Business", "Pro"],
      allowCustom: true,
      customPlaceholder: "Contoh: Enterprise / Starter",
    },
    {
      key: "period",
      label: "Periode",
      type: "select",
      options: ["/ Tahun", "/ 6 Bulan", "/ Bulan", "/ 2 Tahun"],
      allowCustom: true,
      customPlaceholder: "Contoh: / 3 Bulan atau Sekali Bayar",
    },
    { key: "price", label: "Harga paket", type: "currency", required: true, placeholder: "Contoh: 798000" },
    { key: "strike_price", label: "Harga Normal", type: "currency", placeholder: "Contoh: 936000 (harga sebelum promo)" },
    { key: "monthly_eq", label: "Keterangan harga bulanan", type: "text", placeholder: "Contoh: Setara Rp66.500 per bulan" },
    {
      key: "cta_label",
      label: "Teks tombol",
      type: "select",
      options: ["Berlangganan Sekarang", "Berlangganan", "Coba Gratis 14 Hari", "Hubungi Kami"],
      allowCustom: true,
      customPlaceholder: "Contoh: Konsultasi Gratis",
    },
    { key: "wa_url", label: "Tautan tombol (WhatsApp)", type: "text", placeholder: "https://wa.me/62811773036?text=..." },
    { key: "sort_order", label: "Urutan tampil", type: "number", placeholder: "Contoh: 1" },
    {
      key: "subtitle",
      label: "Deskripsi singkat",
      type: "text",
      colSpan: 2,
      placeholder: "Contoh: Untuk mulai beralih dari rekap manual",
    },
    {
      key: "bullets",
      label: "Daftar fitur",
      type: "textarea",
      colSpan: 2,
      placeholder: "Satu fitur per baris, contoh:\nTransaksi sepuasnya\nPantau Status Orderan Secara Real-Time",
    },
    { key: "featured", label: "Tandai sebagai paket unggulan (Paling Populer)", type: "checkbox" },
    { key: "active", label: "Tampilkan di situs", type: "checkbox" },
  ],
};

export default async function AdminPlansPage() {
  await requireAdminPermission("paket");
  return <CollectionManager config={config} />;
}
