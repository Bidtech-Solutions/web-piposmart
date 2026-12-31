import type { Metadata } from "next";

import ExpensesOperationalClient from "@/components/dashboard/operational/ExpensesOperationalClient";

export const metadata: Metadata = { title: "Catatan Pengeluaran" };

export default function DashboardPengeluaranPage() {
  return <ExpensesOperationalClient />;
}
