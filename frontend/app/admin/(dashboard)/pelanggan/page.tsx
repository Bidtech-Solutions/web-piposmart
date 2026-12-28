import type { Metadata } from "next";

import CollectionManager, { type CollectionConfig } from "@/components/admin/CollectionManager";
import { requireAdminPermission } from "@/lib/adminAuth";

export const metadata: Metadata = { title: "Pelanggan" };

const config: CollectionConfig = {
  resource: "customers",
  title: "Pelanggan Berlangganan",
  description: "Foto pelanggan yang tampil di beranda. Gunakan foto asli dari pelanggan yang sudah memberi izin.",
  noun: "pelanggan",
  imageKey: "photo_url",
  detailKey: "city",
  fields: [
    { key: "name", label: "Nama laundry", type: "text", required: true, placeholder: "Contoh: Laundry Melati" },
    { key: "city", label: "Kota", type: "text", placeholder: "Contoh: Batam" },
    { key: "story", label: "Cerita", type: "textarea", placeholder: "Catatan internal admin (di situs hanya foto yang tampil)" },
    { key: "photo_url", label: "Foto", type: "image", required: true },
    { key: "sort_order", label: "Urutan tampil", type: "number", placeholder: "Contoh: 1" },
    { key: "consent", label: "Pelanggan sudah mengizinkan fotonya ditampilkan", type: "checkbox", hint: "Wajib dicentang agar foto bisa tampil." },
    { key: "active", label: "Tampilkan di situs", type: "checkbox" },
  ],
};

export default async function AdminCustomersPage() {
  await requireAdminPermission("pelanggan");
  return <CollectionManager config={config} />;
}
