import type { Metadata } from "next";

import FaqList from "@/components/playful/FaqList";
import { DeviceCard, toDeviceCatalog } from "@/components/playful/DeviceCards";
import DeviceSlider from "@/components/playful/DeviceSlider";
import PackageCards from "@/components/playful/PackageCards";
import { PlayfulPageCta, PlayfulPageHero } from "@/components/playful/PageChrome";
import PromoCarousel from "@/components/playful/PromoCarousel";
import CompareTable from "@/components/pricing/CompareTable";
import {
  FALLBACK_PROMOS,
  type PromoCardItem,
} from "@/components/playful/siteData";
import { devicesApi, postsApi, safe, type Post } from "@/lib/api";
import { getPlans } from "@/lib/content";

export const metadata: Metadata = {
  title: "Harga Piposmart",
  description:
    "Harga per tahun sesuai piposmart.com, promo bonus bulan gratis, dan daftar perangkat kasir siap pakai.",
};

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

const FAQS = [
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

export default async function HargaPage() {
  const emptyPosts = { data: [], page: 1, limit: 10, total: 0 };

  const [promoRes, devicesRes, plans] = await Promise.all([
    safe(postsApi.list(1, 10, true), emptyPosts),
    safe(devicesApi.list(), { data: [], total: 0 }),
    getPlans(),
  ]);

  const promos = promoRes.data.length > 0 ? promoRes.data.map(mapPostToPromo) : FALLBACK_PROMOS;
  const devices = toDeviceCatalog(devicesRes.data);

  return (
    <div>
      <PlayfulPageHero
        title="Harga yang jelas, mulai gratis dulu"
        subtitle="Paket per tahun sesuai piposmart.com, promo dengan bonus bulan gratis, serta perangkat kasir siap pakai untuk outlet juragan."
      />

      <main className="page-main">
        <section className="page-sec" data-reveal>
          <h2>Pilih paket buat laundry kamu</h2>
          <PackageCards plans={plans} />
        </section>

        <CompareTable />

        <PromoCarousel promos={promos} id="promo-harga" headingId="promo-harga-judul" />

        <section className="page-sec devices-sec" id="daftar-perangkat" data-reveal>
          <h2 className="devices-title">Daftar Perangkat</h2>
          <DeviceSlider>
            {devices.map((dev) => (
              <DeviceCard key={dev.id} device={dev} />
            ))}
          </DeviceSlider>
        </section>

        <section className="page-sec" data-reveal>
          <h2>Sering ditanyakan soal harga</h2>
          <FaqList>
            {FAQS.map((f) => (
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

      <PlayfulPageCta />
    </div>
  );
}
