import type { Metadata } from "next";

import LegalDocumentView, { type LegalSection } from "@/components/playful/LegalDocumentView";
import { getLocale } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const isEn = locale === "en";
  return {
    title: isEn ? "Privacy Policy" : "Kebijakan Privasi",
    description: isEn
      ? "How PT Piposmart Digital Indonesia collects, processes, and protects your business and customer data."
      : "Bagaimana PT Piposmart Digital Indonesia mengumpulkan, mengelola, dan melindungi data outlet serta pelanggan Anda.",
  };
}

const SECTIONS_ID: LegalSection[] = [
  {
    id: "data-dikumpulkan",
    title: "Data yang Kami Kumpulkan",
    paragraphs: [
      "PT Piposmart Digital Indonesia mengumpulkan informasi yang diperlukan agar operasional kasir laundry, pencatatan transaksi, dan pengelolaan website berjalan dengan baik.",
    ],
    bullets: [
      "Data Akun & Outlet: nama pengelola, alamat email, nomor telepon/WhatsApp, nama outlet, serta daftar layanan yang Anda atur.",
      "Data Operasional & Transaksi: catatan pesanan laundry, status pengerjaan, deposit/piutang pelanggan, pengeluaran, dan aktivitas akun karyawan.",
      "Data Formulir & Interaksi Situs: pesan permintaan demo/kemitraan, komentar artikel, serta data perangkat teknis standar saat mengakses situs web.",
    ],
  },
  {
    id: "penggunaan-data",
    title: "Tujuan Penggunaan Data",
    paragraphs: [
      "Seluruh informasi yang dikumpulkan semata-mata dipakai untuk menyediakan layanan terbaik bagi bisnis laundry Anda dan tidak pernah diperjualbelikan kepada pihak ketiga.",
    ],
    bullets: [
      "Menjalankan fungsi inti kasir, pencetakan/pengiriman struk WhatsApp, dan penyusunan tujuh laporan keuangan otomatis.",
      "Memverifikasi akun pemilik maupun otorisasi karyawan serta memproses aktivasi atau perpanjangan paket langganan.",
      "Memberikan dukungan teknis (customer service), peningkatan stabilitas aplikasi, serta informasi pembaruan fitur resmi Piposmart.",
    ],
  },
  {
    id: "keamanan-penyimpanan",
    title: "Keamanan & Penyimpanan Data",
    paragraphs: [
      "Kami menerapkan pengamanan teknis dan prosedural, termasuk koneksi terenkripsi (HTTPS), hashing kata sandi, pemisahan akses berbasis role, serta pencadangan berkala untuk melindungi data dari akses, perubahan, atau pengungkapan tanpa izin.",
      "Meskipun kami terus berupaya menjaga keamanan optimal, transmisi data melalui jaringan internet publik tetap memiliki risiko eksternal sehingga pengguna juga diimbau menjaga kerahasiaan akun serta perangkat masing-masing.",
    ],
  },
  {
    id: "pembagian-data",
    title: "Pembagian Data ke Pihak Ketiga",
    paragraphs: [
      "Piposmart tidak membagikan data pribadi maupun data transaksi outlet Anda kepada pihak luar, kecuali apabila diperlukan untuk:",
    ],
    bullets: [
      "Integrasi layanan yang Anda pilih sendiri, seperti pengiriman struk/notifikasi via WhatsApp atau pemrosesan pembayaran QRIS resmi.",
      "Memenuhi kewajiban hukum, perintah pengadilan, atau permintaan sah dari otoritas pemerintah Republik Indonesia.",
    ],
  },
  {
    id: "hak-pengguna",
    title: "Hak Anda atas Data Pribadi",
    paragraphs: [
      "Anda berhak memperbarui data profil outlet langsung dari aplikasi, mengekspor laporan operasional Anda ke format Excel/PDF, serta meminta penghapusan atau penonaktifan akun melalui tim dukungan resmi kami.",
      "Apabila Anda memiliki pertanyaan atau permintaan terkait Kebijakan Privasi ini, hubungi kami di support@piposmartlaundry.com atau WhatsApp (+62) 811-773-036.",
    ],
  },
];

const SECTIONS_EN: LegalSection[] = [
  {
    id: "data-collected",
    title: "Information We Collect",
    paragraphs: [
      "PT Piposmart Digital Indonesia collects only the information needed to operate your laundry cashier system, cloud synchronization, and website experience smoothly.",
    ],
    bullets: [
      "Account & Outlet Info: owner name, email address, phone/WhatsApp number, outlet name, and configured service catalogs.",
      "Operational & Transaction Data: laundry order records, order progress, customer deposits/receivables, expenses, and staff activity.",
      "Website Forms & Interactions: demo/partnership inquiry details, article comments, and basic technical request metadata.",
    ],
  },
  {
    id: "data-usage",
    title: "How We Use Your Data",
    paragraphs: [
      "Collected information is strictly used to power and improve Piposmart services for your laundry business and is never sold to third parties.",
    ],
    bullets: [
      "Delivering core POS features, physical/WhatsApp receipts, and seven automated business and financial reports.",
      "Verifying account ownership, staff permissions, and processing subscription activations or renewals.",
      "Providing responsive customer support, system reliability improvements, and official product updates.",
    ],
  },
  {
    id: "data-security",
    title: "Data Security & Storage",
    paragraphs: [
      "We apply technical and organizational safeguards including encrypted HTTPS transport, password hashing, role-based access control, and routine backups to prevent unauthorized access or disclosure.",
      "Because internet transmission carries inherent external risks, users are also responsible for securing their login credentials and outlet devices.",
    ],
  },
  {
    id: "third-parties",
    title: "Third-Party Sharing",
    paragraphs: [
      "Piposmart does not share your personal or outlet transaction records with outside parties except when required to:",
    ],
    bullets: [
      "Support integrations you actively trigger, such as WhatsApp receipt delivery or official QRIS payment verification.",
      "Comply with applicable Indonesian laws, court orders, or lawful government requests.",
    ],
  },
  {
    id: "user-rights",
    title: "Your Data Rights",
    paragraphs: [
      "You may update outlet profile data directly inside the app, export operational reports to Excel/PDF, or request account deactivation/deletion through our official support channels.",
      "For privacy questions or requests, reach us at support@piposmartlaundry.com or WhatsApp (+62) 811-773-036.",
    ],
  },
];

export default async function SnkPrivacyPolicyPage() {
  const locale = await getLocale();
  const isEn = locale === "en";

  return (
    <LegalDocumentView
      locale={locale}
      badge={isEn ? "DATA PROTECTION" : "PERLINDUNGAN DATA"}
      title={isEn ? "Privacy Policy" : "Kebijakan Privasi"}
      subtitle={
        isEn
          ? "How PT Piposmart Digital Indonesia collects, secures, and manages your outlet and customer information."
          : "Komitmen PT Piposmart Digital Indonesia dalam menjaga keamanan dan kerahasiaan data outlet maupun pelanggan."
      }
      updatedAt={isEn ? "Updated: December 2026" : "Diperbarui: Desember 2026"}
      summary={
        isEn
          ? "This Privacy Policy explains how personal and operational information is handled across the Piposmart website and mobile POS application."
          : "Kebijakan Privasi ini menjelaskan tata cara pengumpulan, penggunaan, penyimpanan, dan perlindungan data pribadi pengguna situs web maupun aplikasi kasir Piposmart."
      }
      sections={isEn ? SECTIONS_EN : SECTIONS_ID}
      companionHref="/snk/terms"
      companionLabel={isEn ? "Read Terms & License" : "Baca Syarat & Ketentuan"}
    />
  );
}
