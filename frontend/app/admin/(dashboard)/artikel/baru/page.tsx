import type { Metadata } from "next";

import ArticleEditorForm from "@/components/admin/ArticleEditorForm";
import { requireAdminPermission } from "@/lib/adminAuth";

export const metadata: Metadata = {
  title: "Tulis Artikel Baru",
};

export default async function NewArticlePage() {
  await requireAdminPermission("artikel");
  return <ArticleEditorForm />;
}
