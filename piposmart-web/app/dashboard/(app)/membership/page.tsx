import type { Metadata } from "next";

import MembershipClient from "@/components/dashboard/MembershipClient";

export const metadata: Metadata = { title: "Berlangganan & Saldo" };

export default function DashboardMembershipPage() {
  return <MembershipClient />;
}
