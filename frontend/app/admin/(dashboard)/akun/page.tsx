import type { Metadata } from "next";

import UsersManager from "@/components/admin/UsersManager";
import { adminBackendFetch, requireMasterSession } from "@/lib/adminAuth";
import type { AdminUserItem } from "@/lib/adminClient";

export const metadata: Metadata = {
  title: "Kelola Akun",
};

export default async function AdminUsersPage() {
  const session = await requireMasterSession();
  const res = await adminBackendFetch<{ data: AdminUserItem[]; total: number }>("/api/v1/admin/users", session.token);

  return <UsersManager currentUserId={session.user.id} initialUsers={res?.data ?? []} />;
}
