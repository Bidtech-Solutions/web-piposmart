import type { Metadata } from "next";

import FaqList from "@/components/playful/FaqList";
import DeviceSlider from "@/components/playful/DeviceSlider";
import PackageCards from "@/components/playful/PackageCards";
import { PlayfulPageCta, PlayfulPageHero } from "@/components/playful/PageChrome";
import PromoCarousel from "@/components/playful/PromoCarousel";
import {
  DEVICES_LIST_FALLBACK,
  FALLBACK_PROMOS,
  PACKAGES_EN,
  PACKAGES_ID,
  type DeviceCatalogItem,
  type PromoCardItem,
} from "@/components/playful/siteData";
import { devicesApi, postsApi, safe, type Device, type Post } from "@/lib/api";
import { getLocale } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "Pricing & Hardware" : "Harga Piposmart",
    description:
      locale === "en"
        ? "Clear annual pricing plans, free bonus months promo, and cashier hardware list."
        : "Harga per tahun sesuai piposmart.com, promo bonus bulan gratis, dan daftar perangkat kasir siap pakai.",
  };
}

function fallbackDeviceImage(name: string): string {
  const low = name.toLowerCase();
  if (low.includes("pos")) return "/assets/perangkat-pos-android.webp";
  if (low.includes("printer")) return "/assets/perangkat-printer-bluetooth.webp";
  return "/assets/perangkat-kertas-thermal.webp";
}

function mapDeviceToCatalog(d: Device): DeviceCatalogItem {
  return {
    id: String(d.id),
    name: d.name,
    price: d.price,
    image: d.image_url || fallbackDeviceImage(d.name),
  };
}

function formatRupiahDec(amount: number): string {
  if (!amount || amount <= 0) return "Rp -";
  return `Rp ${amount.toLocaleString("id-ID")},00`;
}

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

const FAQ_ID = [
  {
    q: "Berapa harga paket Piposmart?",
    a: "Basic Rp858.000 per tahun, Business Rp1.298.000 per tahun, dan Pro Rp1.688.000 per tahun, sesuai yang tampil di piposmart.com.",
  },
  {
    q: "Bisa coba dulu sebelum berlangganan?",
    a: "Bisa. Ada coba gratis 14 hari, unduh aplikasinya di Google Play lalu mulai dari sana. Kalau mau dipandu dulu, jadwalkan demo lewat WhatsApp 0811-773-036.",
  },
  {
    q: "Paket mana yang cocok buat laundry saya?",
    a: "Basic untuk mulai beralih dari rekap manual. Business menambah laporan omset, deposit dan membership, karyawan sampai 5 akun, dan struk WhatsApp. Pro menambah laporan loyalitas, gaji karyawan, inventory, piutang, dan akun karyawan tanpa batas.",
  },
  {
    q: "Bagaimana cara memesan perangkat kasir Piposmart?",
    a: "Pilih perangkat pada Daftar Perangkat di halaman ini lalu klik tombol Beli Sekarang untuk langsung terhubung ke WhatsApp resmi tim Piposmart (0811-773-036).",
  },
  {
    q: "Promo yang sedang jalan apa saja?",
    a: "Promo menarik di halaman ini: Basic 1 Year Deal, Basic Platinum, dan Basic More Time Deal, masing-masing dengan bonus bulan gratis. Tanggal berakhirnya bisa ditanyakan ke tim Piposmart.",
  },
];

const FAQ_EN = [
  {
    q: "How much do Piposmart plans cost?",
    a: "Basic is Rp858,000/year, Business is Rp1,298,000/year, and Pro is Rp1,688,000/year as listed on piposmart.com.",
  },
  {
    q: "Can I try it before subscribing?",
    a: "Yes. Every outlet gets a 14-day free trial via Google Play, or book a guided live demo on WhatsApp 0811-773-036.",
  },
  {
    q: "Which plan suits my laundry business?",
    a: "Basic gets you off manual spreadsheets. Business adds revenue analytics, deposits & memberships, up to 5 staff accounts, and WhatsApp receipts. Pro unlocks loyalty, staff payroll, inventory, receivables, and unlimited staff accounts.",
  },
  {
    q: "How do I order Piposmart hardware devices?",
    a: "Pick any item from the Hardware List on this page and click Buy Now to chat directly with our official WhatsApp team (0811-773-036).",
  },
  {
    q: "What promos are active right now?",
    a: "Check our featured promos above including Basic 1 Year Deal, Basic Platinum, and Basic More Time Deal with free bonus months.",
  },
];

