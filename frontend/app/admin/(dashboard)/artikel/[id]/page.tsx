import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import ArticleEditorForm from "@/components/admin/ArticleEditorForm";
import { adminBackendFetch, getAdminSession, hasPermission } from "@/lib/adminAuth";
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
  if (!hasPermission(session.user, "artikel") && !hasPermission(session.user, "promo")) {
    redirect("/admin");
  }

  const post = await adminBackendFetch<Post>(`/api/v1/admin/posts/${id}`, session.token);
  if (!post) notFound();
  if (!hasPermission(session.user, post.type === "promo" ? "promo" : "artikel")) {
    redirect("/admin");
  }

  return <ArticleEditorForm initial={post} />;
}
