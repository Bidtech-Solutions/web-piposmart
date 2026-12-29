import type { Metadata } from "next";

import LegalDocumentView, { type LegalSection } from "@/components/playful/LegalDocumentView";
import { getLocale } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const isEn = locale === "en";
  return {
    title: isEn ? "Terms, Conditions & Software License" : "Syarat & Ketentuan serta Lisensi",
    description: isEn
      ? "Official Terms, Conditions, and Application Usage License of Piposmart (PT Piposmart Digital Indonesia)."
      : "Syarat, Ketentuan Penggunaan, dan Lisensi Resmi Aplikasi Kasir Laundry Piposmart (PT Piposmart Digital Indonesia).",
  };
}

const SECTIONS_ID: LegalSection[] = [
  {
    id: "definisi-persetujuan",
    title: "Definisi & Persetujuan Pengguna",
    paragraphs: [
      "Syarat dan Ketentuan ini merupakan perjanjian hukum yang sah antara Anda sebagai pemilik usaha/pengelola outlet laundry maupun pengunjung situs web (\"Pengguna\") dan PT Piposmart Digital Indonesia yang berkedudukan di Batam, Kepulauan Riau (\"Piposmart\" atau \"Kami\").",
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
      "Layanan aplikasi dan dashboard berbasis cloud disediakan \"sebagaimana adanya\" (as is). Kami senantiasa melakukan pemeliharaan dan pencadangan rutin untuk menjaga keandalan operasional outlet juragan, namun tidak menjamin layanan akan selalu bebas dari gangguan jaringan internet maupun kendala pihak ketiga di luar kendali Kami.",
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

const SECTIONS_EN: LegalSection[] = [
  {
    id: "definitions-consent",
    title: "Definitions & User Agreement",
    paragraphs: [
      "These Terms and Conditions form a legally binding agreement between you as a laundry business owner, staff operator, or website visitor (\"User\") and PT Piposmart Digital Indonesia, domiciled in Batam, Riau Islands, Indonesia (\"Piposmart\" or \"We\").",
      "By accessing piposmart.com, downloading the Piposmart app, creating an account, or using our laundry cashier and operations platform, you confirm that you have read, understood, and agreed to these terms.",
    ],
  },
  {
    id: "license-ip",
    title: "Software Usage License & Intellectual Property",
    paragraphs: [
      "While your free trial or paid subscription remains active, PT Piposmart Digital Indonesia grants you a limited, non-exclusive, non-transferable, and revocable license to use the Piposmart software solely for your registered laundry operations.",
      "All mobile and web software, source code, UI designs, trademarks, logos, copyrights, and documentation remain the exclusive intellectual property of PT Piposmart Digital Indonesia under Indonesian law.",
    ],
    bullets: [
      "Each license applies strictly to the laundry outlets and branches registered under your account.",
      "Users may not copy, modify, reverse-engineer, redistribute, or sublicense Piposmart software without prior written consent.",
      "Partner use of Piposmart branding must follow official Piposmart brand guidelines.",
    ],
  },
  {
    id: "account-security",
    title: "Account Security & Staff Permissions",
    paragraphs: [
      "Account owners are fully responsible for all activity performed under their primary account and any staff sub-accounts configured via role permissions.",
      "You are responsible for safeguarding passwords, OTP verification codes, and POS hardware used to access the service.",
    ],
    bullets: [
      "Contact our official support team immediately if you suspect unauthorized access to your outlet account.",
      "Staff account quotas follow your active subscription plan (Basic, Business, or Pro).",
    ],
  },
  {
    id: "subscriptions-usage",
    title: "Subscriptions, Pricing & Fair Use",
    paragraphs: [
      "Piposmart offers a 14-day free trial and annual/periodic subscription plans listed on our official Pricing page.",
      "Outlet owners independently configure their laundry service prices and are prohibited from manipulating transaction records or using the platform for unlawful activities.",
    ],
    bullets: [
      "Subscription payments must go through official PT Piposmart Digital Indonesia channels to keep cloud sync and reporting active.",
      "Hardware devices (POS terminals, Bluetooth thermal printers, paper rolls) follow applicable warranty and order terms.",
    ],
  },
  {
    id: "liability",
    title: "Service Availability & Limitation of Liability",
    paragraphs: [
      "Our cloud software and web services are provided on an \"as is\" basis. While we maintain high uptime and regular backups, we cannot guarantee uninterrupted service across third-party internet networks outside our control.",
      "PT Piposmart Digital Indonesia is not liable for indirect losses resulting from device mismanagement, internal staff misuse, or manual entry errors at the outlet.",
    ],
  },
  {
    id: "governing-law",
    title: "Updates & Governing Law",
    paragraphs: [
      "We may update these Terms, Conditions, and License clauses periodically as features and regulations evolve. Updates take effect once published at /snk/terms.",
      "These terms are governed by and construed in accordance with the laws of the Republic of Indonesia.",
    ],
  },
];

export default async function SnkTermsPage() {
  const locale = await getLocale();
  const isEn = locale === "en";

  return (
    <LegalDocumentView
      locale={locale}
      badge={isEn ? "OFFICIAL TERMS & LICENSE" : "S&K & LISENSI RESMI"}
      title={isEn ? "Terms, Conditions & License" : "Syarat & Ketentuan"}
      subtitle={
        isEn
          ? "Official usage rules, software licensing, and subscription policy for Piposmart Laundry POS."
          : "Ketentuan penggunaan website, lisensi resmi aplikasi kasir laundry, dan aturan berlangganan Piposmart."
      }
      updatedAt={isEn ? "Updated: December 2026" : "Diperbarui: Desember 2026"}
      summary={
        isEn
          ? "This document outlines your rights and obligations as a user along with the official usage license of the Piposmart platform managed by PT Piposmart Digital Indonesia."
          : "Dokumen ini mengatur hak dan kewajiban pengguna serta lisensi resmi pemakaian sistem kasir dan manajemen laundry Piposmart yang dikelola oleh PT Piposmart Digital Indonesia."
      }
      sections={isEn ? SECTIONS_EN : SECTIONS_ID}
      companionHref="/snk/privacy-policy"
      companionLabel={isEn ? "Read Privacy Policy" : "Baca Kebijakan Privasi"}
    />
  );
}
