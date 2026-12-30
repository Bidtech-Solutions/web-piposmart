import type { Metadata } from "next";

import DashboardOverviewClient from "@/components/dashboard/DashboardOverviewClient";

export const metadata: Metadata = {
  title: "Beranda",
};

export default function DashboardHomePage() {
  return <DashboardOverviewClient />;
}
