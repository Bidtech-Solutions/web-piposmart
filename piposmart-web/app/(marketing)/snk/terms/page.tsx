import type { Metadata } from "next";

import LegalDocumentView, { type LegalSection } from "@/components/playful/LegalDocumentView";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan serta Lisensi",
  description:
    "Syarat, Ketentuan Penggunaan, dan Lisensi Resmi Aplikasi Kasir Laundry Piposmart (PT Piposmart Digital Indonesia).",
};

const SECTIONS: LegalSection[] = [
  {
    id: "definisi-persetujuan",
    title: "Definisi & Persetujuan Pengguna",
    paragraphs: [
      'Syarat dan Ketentuan ini merupakan perjanjian hukum yang sah antara Anda sebagai pemilik usaha/pengelola outlet laundry maupun pengunjung situs web ("Pengguna") dan PT Piposmart Digital Indonesia yang berkedudukan di Batam, Kepulauan Riau ("Piposmart" atau "Kami").',
      "Dengan mengakses situs web piposmart.com, mengunduh aplikasi Piposmart, mendaftarkan akun, atau menggunakan layanan kasir dan manajemen laundry kami, Anda menyatakan telah membaca, memahami, dan menyetujui seluruh ketentuan yang tercantum di halaman ini.",
    ],
  },
  {
    id: "lisensi-hki",
    title: "Lisensi Penggunaan & Hak Kekayaan Intelektual",
    paragraphs: [
      "Selama paket berlangganan atau masa uji coba gratis Anda aktif, PT Piposmart Digital Indonesia memberikan lisensi penggunaan terbatas, non-eksklusif, tidak dapat dipindahtangankan, dan dapat dicabut sewaktu-waktu apabila terjadi pelanggaran ketentuan.",
      "Seluruh perangkat lunak aplikasi mobile dan web, kode sumber, antarmuka, nama dagang, logo Piposmart, hak cipta, paten, serta seluruh materi dokumentasi merupakan aset kekayaan intelektual milik PT Piposmart Digital Indonesia yang dilindungi oleh hukum Republik Indonesia.",
    ],
    bullets: [
      "Lisensi berlaku khusus untuk operasional outlet atau jaringan cabang laundry yang terdaftar pada akun resmi Anda.",
      "Pengguna dilarang menyalin, memodifikasi, membongkar kode sumber (reverse engineering), mendistribusikan ulang, atau menyewakan ulang sistem Piposmart kepada pihak ketiga tanpa izin tertulis dari Kami.",
      "Penggunaan merek dan logo Piposmart di materi promosi mitra wajib mengikuti panduan identitas resmi Piposmart.",
    ],
  },
  {
    id: "akun-keamanan",
    title: "Akun, Keamanan & Otorisasi Karyawan",
    paragraphs: [
      "Pemilik akun bertanggung jawab penuh atas seluruh aktivitas yang terjadi melalui akun utama maupun akun karyawan yang dibuat melalui fitur otorisasi akses di aplikasi Piposmart.",
      "Anda wajib menjaga kerahasiaan kata sandi, kode verifikasi OTP, serta perangkat kasir yang dipakai untuk mengakses layanan.",
    ],
    bullets: [
      "Segera hubungi layanan pelanggan resmi kami apabila Anda mencurigai adanya akses tanpa izin pada akun outlet Anda.",
      "Batas jumlah akun karyawan mengikuti ketentuan paket berlangganan yang aktif (Basic, Business, atau Pro).",
    ],
  },
  {
    id: "layanan-langganan",
    title: "Paket Berlangganan, Tarif & Penggunaan Wajar",
    paragraphs: [
      "Layanan Piposmart tersedia dalam skema uji coba gratis 14 hari serta paket berlangganan tahunan/berkala sesuai daftar harga resmi yang tercantum di website dan aplikasi.",
      "Pemilik usaha laundry bertanggung jawab menetapkan daftar layanan dan harga kepada pelanggannya sendiri secara wajar serta dilarang melakukan manipulasi sistem transaksi atau menggunakan layanan untuk aktivitas yang melanggar hukum.",
    ],
    bullets: [
      "Pembayaran langganan dilakukan melalui kanal resmi PT Piposmart Digital Indonesia; perpanjangan memastikan kelanjutan sinkronisasi data cloud dan fitur laporan.",
      "Perangkat kasir (POS Android, printer bluetooth thermal, dan kertas struk) mengikuti garansi serta ketersediaan stok saat pemesanan.",
    ],
  },
  {
    id: "batasan-tanggung-jawab",
    title: "Ketersediaan Layanan & Batasan Tanggung Jawab",
    paragraphs: [
      'Layanan aplikasi dan dashboard berbasis cloud disediakan "sebagaimana adanya" (as is). Kami senantiasa melakukan pemeliharaan dan pencadangan rutin untuk menjaga keandalan operasional outlet juragan, namun tidak menjamin layanan akan selalu bebas dari gangguan jaringan internet maupun kendala pihak ketiga di luar kendali Kami.',
      "PT Piposmart Digital Indonesia tidak bertanggung jawab atas kerugian tidak langsung akibat kelalaian menjaga perangkat, akses karyawan, maupun kesalahan input nominal transaksi oleh pengguna di outlet.",
    ],
  },
  {
    id: "hukum-perubahan",
    title: "Pembaruan Ketentuan & Hukum yang Berlaku",
    paragraphs: [
      "Kami dapat memperbarui Syarat & Ketentuan maupun rincian lisensi ini sewaktu-waktu seiring pengembangan fitur dan ketentuan regulasi. Perubahan mulai berlaku sejak dipublikasikan di halaman /snk/terms.",
      "Syarat dan Ketentuan ini diatur dan ditafsirkan berdasarkan hukum Negara Kesatuan Republik Indonesia.",
    ],
  },
];

export default function SnkTermsPage() {
  return (
    <LegalDocumentView
      badge="S&K & LISENSI RESMI"
      title="Syarat & Ketentuan"
      subtitle="Ketentuan penggunaan website, lisensi resmi aplikasi kasir laundry, dan aturan berlangganan Piposmart."
      updatedAt="Diperbarui: Desember 2026"
      summary="Dokumen ini mengatur hak dan kewajiban pengguna serta lisensi resmi pemakaian sistem kasir dan manajemen laundry Piposmart yang dikelola oleh PT Piposmart Digital Indonesia."
      sections={SECTIONS}
      companionHref="/snk/privacy-policy"
      companionLabel="Baca Kebijakan Privasi"
    />
  );
}
