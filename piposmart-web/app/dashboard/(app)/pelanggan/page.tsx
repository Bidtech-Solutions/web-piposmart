import type { Metadata } from "next";

import CustomersOperationalClient from "@/components/dashboard/operational/CustomersOperationalClient";

export const metadata: Metadata = { title: "Pelanggan" };

export default function DashboardPelangganPage() {
  return <CustomersOperationalClient />;
}
