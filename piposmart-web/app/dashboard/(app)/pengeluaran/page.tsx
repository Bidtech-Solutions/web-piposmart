import type { Metadata } from "next";

import OperationalListClient from "@/components/dashboard/OperationalListClient";

export const metadata: Metadata = { title: "Pengeluaran" };

export default function DashboardPengeluaranPage() {
  return (
    <OperationalListClient
      title="Pengeluaran Operasional"
      description="Catatan biaya operasional outlet (deterjen, listrik, gaji, dll.) dan daftar kategori."
      tabs={[
        {
          id: "expenses",
          label: "Daftar Pengeluaran",
          endpoint: "expenses?page=1&limit=100",
          columns: [
            { label: "Keterangan", keys: ["exp_keterangan", "keterangan", "nama", "title"] },
            { label: "Kategori", keys: ["kategori_nama", "category_name", "kexp_nama"] },
            { label: "Nominal", keys: ["exp_nominal", "nominal", "amount", "total"], format: "rupiah", align: "right" },
            { label: "Tanggal", keys: ["exp_tanggal", "tanggal", "created_at"], format: "date" },
          ],
          emptyText: "Belum ada catatan pengeluaran di outlet ini.",
        },
        {
          id: "categories",
          label: "Kategori Pengeluaran",
          endpoint: "expenses/categories",
          columns: [
            { label: "Nama Kategori", keys: ["kexp_nama", "nama", "name"] },
            { label: "Status", keys: ["kexp_status", "status"], format: "status" },
          ],
        },
      ]}
    />
  );
}
