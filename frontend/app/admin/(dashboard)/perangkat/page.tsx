import type { Metadata } from "next";

import DevicesManager from "@/components/admin/DevicesManager";

export const metadata: Metadata = {
  title: "Daftar Perangkat",
};

export default function AdminDevicesPage() {
  return <DevicesManager />;
}
