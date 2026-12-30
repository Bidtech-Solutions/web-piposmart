import type { Metadata } from "next";

import OperationalListClient from "@/components/dashboard/OperationalListClient";

export const metadata: Metadata = { title: "Karyawan & Role" };

export default function DashboardKaryawanPage() {
  return (
    <OperationalListClient
      title="Karyawan & Hak Akses Role"
      description="Daftar karyawan outlet, tipe akun (reguler / add-on), serta daftar role akses yang berlaku di APK & Web."
      tabs={[
        {
          id: "employees",
          label: "Daftar Karyawan",
          endpoint: "employees",
          columns: [
            { label: "Nama Karyawan", keys: ["pg_nama", "nama", "name"] },
            { label: "Email", keys: ["pg_email", "email"] },
            { label: "No. HP", keys: ["pg_nohp", "no_hp", "phone"] },
            { label: "Tipe", keys: ["pg_type", "type"] },
            { label: "Status", keys: ["pg_status", "status"], format: "status" },
          ],
          emptyText: "Belum ada karyawan terdaftar di outlet ini.",
        },
        {
          id: "roles",
          label: "Role & Hak Akses",
          endpoint: "roles",
          columns: [
            { label: "ID Role", keys: ["rl_id", "id"] },
            { label: "Nama Role", keys: ["rl_nama", "nama", "name"] },
          ],
        },
      ]}
    />
  );
}
