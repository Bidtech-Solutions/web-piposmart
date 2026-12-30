import type { StaticImageData } from "next/image";

import basic1Year from "@/assets/images/artikel/basic-1-year-deal.webp";
import basicMoreTime from "@/assets/images/artikel/basic-more-time-deal.webp";
import basicPlatinum from "@/assets/images/artikel/basic-platinum.webp";
import jagoanBusiness from "@/assets/images/artikel/jagoan-business-hemat.webp";
import paket1Tahun from "@/assets/images/artikel/paket-1-tahun-business.webp";
import paketJagoanPro from "@/assets/images/artikel/paket-jagoan-pro.webp";
import paketPro from "@/assets/images/artikel/paket-pro-12-6.webp";
import posBundleBusiness from "@/assets/images/artikel/pos-bundle-business.webp";
import posBundlePro from "@/assets/images/artikel/pos-bundle-pro.webp";
import poster0 from "@/assets/images/artikel/poster-basic-1-year-deal.webp";
import poster1 from "@/assets/images/artikel/poster-basic-platinum.webp";
import poster2 from "@/assets/images/artikel/poster-basic-more-time-deal.webp";
import poster3 from "@/assets/images/artikel/poster-paket-pro-126.webp";
import poster4 from "@/assets/images/artikel/poster-pos-bundle-pro.webp";
import poster5 from "@/assets/images/artikel/poster-paket-jagoan-pro.webp";
import poster6 from "@/assets/images/artikel/poster-paket-1-tahun-business.webp";
import poster7 from "@/assets/images/artikel/poster-pos-bundle-business.webp";
import poster8 from "@/assets/images/artikel/poster-jagoan-business-hemat.webp";
import type { Post } from "@/lib/api";

/** Bentuk seragam untuk kartu artikel, baik dari database maupun contoh bawaan. */
export type ArticleItem = {
  id: string;
  title: string;
  excerpt: string;
  /** ISO date. */
  date: string | null;
  image: StaticImageData | string | null;
  href: string;
  external?: boolean;
  /** Kosong = hanya muncul di tab "Semua". */
  category: string;
};

/** Artikel contoh lengkap dengan isi: tiap elemen `body` = satu paragraf, tiap elemen di dalamnya = satu baris. */
export type SampleArticle = ArticleItem & { slug: string; poster: StaticImageData; body: string[][] };

