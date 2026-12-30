import type { Metadata } from "next";

import OutletsClient from "@/components/dashboard/OutletsClient";

export const metadata: Metadata = { title: "Outlet" };

export default function DashboardOutletPage() {
  return <OutletsClient />;
}