export default async function HargaPage() {
  const locale = await getLocale();
  const isEn = locale === "en";
  const emptyPosts = { data: [], page: 1, limit: 10, total: 0 };

  const [promoResInitial, devicesRes] = await Promise.all([
    safe(postsApi.list(locale, 1, 10, true), emptyPosts),
    safe(devicesApi.list(), { data: [], total: 0 }),
  ]);

  const promoRes =
    promoResInitial.data.length === 0 && locale !== "id"
      ? await safe(postsApi.list("id", 1, 10, true), emptyPosts)
      : promoResInitial;

  const promos = promoRes.data.length > 0 ? promoRes.data.map(mapPostToPromo) : FALLBACK_PROMOS;
  const activeDevices = devicesRes.data.filter((d) => d.active);
  const devices: DeviceCatalogItem[] =
    activeDevices.length > 0 ? activeDevices.map(mapDeviceToCatalog) : DEVICES_LIST_FALLBACK;
  const plans = isEn ? PACKAGES_EN : PACKAGES_ID;
  const faqs = isEn ? FAQ_EN : FAQ_ID;

  return (
    <div>
      <PlayfulPageHero
        locale={locale}
        title={isEn ? "Clear pricing, start free first" : "Harga yang jelas, mulai gratis dulu"}
        subtitle={
          isEn
            ? "Annual plans from piposmart.com, promo packages with free months, and turnkey POS hardware ready at your counter."
            : "Paket per tahun sesuai piposmart.com, promo dengan bonus bulan gratis, serta perangkat kasir siap pakai untuk outlet juragan."
        }
      />

      <main className="page-main">
        <section className="page-sec" data-reveal>
          <h2>{isEn ? "Pick the right plan for your laundry" : "Pilih paket buat laundry kamu"}</h2>
          <p className="sub">
            {isEn
              ? "Annual pricing as listed on piposmart.com. Start risk-free with a 14-day free trial."
              : "Harga per tahun, sesuai yang tampil di piposmart.com. Mulai dulu dengan coba gratis 14 hari."}
          </p>
          <PackageCards plans={plans} />
        </section>

        <PromoCarousel promos={promos} locale={locale} id="promo-harga" headingId="promo-harga-judul" />

        <section className="page-sec devices-sec" id="daftar-perangkat" data-reveal>
          <h2 className="devices-title">{isEn ? "Hardware List" : "Daftar Perangkat"}</h2>
          <DeviceSlider locale={locale}>
            {devices.map((dev) => {
              const waHref = `https://wa.me/62811773036?text=${encodeURIComponent(
                isEn ? `Hello Piposmart, I want to buy ${dev.name}` : `Halo Piposmart, saya mau beli ${dev.name}`,
              )}`;
              return (
                <article key={dev.id} className="device-card">
                  <div className="device-art">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={dev.image} alt={dev.name} loading="lazy" />
                  </div>
                  <h3>{dev.name}</h3>
                  <p className="device-price">{formatRupiahDec(dev.price)}</p>
                  <a className="device-buy" href={waHref} target="_blank" rel="noopener noreferrer">
                    {isEn ? "Buy Now" : "Beli Sekarang"}
                  </a>
                </article>
              );
            })}
          </DeviceSlider>
        </section>

        <section className="page-sec" data-reveal>
          <h2>{isEn ? "Pricing FAQs" : "Sering ditanyakan soal harga"}</h2>
          <FaqList>
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>
                  {f.q}
                  <span className="tanda" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </FaqList>
        </section>
      </main>

      <PlayfulPageCta locale={locale} />
    </div>
  );
}
