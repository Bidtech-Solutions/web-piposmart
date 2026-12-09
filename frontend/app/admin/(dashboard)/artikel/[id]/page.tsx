import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import ArticleEditorForm from "@/components/admin/ArticleEditorForm";
import { adminBackendFetch, getAdminSession } from "@/lib/adminAuth";
import type { Post } from "@/lib/api";

export const metadata: Metadata = {
  title: "Edit Artikel",
};

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const post = await adminBackendFetch<Post>(`/api/v1/admin/posts/${id}`, session.token);
  if (!post) notFound();

  return <ArticleEditorForm initial={post} />;
}
