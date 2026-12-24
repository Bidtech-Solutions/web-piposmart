import type { Metadata } from "next";

import ArticleExplorer, { type PlayfulArticleCard } from "@/components/playful/ArticleExplorer";
import { PlayfulPageCta, PlayfulPageHero } from "@/components/playful/PageChrome";
import { postsApi, safe, type Post } from "@/lib/api";
import { getLocale } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "Articles, Promos & Bundles" : "Artikel Piposmart",
    description:
      locale === "en"
        ? "Laundry management tips, ongoing promo deals, and turnkey cashier hardware bundles from Piposmart."
        : "Tips mengelola laundry, promo yang sedang jalan, dan bundle perangkat, semua dari Piposmart.",
  };
}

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

const FALLBACK_ARTICLES_ID: PlayfulArticleCard[] = [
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

const FALLBACK_ARTICLES_EN: PlayfulArticleCard[] = [
  {
    ...FALLBACK_ARTICLES_ID[0],
    title: "Manage Laundry Without Hassle, Grow Profit Faster",
    excerpt: "Practical tips and solutions to make your daily laundry cashier simpler and more profitable.",
    category: "Piposmart Article",
  },
  {
    ...FALLBACK_ARTICLES_ID[1],
    excerpt: "1-year Basic plan at Rp858,000 + 1 free month of Basic. Digitize your outlet more affordably.",
  },
  {
    ...FALLBACK_ARTICLES_ID[2],
    excerpt: "18-month Basic plan at Rp1,398,000 + 2 free months of Basic. Longer plans mean bigger savings.",
  },
  {
    ...FALLBACK_ARTICLES_ID[3],
    excerpt: "2-year Basic plan at Rp1,716,000 + 3 free months of Basic. Bigger savings for growing outlets.",
  },
  {
    ...FALLBACK_ARTICLES_ID[4],
    category: "Hardware Bundle",
    excerpt: "Business subscription paired with an Android POS terminal and 20 thermal rolls, ready at checkout.",
  },
  {
    ...FALLBACK_ARTICLES_ID[5],
    category: "Hardware Bundle",
    excerpt: "Business subscription with a Bluetooth thermal printer and 20 thermal paper rolls for fast receipts.",
  },
  {
    ...FALLBACK_ARTICLES_ID[6],
    category: "Hardware Bundle",
    excerpt: "Pro subscription paired with a thermal printer and 20 thermal rolls for fast-growing laundry outlets.",
  },
  {
    ...FALLBACK_ARTICLES_ID[7],
    category: "Hardware Bundle",
    excerpt: "Pro subscription with an Android POS terminal and 20 thermal rolls—cashier and reports in one device.",
  },
];

function mapPostToCard(post: Post, idx: number): PlayfulArticleCard {
  const filterKey = classifyFilterKey(post.category, post.slug);
  const fallbackImg = FALLBACK_ARTICLES_ID[idx % FALLBACK_ARTICLES_ID.length].image;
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
  const [sp, locale] = await Promise.all([searchParams, getLocale()]);
  const isEn = locale === "en";
  // null = API tidak bisa dihubungi (pakai contoh bawaan); daftar kosong = memang belum ada artikel.
  const load = (lang: string) => safe(postsApi.list(lang, 1, 50, false, "article"), null);
  let posts = await load(locale);
  if (posts?.data.length === 0 && locale !== "id") posts = await load("id");

  const items: PlayfulArticleCard[] = posts
    ? posts.data.map(mapPostToCard)
    : isEn
      ? FALLBACK_ARTICLES_EN
      : FALLBACK_ARTICLES_ID;

  return (
    <div>
      <PlayfulPageHero
        locale={locale}
        title={isEn ? "Articles for laundry owners" : "Artikel buat juragan laundry"}
        subtitle={
          isEn
            ? "Laundry management tips, active promos, and cashier hardware bundles—all from Piposmart."
            : "Tips mengelola laundry, promo yang sedang jalan, dan bundle perangkat, semua dari Piposmart."
        }
      />

      <main className="page-main">
        <ArticleExplorer
          items={items}
          locale={locale}
          initialQuery={sp.q ?? ""}
          initialCategory={sp.category ?? sp.cat ?? ""}
        />
      </main>

      <PlayfulPageCta locale={locale} />
    </div>
  );
}
