import type { Metadata } from "next";

import RingkasanReportClient from "@/components/dashboard/reports/RingkasanReportClient";

export const metadata: Metadata = { title: "Ringkasan" };

export default function DashboardRingkasanPage() {
  return <RingkasanReportClient />;
}
