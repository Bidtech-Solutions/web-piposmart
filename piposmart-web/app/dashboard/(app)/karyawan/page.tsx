import type { Metadata } from "next";

import EmployeesOperationalClient from "@/components/dashboard/operational/EmployeesOperationalClient";

export const metadata: Metadata = { title: "Karyawan & Role" };

export default function DashboardKaryawanPage() {
  return <EmployeesOperationalClient />;
}
