import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ApiError, postsApi } from "@/lib/api";
import { getI18n } from "@/lib/locale";

async function load(slug: string, locale: string) {
  try {
    return await postsApi.get(slug, locale);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
}

export async function generateMetadata({ params }: PageProps<"/artikel/[slug]">): Promise<Metadata> {
  const { locale } = await getI18n();
  const post = await load((await params).slug, locale);
  return { title: post.title, description: post.excerpt };
}

export default async function ArticlePage({ params }: PageProps<"/artikel/[slug]">) {
  const { locale, t } = await getI18n();
  const post = await load((await params).slug, locale);

  return (
    <article className="mx-auto max-w-3xl px-4 py-16">
      <Link href="/artikel" className="text-sm text-brand">
        ← {t.articles.back}
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{post.title}</h1>
      {/* Content is HTML authored by admins via the API. Sanitize on the backend before
          opening content editing to untrusted users. */}
      <div className="prose mt-8 max-w-none" dangerouslySetInnerHTML={{ __html: post.content }} />
    </article>
  );
}
