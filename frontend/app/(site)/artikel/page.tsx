import type { Metadata } from "next";

import ArticleBrowser from "@/components/articles/ArticleBrowser";
import ArticleHero from "@/components/articles/ArticleHero";
import { postToArticle, sampleArticles } from "@/lib/articles";
import { postsApi, safe } from "@/lib/api";
import { getI18n } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.articles.title, description: t.articles.heroSubtitle };
}

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const [sp, { locale, t }] = await Promise.all([searchParams, getI18n()]);
  const emptyList = { data: [], page: 1, limit: 50, total: 0 };

  let posts = await safe(postsApi.list(locale, 1, 50), emptyList);
  if (posts.data.length === 0 && locale !== "id") {
    posts = await safe(postsApi.list("id", 1, 50), emptyList);
  }

  // Gunakan artikel dari database; fallback ke sampleArticles hanya saat database kosong / API tidak tersedia.
  const items = posts.data.length > 0 ? posts.data.map(postToArticle) : sampleArticles;

  const a = t.articles;
  return (
    <div className="bg-background">
      <ArticleHero title={a.heroTitle} subtitle={a.heroSubtitle} />
      <ArticleBrowser
        items={items}
        locale={locale}
        initialQuery={sp.q ?? ""}
        initialCategory={sp.category ?? ""}
        labels={{ search: a.search, all: a.all, readMore: t.home.readMore, loadMore: a.loadMore, empty: a.noResults }}
      />
    </div>
  );
}
