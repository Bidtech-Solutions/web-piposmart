import type { Metadata } from "next";
import { redirect } from "next/navigation";

import CommentsManager from "@/components/admin/CommentsManager";
import { getAdminSession } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Komentar",
};

export default async function AdminCommentsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return <CommentsManager />;
}
