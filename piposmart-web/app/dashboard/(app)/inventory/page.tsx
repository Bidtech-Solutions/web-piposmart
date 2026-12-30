import type { Metadata } from "next";

import OperationalListClient from "@/components/dashboard/OperationalListClient";

export const metadata: Metadata = { title: "Inventory" };

export default function DashboardInventoryPage() {
  return (
    <OperationalListClient
      title="Inventory & Stok Bahan"
      description="Pantau ketersediaan stok bahan laundry (deterjen, parfum, plastik, dll.) dan riwayat pergerakan stok."
      tabs={[
        {
          id: "items",
          label: "Daftar Barang",
          endpoint: "inventory/items",
          columns: [
            { label: "Nama Barang", keys: ["name", "nama", "inv_nama"] },
            { label: "Kategori", keys: ["category_name", "kategori_nama"] },
            { label: "Stok Saat Ini", keys: ["stock", "current_stock", "stok"], format: "number", align: "right" },
            { label: "Satuan", keys: ["unit_name", "unit", "satuan"] },
            { label: "Stok Minimum", keys: ["min_stock", "stok_min"], format: "number", align: "right" },
          ],
          emptyText: "Belum ada barang inventory di outlet ini.",
        },
        {
          id: "movements",
          label: "Riwayat Pergerakan",
          endpoint: "inventory/movements?page=1&limit=50",
          columns: [
            { label: "Barang", keys: ["item_name", "nama_barang"] },
            { label: "Jenis", keys: ["type", "movement_type", "jenis"] },
            { label: "Jumlah", keys: ["quantity", "qty", "delta"], format: "number", align: "right" },
            { label: "Catatan", keys: ["note", "notes", "keterangan"] },
            { label: "Tanggal", keys: ["created_at", "tanggal"], format: "date" },
          ],
        },
        {
          id: "categories",
          label: "Kategori",
          endpoint: "inventory/categories",
          columns: [{ label: "Nama Kategori", keys: ["name", "nama"] }],
        },
      ]}
    />
  );
}
