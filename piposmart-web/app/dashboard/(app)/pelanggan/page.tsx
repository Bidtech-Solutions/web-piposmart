import type { Metadata } from "next";

import OperationalListClient from "@/components/dashboard/OperationalListClient";

export const metadata: Metadata = { title: "Pelanggan" };

export default function DashboardPelangganPage() {
  return (
    <OperationalListClient
      title="Data Pelanggan"
      description="Database pelanggan outlet aktif beserta nomor WhatsApp, alamat, dan saldo deposit."
      tabs={[
        {
          id: "pelanggan",
          label: "Daftar Pelanggan",
          endpoint: "pelanggan?page=1&limit=100",
          columns: [
            { label: "Nama Pelanggan", keys: ["pl_nama", "nama", "name"] },
            { label: "No. HP / WhatsApp", keys: ["pl_nohp", "no_hp", "phone"] },
            { label: "Alamat", keys: ["pl_alamat", "alamat", "address"] },
            { label: "Saldo Deposit", keys: ["deposit_balance", "saldo_deposit", "pl_deposit"], format: "rupiah", align: "right" },
            { label: "Terdaftar", keys: ["created_at", "pl_created_at"], format: "date" },
          ],
          emptyText: "Belum ada pelanggan terdaftar di outlet ini.",
        },
      ]}
    />
  );
}
