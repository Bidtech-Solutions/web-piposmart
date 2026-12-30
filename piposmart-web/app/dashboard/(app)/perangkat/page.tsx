import type { Metadata } from "next";

import SessionsClient from "@/components/dashboard/SessionsClient";

export const metadata: Metadata = { title: "Perangkat & Sesi Aktif" };

export default function DashboardSessionsPage() {
  return <SessionsClient />;
}
