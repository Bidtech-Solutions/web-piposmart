import type { Metadata } from "next";

import ServicesCatalogClient from "@/components/dashboard/operational/ServicesCatalogClient";

export const metadata: Metadata = { title: "Layanan & Harga" };

export default function DashboardLayananPage() {
  return <ServicesCatalogClient />;
}
