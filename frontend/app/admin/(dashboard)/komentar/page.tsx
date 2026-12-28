import type { Metadata } from "next";

import CommentsManager from "@/components/admin/CommentsManager";
import { requireAdminPermission } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Komentar",
};

export default async function AdminCommentsPage() {
  await requireAdminPermission("komentar");
  return <CommentsManager />;
}
