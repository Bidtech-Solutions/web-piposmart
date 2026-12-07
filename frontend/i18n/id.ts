// Kamus Bahasa Indonesia (bahasa default). Struktur kunci harus sama dengan en.ts.
const id = {
  meta: {
    title: "Piposmart — Aplikasi Kasir & Manajemen Laundry",
    description:
      "Aplikasi kasir dan manajemen bisnis laundry: pesanan, pelanggan, deposit, pengeluaran, hingga laporan penjualan dan laba.",
  },
  nav: {
    home: "Beranda",
    features: "Fitur",
    pricing: "Harga",
    solutions: "Solusi Bisnis",
    articles: "Artikel",
    partnership: "Kemitraan",
    support: "Support",
    tryFree: "Coba Gratis",
  },
  home: {
    heroTitle: "Kelola bisnis laundry lebih mudah dan rapi",
    heroSubtitle:
      "Catat pesanan, pelanggan, deposit, dan pengeluaran dalam satu aplikasi. Pantau laporan penjualan dan laba kapan saja.",
    heroCta: "Coba gratis 14 hari",
    businessTypesTitle: "Cocok untuk semua jenis laundry",
    businessTypes: ["Laundry Satuan", "Laundry Kiloan", "Laundry Express", "Laundry Koin"],
    latestArticles: "Artikel Terbaru",
    noArticles: "Belum ada artikel.",
    readMore: "Baca selengkapnya",
  },
  articles: {
    title: "Artikel",
    empty: "Belum ada artikel yang dipublikasikan.",
    back: "Kembali ke daftar artikel",
  },
  footer: {
    company: "PT Piposmart Digital Indonesia",
    address: "Batam, Indonesia",
    rights: "Hak cipta dilindungi.",
  },
  language: {
    label: "Bahasa",
  },
};

export default id;
export type Dictionary = typeof id;
