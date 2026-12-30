"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type PlayfulArticleCard = {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  filterKey: "artikel" | "promo" | "bundle";
  image: string;
  href: string;
  external?: boolean;
};

const CHIPS = [
  { key: "semua", label: "Semua" },
  { key: "artikel", label: "Artikel" },
  { key: "promo", label: "Promo" },
  { key: "bundle", label: "Bundle Perangkat" },
];

export default function ArticleExplorer({
  items,
  initialQuery = "",
  initialCategory = "",
}: {
  items: PlayfulArticleCard[];
  initialQuery?: string;
  initialCategory?: string;
}) {
  const normalizeInitialCat = (raw: string): string => {
    const low = raw.trim().toLowerCase();
    if (!low) return "semua";
    if (low.includes("promo")) return "promo";
    if (low.includes("bundle") || low.includes("perangkat") || low.includes("device")) return "bundle";
    if (low.includes("artikel") || low.includes("article")) return "artikel";
    return "semua";
  };

  const [query, setQuery] = useState(initialQuery);
  const [cat, setCat] = useState(() => normalizeInitialCat(initialCategory));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const catMatch = cat === "semua" || item.filterKey === cat;
      const searchMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [items, cat, query]);

  return (
    <section className="page-sec" data-reveal>
      <h2>Semua artikel, promo, dan bundle</h2>

      <div className="art-tools">
        <label className="art-search">
          <span className="sr" hidden>
            Cari artikel
          </span>
          <input
            id="art-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari artikel, promo, atau bundle"
            autoComplete="off"
          />
        </label>

        <div className="art-chips" role="group" aria-label="Kategori artikel">
          {CHIPS.map((c) => (
            <button
              key={c.key}
              type="button"
              className={`art-chip${cat === c.key ? " on" : ""}`}
              onClick={() => setCat(c.key)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="art-grid" style={{ textAlign: "left" }}>
        {filtered.map((item) => {
          const inner = (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.image} alt={item.title} loading="lazy" />
              <span className="art-body">
                <span className="art-cat">{item.category}</span>
                <h3>{item.title}</h3>
                <p>{item.excerpt}</p>
                <span className="art-more">Baca artikelnya</span>
              </span>
            </>
          );

          return item.external ? (
            <a
              key={item.id}
              className="art-card"
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {inner}
            </a>
          ) : (
            <Link key={item.id} className="art-card" href={item.href}>
              {inner}
            </Link>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="art-kosong tampil">
          Belum ada artikel yang cocok. Coba kata kunci atau kategori lain.
        </p>
      )}

      <p className="page-note">
        Daftar ini berisi artikel, promo, dan bundle resmi dari Piposmart.
      </p>
    </section>
  );
}
