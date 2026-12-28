import type { Metadata } from "next";

import ArticleEditorForm from "@/components/admin/ArticleEditorForm";
import { requireAdminPermission } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Buat Promo Baru",
};

export default async function NewPromoPage() {
  await requireAdminPermission("promo");
  return <ArticleEditorForm kind="promo" />;
}
