import type { Metadata } from "next";

import ArticleEditorForm from "@/components/admin/ArticleEditorForm";

export const metadata: Metadata = {
  title: "Buat Promo Baru",
};

export default function NewPromoPage() {
  return <ArticleEditorForm kind="promo" />;
}
