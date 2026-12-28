import type { Metadata } from "next";
import { redirect } from "next/navigation";

import SettingsPanel from "@/components/admin/SettingsPanel";
import { getAdminSession } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Pengaturan",
};

export default async function AdminSettingsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  return <SettingsPanel user={session.user} />;
}
