import type { Metadata } from "next";

import ArticleExplorer, { type PlayfulArticleCard } from "@/components/playful/ArticleExplorer";
import { PlayfulPageCta, PlayfulPageHero } from "@/components/playful/PageChrome";
import { postsApi, safe, type Post } from "@/lib/api";

export const metadata: Metadata = {
  title: "Artikel Piposmart",
  description:
    "Tips mengelola laundry, promo yang sedang jalan, dan bundle perangkat, semua dari Piposmart.",
};

function classifyFilterKey(rawCategory: string | undefined, slug = ""): PlayfulArticleCard["filterKey"] {
  const cat = (rawCategory ?? "").toLowerCase();
  const s = slug.toLowerCase();
  if (cat.includes("bundle") || cat.includes("perangkat") || s.includes("bundle") || s.includes("jagoan")) {
    return "bundle";
  }
  if (cat.includes("promo") || s.includes("deal") || s.includes("platinum") || s.includes("1-tahun")) {
    return "promo";
  }
  return "artikel";
}

const FALLBACK_ARTICLES: PlayfulArticleCard[] = [
  {
    id: "kelola-laundry-artikel",
    title: "Kelola Laundry Tanpa Ribet, Untung Lebih Cepat",
    excerpt: "Temukan tips dan solusi praktis untuk mengubah cara kelola laundry jadi lebih simpel dan menguntungkan.",
    category: "Artikel Piposmart",
    filterKey: "artikel",
    image: "/assets/a31-tim-piposmart-di-outlet-laundry-menunjuk.webp",
    href: "/fitur",
  },
  {
    id: "basic-1-year-deal",
    title: "Basic 1 Year Deal",
    excerpt: "Paket 1 tahun Basic Rp858.000, gratis 1 bulan Basic. Mulai digitalisasi laundry dengan biaya lebih hemat.",
    category: "Promo",
    filterKey: "promo",
    image: "/assets/a28-promo-basic-1-year-deal-paket-1-tahun-b.webp",
    href: "/artikel/basic-1-year-deal",
  },
  {
    id: "basic-platinum",
    title: "Basic Platinum",
    excerpt: "Paket 1 tahun 6 bulan Basic Rp1.398.000, gratis 2 bulan Basic. Lebih lama berlangganan, lebih banyak hematnya.",
    category: "Promo",
    filterKey: "promo",
    image: "/assets/a29-promo-basic-platinum-paket-1-tahun-6-bu.webp",
    href: "/artikel/basic-platinum",
  },
  {
    id: "basic-more-time-deal",
    title: "Basic More Time Deal",
    excerpt: "Paket 2 tahun Basic Rp1.716.000, gratis 3 bulan Basic. Hemat lebih besar untuk bisnis laundry yang terus berkembang.",
    category: "Promo",
    filterKey: "promo",
    image: "/assets/a30-promo-basic-more-time-deal-paket-2-tahu.webp",
    href: "/artikel/basic-more-time-deal",
  },
  {
    id: "pos-bundle-business",
    title: "POS Bundle Business",
    excerpt: "Langganan Business sekalian POS Android dan 20 roll kertas thermal, siap dipakai di kasir.",
    category: "Bundle Perangkat",
    filterKey: "bundle",
    image: "/assets/a33-pos-android-thermal-bundle-pos-bundle-bu.webp",
    href: "/artikel/pos-bundle-business",
  },
  {
    id: "jagoan-business-hemat",
    title: "Jagoan Business Hemat",
    excerpt: "Langganan Business sekalian printer thermal dan 20 roll kertas thermal untuk operasional yang satset.",
    category: "Bundle Perangkat",
    filterKey: "bundle",
    image: "/assets/a32-printer-thermal-bundle-jagoan-business-d.webp",
    href: "/artikel/jagoan-business-hemat",
  },
  {
    id: "paket-jagoan-pro",
    title: "Paket Jagoan Pro",
    excerpt: "Langganan Pro sekalian printer thermal dan 20 roll kertas thermal untuk laundry yang terus bertumbuh.",
    category: "Bundle Perangkat",
    filterKey: "bundle",
    image: "/assets/a34-printer-thermal-bundle-starter-pro-dari.webp",
    href: "/artikel/paket-jagoan-pro",
  },
  {
    id: "pos-bundle-pro",
    title: "POS Bundle Pro",
    excerpt: "Langganan Pro sekalian POS Android dan 20 roll kertas thermal, kasir dan laporan dalam satu perangkat.",
    category: "Bundle Perangkat",
    filterKey: "bundle",
    image: "/assets/a35-pos-android-thermal-bundle-pos-bundle-pr.webp",
    href: "/artikel/pos-bundle-pro",
  },
];

function mapPostToCard(post: Post, idx: number): PlayfulArticleCard {
  const filterKey = classifyFilterKey(post.category, post.slug);
  const fallbackImg = FALLBACK_ARTICLES[idx % FALLBACK_ARTICLES.length].image;
  return {
    id: `post-${post.id}`,
    title: post.title,
    excerpt: post.excerpt || "",
    category: post.category || (filterKey === "promo" ? "Promo" : filterKey === "bundle" ? "Bundle Perangkat" : "Artikel Piposmart"),
    filterKey,
    image: post.cover_url || fallbackImg,
    href: `/artikel/${post.slug}`,
  };
}

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; cat?: string }>;
}) {
  const [sp, posts] = await Promise.all([
    searchParams,
    safe(postsApi.list(1, 50, false, "article"), null),
  ]);

  const items: PlayfulArticleCard[] = posts
    ? posts.data.map(mapPostToCard)
    : FALLBACK_ARTICLES;

  return (
    <div>
      <PlayfulPageHero
        title="Artikel buat juragan laundry"
        subtitle="Tips mengelola laundry, promo yang sedang jalan, dan bundle perangkat, semua dari Piposmart."
      />

      <main className="page-main">
        <ArticleExplorer
          items={items}
          initialQuery={sp.q ?? ""}
          initialCategory={sp.category ?? sp.cat ?? ""}
        />
      </main>

      <PlayfulPageCta />
    </div>
  );
}
