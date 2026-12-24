import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Calendar, Eye, MessageSquare, Tag } from "lucide-react";

import type { Dictionary } from "@/i18n";
import type { ArticleItem } from "@/lib/articles";
import { routes } from "@/lib/nav";
import ArticleMetaActions from "./ArticleMetaActions";
import ArticleSearchWidget from "./ArticleSearchWidget";

function formatDate(iso: string | null, locale: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export type CategoryCount = { name: string; count: number };

type Props = {
  slug: string;
  title: string;
  excerpt?: string;
  shareBody?: string;
  category?: string;
  date: string | null;
  updatedAt?: string | null;
  views: number;
  commentsCount: number;
  trackView: boolean;
  postLocale?: string;
  locale: string;
  cover: ReactNode;
  coverUrl?: string;
  children: ReactNode;
  commentsSlot?: ReactNode;
  recent: ArticleItem[];
  categories: CategoryCount[];
  totalArticles: number;
  labels: {
    articlesTitle: string;
    recent: string;
    search: string;
    all: string;
    detail: Dictionary["articles"]["detail"];
  };
};

/**
 * Halaman detail artikel bergaya editorial modern:
 * - Kiri: badge kategori, judul + excerpt, meta bar (tanggal ditambahkan, jumlah dibaca, Bagikan),
 *   cover, isi artikel, footer komentar/tanggal, dan kartu komentar.
 * - Kanan: Search Ctrl+K, Recent Post kompak, dan Kategori Artikel.
 */
export default function ArticleDetail({
  slug,
  title,
  excerpt,
  shareBody,
  category,
  date,
  updatedAt,
  views,
  commentsCount,
  trackView,
  postLocale,
  locale,
  cover,
  coverUrl,
  children,
  commentsSlot,
  recent,
  categories,
  totalArticles,
  labels,
}: Props) {
  const d = labels.detail;

  return (
    <div className="mx-auto grid max-w-site gap-10 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-12 lg:py-12">
      {/* Kolom Kiri: Artikel Utama */}
      <article className="min-w-0">
        {/* Badge Kategori */}
        {category && (
          <div>
            <Link
              href={`${routes.articles}?category=${encodeURIComponent(category)}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-100 bg-red-50 px-3 py-1 text-xs font-semibold text-brand transition hover:bg-red-100"
            >
              <Tag className="h-3 w-3" />
              {category}
            </Link>
          </div>
        )}

        {/* Judul & Subjudul */}
        <h1 className="mt-3 font-heading text-[30px] font-bold leading-tight tracking-tight text-gray-950 sm:text-[38px]">
          {title}
        </h1>
        {excerpt && <p className="mt-2.5 text-base leading-relaxed text-gray-600 sm:text-lg">{excerpt}</p>}

        {/* Meta Bar: Tanggal ditambahkan, Berapa kali dibaca, & Tombol Bagikan */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-600">
            {date && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                {formatDate(date, locale)}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-gray-400" />
              {d.views.replace("{count}", views.toLocaleString(locale === "en" ? "en-US" : "id-ID"))}
            </span>
          </div>

          <ArticleMetaActions
            slug={slug}
            locale={postLocale ?? locale}
            title={title}
            excerpt={excerpt}
            shareBody={shareBody}
            coverUrl={coverUrl}
            trackView={trackView}
            labels={{ share: d.share, copied: d.copied }}
          />
        </div>

        {/* Gambar Utama / Poster */}
        {cover && <div className="mt-6 overflow-hidden rounded-2xl shadow-sm ring-1 ring-black/5">{cover}</div>}

        {/* Isi Artikel */}
        <div className="mt-7 space-y-5 text-base leading-relaxed text-gray-800">{children}</div>

        {/* Bar Statistik Bawah */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-4 text-xs text-gray-500">
          <a href="#leave-reply-heading" className="inline-flex items-center gap-1.5 hover:text-brand">
            <MessageSquare className="h-4 w-4 text-gray-400" />
            {d.commentsCount.replace("{count}", String(commentsCount))}
          </a>
          {(updatedAt || date) && (
            <span>
              {d.updatedAt} {formatDate(updatedAt ?? date, locale)}
            </span>
          )}
        </div>

        {commentsSlot}
      </article>

      {/* Sidebar Kanan */}
      <aside className="space-y-6">
        <div className="space-y-6 lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)]">
          {/* 1. Kotak Pencarian Ctrl + K */}
          <ArticleSearchWidget placeholder={labels.search} />

          {/* 2. Kartu Recent Post Kompak */}
          <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="border-l-[3px] border-brand pl-2.5 font-heading text-sm font-bold text-gray-900">
                {labels.recent}
              </h2>
              <Link
                href={routes.articles}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                {d.viewAll}
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              </Link>
            </div>

            <ul className="mt-4 space-y-3.5">
              {recent.map((item) => (
                <li key={item.id}>
                  <Link href={item.href} className="group flex items-center gap-3">
                    {item.image && (
                      <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        {typeof item.image === "string" ? (
                          <Image src={item.image} alt="" fill unoptimized sizes="80px" className="object-cover transition-transform duration-300 group-hover:scale-105" />
                        ) : (
                          <Image src={item.image} alt="" sizes="80px" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 text-xs font-bold leading-snug text-gray-900 group-hover:text-brand">
                        {item.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-gray-500">
                        {item.category && (
                          <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                            {item.category}
                          </span>
                        )}
                        {item.date && <span>{formatDate(item.date, locale)}</span>}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Kartu Kategori Artikel */}
          <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
            <h2 className="border-l-[3px] border-brand pl-2.5 font-heading text-sm font-bold text-gray-900">
              {d.categoriesTitle}
            </h2>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <Link
                href={routes.articles}
                className={`rounded-full px-3 py-1.5 font-semibold transition ${
                  !category
                    ? "bg-brand text-white"
                    : "border border-gray-200 bg-white text-gray-700 hover:border-brand hover:text-brand"
                }`}
              >
                {labels.all} ({totalArticles})
              </Link>
              {categories.map((cat) => {
                const active = category === cat.name;
                return (
                  <Link
                    key={cat.name}
                    href={`${routes.articles}?category=${encodeURIComponent(cat.name)}`}
                    className={`rounded-full px-3 py-1.5 font-medium transition ${
                      active
                        ? "bg-brand font-semibold text-white"
                        : "border border-gray-200 bg-white text-gray-700 hover:border-brand hover:text-brand"
                    }`}
                  >
                    {cat.name} ({cat.count})
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
