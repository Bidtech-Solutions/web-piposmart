import type { Metadata } from "next";

import InquiriesManager from "@/components/admin/InquiriesManager";
import { requireAdminPermission } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Pesan Kemitraan",
};

export default async function AdminInquiriesPage() {
  await requireAdminPermission("pesan");
  return <InquiriesManager canDelete />;
}
