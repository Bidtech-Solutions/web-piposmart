import Link from "next/link";

import { toDeviceCatalog } from "@/components/playful/DeviceCards";
import HomeDevices from "@/components/playful/HomeDevices";
import HomeTopStages from "@/components/playful/HomeTopStages";
import MobileDock from "@/components/playful/MobileDock";
import PackageCards from "@/components/playful/PackageCards";
import { LaundryCtaDecor } from "@/components/playful/PageChrome";
import CenterFocus from "@/components/playful/CenterFocus";
import PromoCarousel from "@/components/playful/PromoCarousel";
import {
  FALLBACK_PROMOS,
  HOME_PREVIEW_ARTICLES_FALLBACK,
  LINKS,
  type PromoCardItem,
} from "@/components/playful/siteData";
import { devicesApi, postsApi, safe, type Post } from "@/lib/api";
import { getCustomers, getPartners, getPlans } from "@/lib/content";
import CustomerMosaic from "@/components/playful/CustomerMosaic";
import { getLocale } from "@/lib/locale";

function mapPostToPromo(post: Post, idx: number): PromoCardItem {
  const fallback = FALLBACK_PROMOS[idx % FALLBACK_PROMOS.length];
  return {
    slug: post.slug,
    title: post.title,
    category: post.category || "Promo",
    excerpt: post.excerpt || fallback.excerpt,
    image: post.cover_url || fallback.image,
    alt: post.title,
    href: `/artikel/${post.slug}`,
  };
}

