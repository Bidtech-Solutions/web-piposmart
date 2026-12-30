import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";

import ArticleEditorForm from "@/components/ArticleEditorForm";
import { cmsApi } from "@/lib/api";

export default function PostEditorPage({ kind = "article" }: { kind?: "article" | "promo" }) {
  const { id } = useParams();
  const isNew = !id;
  const postId = id ? Number(id) : NaN;
  const backHref = kind === "promo" ? "/promo" : "/artikel";

  const { data, isLoading, error } = useQuery({
    queryKey: ["cms", "post", postId],
    queryFn: () => cmsApi.getPost(postId),
    enabled: !isNew && Number.isFinite(postId) && postId > 0,
  });

  if (isNew) {
    return <ArticleEditorForm kind={kind} />;
  }

  if (!Number.isFinite(postId) || postId <= 0) {
    return (
      <div className="p-8 text-center text-sm text-gray-600">
        ID konten tidak valid.{" "}
        <Link to={backHref} className="font-semibold text-brand hover:underline">
          Kembali
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-gray-500">Memuat editor...</div>;
  }

  if (error || !data) {
    return (
      <div className="p-10 text-center text-sm text-red-600">
        {error instanceof Error ? error.message : "Konten tidak ditemukan."}{" "}
        <Link to={backHref} className="font-semibold text-brand hover:underline">
          Kembali ke daftar
        </Link>
      </div>
    );
  }

  return <ArticleEditorForm key={data.id} initial={data} kind={kind} />;
}
