import type { Metadata } from "next";

import OperationalListClient from "@/components/dashboard/OperationalListClient";

export const metadata: Metadata = { title: "Layanan & Katalog" };

export default function DashboardLayananPage() {
  return (
    <OperationalListClient
      title="Layanan & Katalog"
      description="Daftar layanan laundry, item satuan, pilihan parfum, dan diskon aktif (sesuai menu Layanan di mobile)."
      tabs={[
        {
          id: "layanan",
          label: "Daftar Layanan",
          endpoint: "layanan",
          columns: [
            { label: "Nama Layanan", keys: ["lyn_nama", "nama", "name"] },
            { label: "Satuan", keys: ["lyn_satuan", "satuan", "unit"] },
            { label: "Durasi", keys: ["lyn_durasi", "durasi", "estimasi"] },
            { label: "Harga", keys: ["lyn_harga", "harga", "price"], format: "rupiah", align: "right" },
          ],
        },
        {
          id: "items",
          label: "Item Satuan",
          endpoint: "items",
          columns: [
            { label: "Nama Item", keys: ["itm_nama", "nama", "name"] },
            { label: "Harga", keys: ["itm_harga", "harga", "price"], format: "rupiah", align: "right" },
          ],
        },
        {
          id: "parfums",
          label: "Parfum",
          endpoint: "parfums",
          columns: [
            { label: "Nama Parfum", keys: ["prf_nama", "nama", "name"] },
            { label: "Harga Tambahan", keys: ["prf_harga", "harga", "price"], format: "rupiah", align: "right" },
          ],
        },
        {
          id: "discounts",
          label: "Diskon",
          endpoint: "discounts",
          columns: [
            { label: "Nama Diskon", keys: ["dsk_nama", "nama", "name"] },
            { label: "Tipe", keys: ["dsk_tipe", "tipe", "type"] },
            { label: "Nilai", keys: ["dsk_nilai", "nilai", "value"], format: "number", align: "right" },
            { label: "Status", keys: ["dsk_status", "status"], format: "status" },
          ],
        },
      ]}
    />
  );
}