export default async function HomePage() {
  const locale = await getLocale();
  const isEn = locale === "en";
  const emptyList = { data: [], page: 1, limit: 10, total: 0 };

  const [promoResInitial, postResInitial] = await Promise.all([
    safe(postsApi.list(locale, 1, 10, true), emptyList),
    safe(postsApi.list(locale, 1, 6, false, "article"), emptyList),
  ]);

  const promoRes =
    promoResInitial.data.length === 0 && locale !== "id"
      ? await safe(postsApi.list("id", 1, 10, true), emptyList)
      : promoResInitial;

  const postRes =
    postResInitial.data.length === 0 && locale !== "id"
      ? await safe(postsApi.list("id", 1, 6, false, "article"), emptyList)
      : postResInitial;

  const promos: PromoCardItem[] =
    promoRes.data.length > 0 ? promoRes.data.map(mapPostToPromo) : FALLBACK_PROMOS;

  const previewArticles = postRes.data.slice(0, 3).map((post, idx) => ({
    slug: post.slug,
    image: post.cover_url || HOME_PREVIEW_ARTICLES_FALLBACK[idx % 3].image,
    alt: post.title,
    category: post.category || (isEn ? "Piposmart Article" : "Artikel Piposmart"),
    title: post.title,
    excerpt: post.excerpt,
    href: `/artikel/${post.slug}`,
  }));

  const [partners, plans, customers, devicesRes] = await Promise.all([
    getPartners(),
    getPlans(locale),
    getCustomers(),
    safe(devicesApi.list(), { data: [], total: 0 }),
  ]);
  // Dua baris berjalan; bila mitranya sedikit, kedua baris memuat semuanya supaya tidak bolong.
  const half = Math.ceil(partners.length / 2);
  const rows = partners.length < 6 ? [partners, partners] : [partners.slice(0, half), partners.slice(half)];
  // Tiap setengah track minimal 16 logo supaya loop tidak menyisakan ruang kosong di layar lebar.
  const loops = rows.map((row) => Array.from({ length: Math.ceil(16 / Math.max(1, row.length)) }, () => row).flat());

  return (
    <div className="playful-home">
      <HomeTopStages locale={locale} />

      <section className="sebaran" aria-labelledby="sebaran-judul">
        <div className="sebar-inner">
          <div>
            <h2 id="sebaran-judul">
              {isEn ? "Trusted Across Indonesia" : "Tersebar di Seluruh Indonesia"}
            </h2>
            <div className="sebar-stats">
              <div className="sebar-stat">
                <div className="val">
                  <span className="sebar-num" data-count="9000">9.000</span>+
                </div>
                <div className="lab">Outlet</div>
              </div>
              <div className="sebar-stat">
                <div className="val">
                  <span className="sebar-num" data-count="500">500</span>+
                </div>
                <div className="lab">Area</div>
              </div>
              <div className="sebar-stat">
                <div className="val">
                  <span className="sebar-num" data-count="60">60</span>+
                </div>
                <div className="lab">{isEn ? "Partners" : "Mitra"}</div>
              </div>
              <div className="sebar-stat">
                <div className="val">
                  <span className="sebar-num" data-count="5000">5.000</span>+
                </div>
                <div className="lab">{isEn ? "Transactions" : "Transaksi"}</div>
              </div>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="sebar-map"
            src="/assets/img-7-peta-sebaran-piposmart-di-indonesia.webp"
            alt={isEn ? "Piposmart distribution map across Indonesia" : "Peta sebaran Piposmart di Indonesia"}
          />
        </div>
      </section>

      <section className="mitra" aria-labelledby="mitra-judul">
        <h2 id="mitra-judul">{isEn ? "Our Partners" : "Partner Kami"}</h2>
        {loops.map((loop, r) => (
          <div className={r === 1 ? "marquee rev" : "marquee"} key={r}>
            <div className="mq-track">
              {[...loop, ...loop].map((p, i) => (
                <span className="mq-item" key={i} aria-hidden={i >= rows[r].length || undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt={i < rows[r].length ? `Logo ${p.name}` : ""} loading="lazy" />
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>

      <CustomerMosaic customers={customers} locale={locale} />

      <PromoCarousel promos={promos} locale={locale} />

      <section className="harga" id="harga" aria-labelledby="harga-judul">
        <h2 id="harga-judul">{isEn ? "Pick the right plan for your laundry" : "Pilih paket buat laundry kamu"}</h2>
        <PackageCards plans={plans} />
        <Link className="art-all" href="/harga">
          {isEn ? "See full pricing, promos & hardware bundles" : "Lihat harga, promo, dan bundle selengkapnya"}
        </Link>
      </section>

      <HomeDevices devices={toDeviceCatalog(devicesRes.data)} locale={locale} />

      {previewArticles.length > 0 && (
        <section className="artikel" id="artikel" aria-labelledby="artikel-judul">
          <h2 id="artikel-judul">{isEn ? "Articles for laundry owners" : "Artikel buat juragan laundry"}</h2>
          <CenterFocus selector="#artikel .art-grid" />
          <div className="art-grid">
            {previewArticles.map((item) => (
              <Link key={item.title + item.href} className="art-card" href={item.href}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image} alt={item.alt} />
                <span className="art-body">
                  <span className="art-cat">{item.category}</span>
                  <h3>{item.title}</h3>
                  <p>{item.excerpt}</p>
                  <span className="art-more">{isEn ? "Read article" : "Baca artikelnya"}</span>
                </span>
              </Link>
            ))}
          </div>
          <Link className="art-all" href="/artikel">
            {isEn ? "Explore all articles" : "Lihat semua artikel"}
          </Link>
        </section>
      )}

      <MobileDock locale={locale} />

      <section className="penutup">
        <div className="panel laundry-cta" id="cta-panel">
          <LaundryCtaDecor />
          <div className="cta-teks">
            <h2>
              {isEn
                ? "One app, every laundry operation under control"
                : "Satu aplikasi, semua urusan laundry terkendali"}
            </h2>
            <p>
              {isEn
                ? "Start a 14-day free trial or book a live demo so the Piposmart team can walk you through."
                : "Coba gratis 14 hari, atau jadwalkan demo dulu biar tim Piposmart yang menunjukkan cara kerjanya."}
            </p>
            <div className="tombol">
              <a href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
                {isEn ? "14-Day Free Trial" : "Coba Gratis 14 Hari"}
              </a>
              <a className="garis" href={LINKS.whatsappDemo} target="_blank" rel="noopener noreferrer">
                {isEn ? "Schedule Demo" : "Jadwalkan Demo"}
              </a>
            </div>
          </div>

          <div className="cta-visual" aria-hidden="true">
            <div className="cta-phone-space" id="cta-phone-space" />
            <div className="cta-pills">
              <span className="cta-pill" style={{ top: "7%", background: "#2b4c9b" }}>
                <i>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 7h16l-1.6 10a2 2 0 0 1-2 1.7H7.6a2 2 0 0 1-2-1.7L4 7Z" fill="none" stroke="#fff" strokeWidth="2" />
                    <path d="M3 7h18M9 11v4M12 11v4M15 11v4" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </i>
                {isEn ? "Orders" : "Pesanan"}
              </span>
              <span className="cta-pill" style={{ top: "20%", background: "#1593c9" }}>
                <i>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="5" y="3" width="14" height="18" rx="3" fill="none" stroke="#fff" strokeWidth="2" />
                    <circle cx="12" cy="14" r="4.4" fill="none" stroke="#fff" strokeWidth="2" />
                    <path d="M5 8h14" stroke="#fff" strokeWidth="2" />
                  </svg>
                </i>
                {isEn ? "Services" : "Layanan"}
              </span>
              <span className="cta-pill" style={{ top: "33%", background: "#e83e6b" }}>
                <i>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="9" cy="9" r="3.4" fill="#fff" />
                    <circle cx="16.5" cy="10.5" r="2.7" fill="rgba(255,255,255,.75)" />
                    <path d="M3.5 20c.8-3.4 3-5 5.5-5s4.7 1.6 5.5 5M15.5 15.4c2.4.2 4.2 1.7 5 4.6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </i>
                {isEn ? "Customers" : "Pelanggan"}
              </span>
              <span className="cta-pill" style={{ top: "46%", background: "#7b4bb7" }}>
                <i>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="8" r="3.8" fill="#fff" />
                    <path d="M5 21c1-4 3.8-6 7-6s6 2 7 6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </i>
                {isEn ? "Staff" : "Karyawan"}
              </span>
              <span className="cta-pill" style={{ top: "59%", background: "#f07d16" }}>
                <i>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 10 5.6 4h12.8L20 10a3.4 3.4 0 0 1-6.7.8A3.4 3.4 0 0 1 6.7 10 3.4 3.4 0 0 1 4 10Z" fill="#fff" />
                    <path d="M5.5 13.5V20h13v-6.5M10 20v-4h4v4" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
                  </svg>
                </i>
                Outlet
              </span>
              <span className="cta-pill" style={{ top: "72%", background: "#e8a10c" }}>
                <i>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v1" fill="none" stroke="#fff" strokeWidth="2" />
                    <path d="M4 7v10a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2H6a2 2 0 0 1-2-1Z" fill="none" stroke="#fff" strokeWidth="2" />
                    <circle cx="16.5" cy="14" r="1.6" fill="#fff" />
                  </svg>
                </i>
                {isEn ? "Expenses" : "Pengeluaran"}
              </span>
              <span className="cta-pill" style={{ top: "85%", background: "#1286c9" }}>
                <i>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 3h12v18l-2-1.6L14 21l-2-1.6L10 21l-2-1.6L6 21V3Z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
                    <path d="M9.5 16v-4M12.5 16V9M15.5 16V6.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </i>
                {isEn ? "Reports" : "Laporan"}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
