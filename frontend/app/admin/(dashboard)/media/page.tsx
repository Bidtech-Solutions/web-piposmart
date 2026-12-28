import type { Metadata } from "next";

import MediaManager from "@/components/admin/MediaManager";
import { requireAdminPermission } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Galeri Media",
};

export default async function AdminMediaPage() {
  await requireAdminPermission("media");
  return <MediaManager canDelete />;
}
