import type { Metadata } from "next";

import PostCard from "@/components/PostCard";
import { postsApi, safe } from "@/lib/api";
import { getI18n } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.articles.title };
}

export default async function ArticlesPage({ searchParams }: PageProps<"/artikel">) {
  const { locale, t } = await getI18n();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const posts = await safe(postsApi.list(locale, page, 12), { data: [], page, limit: 12, total: 0 });

  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-3xl font-bold">{t.articles.title}</h1>
      {posts.data.length === 0 ? (
        <p className="mt-6 text-gray-500">{t.articles.empty}</p>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {posts.data.map((post) => (
            <PostCard key={post.id} post={post} readMore={t.home.readMore} />
          ))}
        </div>
      )}
    </div>
  );
}
