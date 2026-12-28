import type { Metadata } from "next";

import CollectionManager, { type CollectionConfig } from "@/components/admin/CollectionManager";
import { requireAdminPermission } from "@/lib/adminAuth";

export const metadata: Metadata = { title: "Mitra Partner" };

const config: CollectionConfig = {
  resource: "partners",
  title: "Mitra Partner",
  description: "Logo mitra pada bagian Partner Kami di beranda dan halaman Kemitraan.",
  noun: "mitra",
  imageKey: "logo_url",
  fields: [
    { key: "name", label: "Nama mitra", type: "text", required: true, placeholder: "Contoh: Anzu Laundry" },
    { key: "logo_url", label: "Logo", type: "image", required: true },
    { key: "sort_order", label: "Urutan tampil", type: "number", placeholder: "Contoh: 1" },
    { key: "active", label: "Tampilkan di situs", type: "checkbox" },
  ],
};

export default async function AdminPartnersPage() {
  await requireAdminPermission("mitra");
  return <CollectionManager config={config} />;
}
