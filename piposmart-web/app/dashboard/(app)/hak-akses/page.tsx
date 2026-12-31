import type { Metadata } from "next";

import RolesAccessClient from "@/components/dashboard/operational/RolesAccessClient";

export const metadata: Metadata = { title: "Hak Akses & Role" };

export default function DashboardHakAksesPage() {
  return <RolesAccessClient />;
}
