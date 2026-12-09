import type { Metadata } from "next";

import ArticleEditorForm from "@/components/admin/ArticleEditorForm";

export const metadata: Metadata = {
  title: "Tulis Artikel Baru",
};

export default function NewArticlePage() {
  return <ArticleEditorForm />;
}
