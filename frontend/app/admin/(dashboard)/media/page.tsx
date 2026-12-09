import type { Metadata } from "next";
import { redirect } from "next/navigation";

import MediaManager from "@/components/admin/MediaManager";
import { getAdminSession } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Galeri Media",
};

export default async function AdminMediaPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return <MediaManager canDelete={session.user.role === "admin"} />;
}
