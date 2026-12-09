import type { Metadata } from "next";
import { redirect } from "next/navigation";

import InquiriesManager from "@/components/admin/InquiriesManager";
import { getAdminSession } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Pesan Kemitraan",
};

export default async function AdminInquiriesPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return <InquiriesManager canDelete={session.user.role === "admin"} />;
}
