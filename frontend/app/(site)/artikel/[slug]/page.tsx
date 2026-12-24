import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import ArticleComments from "@/components/articles/ArticleComments";
import ArticleDetail, { type CategoryCount } from "@/components/articles/ArticleDetail";
import { PlayfulPageCta } from "@/components/playful/PageChrome";
import { ApiError, commentsApi, postsApi, safe, type Post } from "@/lib/api";
import { postToArticle, sampleArticles, sampleBySlug } from "@/lib/articles";
import { getI18n } from "@/lib/locale";
import { site } from "@/lib/site";

// Artikel dari database lebih dulu (fallback ke locale "id" jika terjemahan "en" belum ada).
async function loadPost(slug: string, locale: string): Promise<Post | null> {
  try {
    return await postsApi.get(slug, locale);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404 && locale !== "id") {
      try {
        return await postsApi.get(slug, "id");
      } catch (fallbackErr) {
        if (fallbackErr instanceof ApiError && fallbackErr.status !== 404) console.error("[api]", fallbackErr);
        return null;
      }
    }
    if (err instanceof ApiError && err.status !== 404) console.error("[api]", err);
    return null;
  }
}

function htmlToShareText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<\/(p|h[1-6]|div|blockquote)>/gi, "\n\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function generateMetadata({ params }: PageProps<"/artikel/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale } = await getI18n();
  const post = await loadPost(slug, locale);
  const sample = post ? undefined : sampleBySlug(slug);
  const item = post ?? sample;
  if (!item) return {};

  const rawCover = post?.cover_url || sample?.poster.src;
  const coverImage = rawCover ? new URL(rawCover, site.url).toString() : undefined;
  const pageUrl = new URL(`/artikel/${slug}`, site.url).toString();
  return {
    title: item.title,
    description: item.excerpt,
    openGraph: {
      title: item.title,
      description: item.excerpt,
      url: pageUrl,
      siteName: site.name,
      type: "article",
      images: coverImage
        ? [{ url: coverImage, secureUrl: coverImage, width: 1200, height: 630, alt: item.title }]
        : undefined,
    },
    twitter: {
      card: coverImage ? "summary_large_image" : "summary",
      title: item.title,
      description: item.excerpt,
      images: coverImage ? [coverImage] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: PageProps<"/artikel/[slug]">) {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const post = await loadPost(slug, locale);
  const sample = post ? undefined : sampleBySlug(slug);
  if (!post && !sample) notFound();

  const emptyList = { data: [], page: 1, limit: 50, total: 0 };
  const [initialList, commentsRes] = await Promise.all([
    safe(postsApi.list(locale, 1, 50), emptyList),
    safe(commentsApi.list(slug), { data: [], total: 0 }),
  ]);

  const list =
    initialList.data.length === 0 && locale !== "id"
      ? await safe(postsApi.list("id", 1, 50), emptyList)
      : initialList;

  const allArticles = list.data.length > 0 ? list.data.map(postToArticle) : sampleArticles;
  const recent = allArticles.filter((a) => !a.href.endsWith(`/${slug}`)).slice(0, 3);

  const countMap = new Map<string, number>();
  for (const item of allArticles) {
    if (!item.category) continue;
    countMap.set(item.category, (countMap.get(item.category) ?? 0) + 1);
  }
  const categories: CategoryCount[] = [...countMap.entries()].map(([name, count]) => ({ name, count }));

  const title = post ? post.title : sample!.title;
  const excerpt = post ? post.excerpt : sample!.excerpt;
  const category = post ? post.category : sample!.category;
  const date = post ? post.published_at : sample!.date;
  const updatedAt = post ? (post.updated_at ?? post.published_at) : sample!.date;
  const shareBody = post
    ? htmlToShareText(post.content)
    : sample!.body.map((lines) => lines.join("\n")).join("\n\n");

  const cover = post ? (
    post.cover_url ? (
      <Image src={post.cover_url} alt="" width={1000} height={1250} unoptimized priority className="h-auto w-full" />
    ) : null
  ) : (
    <Image src={sample!.poster} alt={title} priority sizes="(min-width: 1024px) 760px, 100vw" className="h-auto w-full" />
  );

  return (
    <div className="article-detail-wrap">
      <ArticleDetail
        slug={slug}
        title={title}
        excerpt={excerpt}
        shareBody={shareBody}
        category={category}
        date={date}
        updatedAt={updatedAt}
        views={post?.views ?? 0}
        commentsCount={commentsRes.total}
        trackView={Boolean(post)}
        postLocale={post?.locale ?? locale}
        locale={locale}
        cover={cover}
        coverUrl={post?.cover_url || sample?.poster.src || ""}
        recent={recent}
        categories={categories}
        totalArticles={allArticles.length}
        labels={{
          articlesTitle: t.articles.title,
          recent: t.articles.recent,
          search: t.articles.search,
          all: t.articles.all,
          detail: t.articles.detail,
        }}
        commentsSlot={
          <ArticleComments
            slug={slug}
            locale={locale}
            initialComments={commentsRes.data}
            copy={t.articles.comments}
          />
        }
      >
        {post ? (
          // Isi HTML sudah disanitasi ketat di backend (handlers/sanitize.go) sebelum disimpan ke database.
          <div className="tiptap-content max-w-none" dangerouslySetInnerHTML={{ __html: post.content }} />
        ) : (
          sample!.body.map((lines, i) => (
            <p key={i}>
              {lines.map((line, j) => (
                <span key={j} className="block">
                  {line}
                </span>
              ))}
            </p>
          ))
        )}
      </ArticleDetail>
      <PlayfulPageCta locale={locale} />
    </div>
  );
}
