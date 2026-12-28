import type { Metadata } from "next";

import DevicesManager from "@/components/admin/DevicesManager";
import { requireAdminPermission } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Daftar Perangkat",
};

export default async function AdminDevicesPage() {
  await requireAdminPermission("perangkat");
  return <DevicesManager />;
}