// Artikel contoh: 9 artikel promo dari situs lama (piposmart.com/artikel-page). Tampil setelah artikel dari database.
const samples: (Pick<ArticleItem, "title" | "excerpt" | "date" | "image"> & { slug: string; poster: StaticImageData; body: string[][] })[] = [
  { title: "🎲 Basic 1 Year Deal", excerpt: "Mulai digitalisasi laundry dengan biaya lebih hemat! 💸", date: "2026-08-04", image: basic1Year, slug: "basic-1-year-deal", poster: poster0, body: [["Mulai digitalisasi laundry dengan biaya lebih hemat! 💸", "💰 Potongan hingga Rp156 Ribu", "🎁 Dari Rp1.014.000 → Rp858.000", "📦 Paket Basic"], ["✅ Berlangganan 1 Tahun Basic", "✅ GRATIS 1 Bulan Basic"], ["📱 PIPOSMART OFFICIAL", "📞 WA: 0811 773 036", "📸 IG: @piposmart", "📘 FB: Piposmart Indonesia", "⏳ www.piposmart.com", "TikTok: @piposmart.indonesia"]] },
  { title: "💥 Basic Platinum", excerpt: "Lebih lama berlangganan, lebih banyak hematnya! ✨", date: "2026-08-03", image: basicPlatinum, slug: "basic-platinum", poster: poster1, body: [["Lebih lama berlangganan, lebih banyak hematnya! ✨", "💰 Potongan hingga Rp162 Ribu", "🎁 Dari Rp1.560.000 → Rp1.398.000", "📦 Paket Basic"], ["✅ Berlangganan 1 Tahun 6 Bulan Basic", "✅ GRATIS 2 Bulan Paket Basic"], ["📱 PIPOSMART OFFICIAL", "📞 WA: 0811 773 036", "📸 IG: @piposmart", "📘 FB: Piposmart Indonesia", "⏳ www.piposmart.com", "TikTok: @piposmart.indonesia"]] },
  { title: "🧚🏻 Basic More Time Deal", excerpt: "Hemat lebih besar untuk bisnis laundry yang terus berkembang! ✨", date: "2026-08-03", image: basicMoreTime, slug: "basic-more-time-deal", poster: poster2, body: [["Hemat lebih besar untuk bisnis laundry yang terus berkembang! ✨", "💰 Potongan hingga Rp390 Ribu", "🎁 Dari Rp2.106.000 → Rp1.716.000", "📦 Paket Basic"], ["✅ Berlangganan 2 Tahun Basic", "✅ GRATIS 3 Bulan Paket Basic"], ["📱 PIPOSMART OFFICIAL", "📞 WA: 0811 773 036", "📸 IG: @piposmart", "📘 FB: Piposmart Indonesia", "⏳ www.piposmart.com", "TikTok: @piposmart.indonesia"]] },
  { title: "Paket Pro 12+6🥳", excerpt: "Promo spesial untuk owner laundry yang ingin upgrade ke Paket PRO lebih hemat.", date: "2026-04-06", image: paketPro, slug: "paket-pro-126", poster: poster3, body: [["Promo spesial untuk owner laundry yang ingin upgrade ke Paket PRO lebih hemat."], ["💰 Hemat Rp1.336.000", "Harga normal: Rp3.024.000", "✨ Promo Ramadhan: Rp1.688.000"], ["🎁 BONUS SPESIAL:", "✅ Paket PRO 1 Tahun", "✅ Gratis tambahan PRO 6 Bulan"], ["Artinya kamu bisa menikmati fitur PRO hingga 18 bulan!"], ["Dengan Paket PRO kamu bisa:", "✔ Kelola banyak outlet", "✔ Laporan bisnis lebih lengkap", "✔ Pantau operasional laundry lebih mudah"], ["⚡ Promo terbatas selama Ramadhan!"], ["📱 PIPOSMART OFFICIAL", "📞 WA: 0811 773 036", "📸 IG: @piposmart", "📘 FB: Piposmart Indonesia", "🌐 www.piposmart.com", "TikTok: @piposmart.indonesia"]] },
  { title: "POS Bundle Pro🤑", excerpt: "Saatnya upgrade operasional laundry Juragan dengan POS Bundle PRO yang lebih lengkap dan praktis.", date: "2026-04-06", image: posBundlePro, slug: "pos-bundle-pro", poster: poster4, body: [["Saatnya upgrade operasional laundry Juragan dengan POS Bundle PRO yang lebih lengkap dan praktis."], ["💰 Hemat Rp398.000", "Harga normal: Rp5.686.000", "✨ Promo Ramadhan: Rp5.288.000"], ["Dalam satu paket kamu sudah mendapatkan:", "✅ Paket PRO 1 Tahun", "✅ POS Android Thermal", "✅ 20 Roll kertas struk"], ["Dengan sistem POS yang modern:", "✔ Transaksi lebih cepat", "✔ Cetak struk otomatis", "✔ Laporan bisnis lebih lengkap", "✔ Operasional laundry lebih rapi"], ["⚡ Promo terbatas selama Ramadhan!"], ["📱 PIPOSMART OFFICIAL", "📞 WA: 0811 773 036", "📸 IG: @piposmart", "📘 FB: Piposmart Indonesia", "🌐 www.piposmart.com", "TikTok: @piposmart.indonesia"]] },
  { title: "Paket Jagoan Pro💥", excerpt: "Upgrade bisnis laundry Juragan dengan Paket Jagoan PRO yang lebih lengkap dan profesional.", date: "2026-04-06", image: paketJagoanPro, slug: "paket-jagoan-pro", poster: poster5, body: [["Upgrade bisnis laundry Juragan dengan Paket Jagoan PRO yang lebih lengkap dan profesional."], ["💰 Hemat Rp337.000", "Harga normal: Rp2.415.000", "✨ Promo Ramadhan: Rp2.078.000"], ["Sudah termasuk:", "✅ Paket PRO 1 Tahun", "✅ Printer Thermal untuk cetak struk", "✅ Sistem kasir laundry otomatis", "✅ Laporan bisnis lebih rapi & lengkap"], ["Dengan sistem yang tepat, operasional laundry jadi lebih cepat, praktis, dan minim kesalahan."], ["📱 PIPOSMART OFFICIAL", "📞 WA: 0811 773 036", "📸 IG: @piposmart", "📘 FB: Piposmart Indonesia", "🌐 www.piposmart.com", "TikTok: @piposmart.indonesia"]] },
  { title: "Paket 1 Tahun Business🤩", excerpt: "Kelola bisnis laundry lebih mudah dengan Paket Business Piposmart.", date: "2026-04-06", image: paket1Tahun, slug: "paket-1-tahun-business", poster: poster6, body: [["Kelola bisnis laundry lebih mudah dengan Paket Business Piposmart."], ["🎁 Keuntungan yang kamu dapat:", "✅ Paket Business 1 Tahun", "✅ Gratis tambahan 2 Bulan", "✅ Sistem kasir laundry otomatis", "✅ Laporan bisnis lebih rapi"], ["💸 Diskon Rp354.000", "Dari Rp1.652.000 → Rp1.298.000"], ["Dengan sistem yang tepat, operasional laundry jadi lebih cepat, praktis, dan profesional."], ["📱 PIPOSMART OFFICIAL", "📞 WA: 0811 773 036", "📸 IG: @piposmart", "📘 FB: Piposmart Indonesia", "🌐 www.piposmart.com", "TikTok: @piposmart.indonesia"]] },
  { title: "POS Bundle Business💰", excerpt: "Kesempatan terbaik upgrade operasional laundry kamu dengan POS Bundle lengkap!", date: "2026-04-06", image: posBundleBusiness, slug: "pos-bundle-business", poster: poster7, body: [["Kesempatan terbaik upgrade operasional laundry kamu dengan POS Bundle lengkap!"], ["💰 Hemat Rp288.000", "Harga normal: Rp5.086.000", "✨ Promo Ramadhan: Rp4.798.000"], ["Sudah termasuk:", "✅ Paket Business 1 Tahun", "✅ POS Android Thermal", "✅ 20 Roll kertas struk", "✅ Sistem kasir laundry otomatis", "✅ Cetak struk langsung dari POS"], ["Dengan sistem yang lebih praktis, operasional laundry jadi lebih cepat, rapi, dan profesional."], ["📱 PIPOSMART OFFICIAL", "📞 WA: 0811 773 036", "📸 IG: @piposmart", "📘 FB: Piposmart Indonesia", "🌐 www.piposmart.com", "TikTok: @piposmart.indonesia"]] },
  { title: "Jagoan Business Hemat💰", excerpt: "Waktunya upgrade bisnis laundry Juragan! Dapatkan Aplikasi Kasir Laundry + Printer Thermal dengan harga spesial.", date: "2026-04-02", image: jagoanBusiness, slug: "jagoan-business-hemat", poster: poster8, body: [["Waktunya upgrade bisnis laundry Juragan! Dapatkan Aplikasi Kasir Laundry + Printer Thermal dengan harga spesial."], ["💰 Hemat Rp217.000", "Harga normal: Rp1.815.000", "✨ Promo Ramadhan: Rp1.598.000"], ["Sudah termasuk:", "✅ Paket Business 1 Tahun", "✅ Printer Thermal untuk cetak struk", "✅ Sistem kasir laundry otomatis", "✅ Laporan usaha lebih rapi", "✅ Kelola order lebih cepat"], ["⚡ Promo terbatas selama Ramadhan!"], ["📱 PIPOSMART OFFICIAL", "📞 WA: 0811 773 036", "📸 IG: @piposmart", "📘 FB: Piposmart Indonesia", "🌐 www.piposmart.com", "TikTok: @piposmart.indonesia"]] },
];

export const sampleArticles: SampleArticle[] = samples.map((s, i) => ({
  ...s,
  id: `sample-${i}`,
  href: `/artikel/${s.slug}`,
  category: "Promo",
}));

export const sampleBySlug = (slug: string) => sampleArticles.find((a) => a.slug === slug);

export function postToArticle(post: Post): ArticleItem {
  return {
    id: `post-${post.id}`,
    title: post.title,
    excerpt: post.excerpt,
    date: post.published_at,
    image: post.cover_url || null,
    href: `/artikel/${post.slug}`,
    category: post.category ?? "",
  };
}
