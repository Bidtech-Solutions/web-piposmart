import type { Metadata } from "next";

import ArticlesManager from "@/components/admin/ArticlesManager";
import { requireAdminPermission } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Promo",
};

export default async function AdminPromosPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    q?: string;
    promo?: string;
    notice?: string;
    published?: string;
    slug?: string;
  }>;
}) {
  await requireAdminPermission("promo");
  const sp = await searchParams;
  const initialStatus = sp.status === "published" || sp.status === "draft" ? sp.status : "";
  return (
    <ArticlesManager
      kind="promo"
      initialStatus={initialStatus}
      initialQuery={sp.q ?? ""}
      initialFeaturedOnly={sp.promo === "1" || sp.promo === "true"}
      initialNotice={sp.notice ?? ""}
      initialNoticePublished={sp.published === "1"}
      initialNoticeSlug={sp.slug ?? ""}
    />
  );
}
