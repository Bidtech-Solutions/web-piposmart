import type { Metadata } from "next";

import InventoryOperationalClient from "@/components/dashboard/operational/InventoryOperationalClient";

export const metadata: Metadata = { title: "Stok Bahan" };

export default function DashboardInventoryPage() {
  return <InventoryOperationalClient />;
}
