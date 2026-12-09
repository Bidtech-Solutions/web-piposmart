"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import type { ArticleItem } from "@/lib/articles";

type Labels = { search: string; all: string; readMore: string; loadMore: string; empty: string };

const PAGE_SIZE = 9;

function formatDate(iso: string | null, locale: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function Card({ item, locale, readMore }: { item: ArticleItem; locale: string; readMore: string }) {
  const link = "mt-3 inline-block text-sm font-semibold text-brand hover:underline";
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-md">
      <div className="relative aspect-[16/9] bg-gray-100">
        {item.image &&
          (typeof item.image === "string" ? (
            <Image src={item.image} alt="" fill unoptimized sizes="(min-width: 1024px) 360px, 90vw" className="object-cover" />
          ) : (
            <Image src={item.image} alt="" sizes="(min-width: 1024px) 360px, 90vw" className="h-full w-full object-cover" />
          ))}
      </div>
      <div className="flex flex-1 flex-col p-5">
        {item.date && <p className="text-xs text-gray-500">{formatDate(item.date, locale)}</p>}
        <h3 className="mt-1 text-lg font-bold leading-snug text-gray-900">{item.title}</h3>
        {item.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-600">{item.excerpt}</p>}
        {item.external ? (
          <a href={item.href} target="_blank" rel="noopener noreferrer" className={link}>
            {readMore}
          </a>
        ) : (
          <Link href={item.href} className={link}>
            {readMore}
          </Link>
        )}
      </div>
    </article>
  );
}

/** Pencarian, tab kategori, dan "Muat lebih banyak" di sisi klien; datanya sudah digabung di server. */
export default function ArticleBrowser({
  items,
  locale,
  labels,
  initialQuery = "",
  initialCategory = "",
}: {
  items: ArticleItem[];
  locale: string;
  labels: Labels;
  initialQuery?: string;
  initialCategory?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const categories = useMemo(() => [...new Set(items.map((i) => i.category).filter(Boolean))], [items]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => (!category || i.category === category) && (!q || `${i.title} ${i.excerpt}`.toLowerCase().includes(q)));
  }, [items, query, category]);

  const tab = (active: boolean) =>
    `rounded-md px-4 py-1.5 text-sm font-medium transition ${active ? "bg-brand text-white" : "text-gray-600 hover:bg-gray-100"}`;

  return (
    <>
      <div className="bg-brand px-4 pb-10 pt-8">
      <div className="mx-auto max-w-[760px]">
        <label className="flex items-center gap-3 rounded-lg bg-white px-4 py-3 shadow-sm ring-1 ring-black/10 focus-within:ring-2 focus-within:ring-white">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-gray-400">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE_SIZE);
            }}
            placeholder={labels.search}
            aria-label={labels.search}
            className="w-full bg-transparent text-gray-800 outline-none placeholder:text-gray-400"
          />
        </label>
      </div>
      </div>

      <div className="mx-auto max-w-site px-4 pb-16 pt-10">
        {categories.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2" role="tablist">
            {["", ...categories].map((c) => (
              <button
                key={c || "all"}
                type="button"
                role="tab"
                aria-selected={category === c}
                onClick={() => {
                  setCategory(c);
                  setVisible(PAGE_SIZE);
                }}
                className={tab(category === c)}
              >
                {c || labels.all}
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <p className="mt-10 text-center text-gray-500">{labels.empty}</p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.slice(0, visible).map((item) => (
              <Card key={item.id} item={item} locale={locale} readMore={labels.readMore} />
            ))}
          </div>
        )}

        {visible < filtered.length && (
          <div className="mt-10 text-center">
            <button type="button" onClick={() => setVisible((v) => v + PAGE_SIZE)} className="rounded-md bg-brand px-7 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark">
              {labels.loadMore}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
