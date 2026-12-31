import type { Metadata } from "next";

import InventoryOperationalClient from "@/components/dashboard/operational/InventoryOperationalClient";

export const metadata: Metadata = { title: "Inventory" };

export default function DashboardInventoryPage() {
  return <InventoryOperationalClient />;
}
