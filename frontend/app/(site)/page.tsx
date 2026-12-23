import Link from "next/link";

import FoamDivider from "@/components/playful/FoamDivider";
import HomeTopStages from "@/components/playful/HomeTopStages";
import MobileDock from "@/components/playful/MobileDock";
import MobileTabs from "@/components/playful/MobileTabs";
import PackageCards from "@/components/playful/PackageCards";
import { LaundryCtaDecor } from "@/components/playful/PageChrome";
import CenterFocus from "@/components/playful/CenterFocus";
import PromoCarousel from "@/components/playful/PromoCarousel";
import ReportsTabs from "@/components/playful/ReportsTabs";
import {
  FALLBACK_PROMOS,
  HOME_PREVIEW_ARTICLES_FALLBACK,
  LINKS,
  PACKAGES_EN,
  PACKAGES_ID,
  PARTNER_LOGOS,
  type PromoCardItem,
} from "@/components/playful/siteData";
import { postsApi, safe, type Post } from "@/lib/api";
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
    safe(postsApi.list(locale, 1, 6), emptyList),
  ]);

  const promoRes =
    promoResInitial.data.length === 0 && locale !== "id"
      ? await safe(postsApi.list("id", 1, 10, true), emptyList)
      : promoResInitial;

  const postRes =
    postResInitial.data.length === 0 && locale !== "id"
      ? await safe(postsApi.list("id", 1, 6), emptyList)
      : postResInitial;

  const promos: PromoCardItem[] =
    promoRes.data.length > 0 ? promoRes.data.map(mapPostToPromo) : FALLBACK_PROMOS;

  const previewArticles =
    postRes.data.length > 0
      ? postRes.data.slice(0, 3).map((post, idx) => ({
          slug: post.slug,
          image: post.cover_url || HOME_PREVIEW_ARTICLES_FALLBACK[idx % 3].image,
          alt: post.title,
          category: post.category || (isEn ? "Piposmart Article" : "Artikel Piposmart"),
          title: post.title,
          excerpt: post.excerpt,
          href: `/artikel/${post.slug}`,
        }))
      : HOME_PREVIEW_ARTICLES_FALLBACK;

  const row1Partners = PARTNER_LOGOS.slice(0, 6);
  const row2Partners = PARTNER_LOGOS.slice(6, 12);
  const plans = isEn ? PACKAGES_EN : PACKAGES_ID;

  return (
    <div className="playful-home">
      <HomeTopStages locale={locale} />

      <section className="features" id="laporan" aria-labelledby="laporan-judul">
        <div className="feat-inner">
          <div className="feat-head" data-reveal>
            <h2 id="laporan-judul">
              {isEn ? "Complete reports, zero manual recap" : "Laporan lengkap, tanpa rekap manual"}
            </h2>
            <p>
              {isEn
                ? "Customer deposits lock in upfront revenue, while seven reports build themselves straight from cashier orders."
                : "Deposit pelanggan mengamankan pembayaran di muka, lalu tujuh laporan tersusun sendiri dari transaksi kasir juragan."}
            </p>
          </div>

          <MobileTabs
            label={isEn ? "Choose content" : "Pilih isi"}
            tabs={isEn ? ["Deposit", "Reports", "Per piece"] : ["Deposit", "Laporan", "Satuan"]}
          >
          <div className="deposit" data-reveal>
            <div>
              <span className="fc-icon">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <g fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 14a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v3" />
                    <path d="M7 14v20a4 4 0 0 0 4 4h26a4 4 0 0 0 4-4V20a4 4 0 0 0-4-4H11a4 4 0 0 1-4-2Z" />
                    <path d="M41 24h-8a4 4 0 0 0 0 8h8" />
                  </g>
                  <circle cx="34.5" cy="28" r="2" fill="currentColor" />
                </svg>
              </span>
              <h3>{isEn ? "Customer Deposit" : "Deposit Pelanggan"}</h3>
              <p className="fc-desc">
                {isEn
                  ? "Piposmart flagship feature: payments are secured upfront so your cash flow stays predictable. Customers simply deduct balance per visit."
                  : "Fitur unggulan Piposmart: pembayaran diamankan di muka, jadi omset juragan lebih pasti. Pelanggan tinggal potong saldo tiap laundry, kasir tidak perlu menagih lagi."}
              </p>
            </div>

            <div className="fc-ui">
              <div className="dep-wallet">
                <div>
                  <div className="ui-mut">
                    {isEn ? "Total active deposits · 28 customers" : "Total deposit aktif · 28 pelanggan"}
                  </div>
                  <div className="dep-total">Rp2.450.000</div>
                </div>
                <span className="dep-add">{isEn ? "+ Top up" : "+ Isi deposit"}</span>
              </div>
              <div className="dep-list">
                <div className="ui-row">
                  <span className="avatar">D</span>
                  <div>
                    <div className="ui-name">Dina Putri</div>
                    <div className="ui-mut">{isEn ? "Remaining balance" : "Sisa deposit"}</div>
                  </div>
                  <span className="dep-bar">
                    <i style={{ width: "75%" }} />
                  </span>
                  <span className="ui-amt">Rp150.000</span>
                </div>
                <div className="ui-row">
                  <span className="avatar b">F</span>
                  <div>
                    <div className="ui-name">Fajar Nugroho</div>
                    <div className="ui-mut">{isEn ? "Remaining balance" : "Sisa deposit"}</div>
                  </div>
                  <span className="dep-bar">
                    <i style={{ width: "42%" }} />
                  </span>
                  <span className="ui-amt">Rp85.000</span>
                </div>
                <div className="ui-row">
                  <span className="avatar g">S</span>
                  <div>
                    <div className="ui-name">Sari Wulandari</div>
                    <div className="ui-mut">{isEn ? "Topped up yesterday" : "Baru isi kemarin"}</div>
                  </div>
                  <span className="dep-bar">
                    <i style={{ width: "100%" }} />
                  </span>
                  <span className="ui-amt">Rp200.000</span>
                </div>
              </div>
            </div>
          </div>

          <ReportsTabs locale={locale} />

          <div className="satuan" data-reveal>
            <span className="fc-icon">
              <svg viewBox="0 0 48 48" aria-hidden="true">
                <path
                  d="M17.5 7.5 7 13l4.2 8.2 4.3-2V40a1.8 1.8 0 0 0 1.8 1.8h13.4A1.8 1.8 0 0 0 32.5 40V19.2l4.3 2L41 13 30.5 7.5a7.2 7.2 0 0 1-13 0Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <div>
              <h3>{isEn ? "Per-piece laundry handled effortlessly" : "Laundry Satuan juga beres"}</h3>
              <p>
                {isEn
                  ? "Not just by weight. Customers can pay per individual garment for fast, practical service."
                  : "Bukan cuma kiloan. Pelanggan bisa bayar per item pakaian untuk layanan yang cepat dan praktis."}
              </p>
            </div>
            <div className="satuan-items" aria-label={isEn ? "Sample per-piece laundry items" : "Contoh item laundry satuan"}>
              <span>{isEn ? "Shirt" : "Kemeja"} <b>Rp8.000</b></span>
              <span>{isEn ? "Suit" : "Jas"} <b>Rp25.000</b></span>
              <span>{isEn ? "Gown" : "Gaun"} <b>Rp30.000</b></span>
              <span>Bed cover <b>Rp25.000</b></span>
            </div>
          </div>

          </MobileTabs>
        </div>
        <FoamDivider />
      </section>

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
        <p className="mitra-sub">
          {isEn
            ? "Together with trusted partners, delivering modern and professional laundry experiences."
            : "Bersama partner terpercaya, menciptakan layanan laundry yang modern dan profesional."}
        </p>
        <div className="marquee">
          <div className="mq-track">
            {row1Partners.map((p) => (
              <span className="mq-item" key={p.name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt={`Logo ${p.name}`} loading="lazy" />
              </span>
            ))}
            {row1Partners.map((p) => (
              <span className="mq-item" key={`${p.name}-dup`} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt="" aria-hidden="true" loading="lazy" />
              </span>
            ))}
          </div>
        </div>
        <div className="marquee rev">
          <div className="mq-track">
            {row2Partners.map((p) => (
              <span className="mq-item" key={p.name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt={`Logo ${p.name}`} loading="lazy" />
              </span>
            ))}
            {row2Partners.map((p) => (
              <span className="mq-item" key={`${p.name}-dup`} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt="" aria-hidden="true" loading="lazy" />
              </span>
            ))}
          </div>
        </div>
      </section>

      <PromoCarousel promos={promos} locale={locale} />

      <section className="harga" id="harga" aria-labelledby="harga-judul">
        <p className="kecil">{isEn ? "Pricing" : "Harga"}</p>
        <h2 id="harga-judul">{isEn ? "Pick the right plan for your laundry" : "Pilih paket buat laundry kamu"}</h2>
        <p className="sub">
          {isEn
            ? "Annual pricing as listed on piposmart.com. Start risk-free with a 14-day free trial."
            : "Harga per tahun, sesuai yang tampil di piposmart.com. Mulai dulu dengan coba gratis 14 hari."}
        </p>
        <PackageCards plans={plans} />
        <Link className="art-all" href="/harga">
          {isEn ? "See full pricing, promos & hardware bundles" : "Lihat harga, promo, dan bundle selengkapnya"}
        </Link>
      </section>

      <section className="artikel" id="artikel" aria-labelledby="artikel-judul">
        <h2 id="artikel-judul">{isEn ? "Articles for laundry owners" : "Artikel buat juragan laundry"}</h2>
        <p className="art-sub">
          {isEn
            ? "Practical tips and workflows to keep laundry operations effortless and profitable."
            : "Temukan tips dan solusi praktis untuk mengubah cara kelola laundry jadi lebih simpel dan menguntungkan."}
        </p>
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
