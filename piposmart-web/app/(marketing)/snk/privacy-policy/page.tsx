import type { Metadata } from "next";

import LegalDocumentView, { type LegalSection } from "@/components/playful/LegalDocumentView";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Bagaimana PT Piposmart Digital Indonesia mengumpulkan, mengelola, dan melindungi data outlet serta pelanggan Anda.",
};

const SECTIONS: LegalSection[] = [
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

export default function SnkPrivacyPolicyPage() {
  return (
    <LegalDocumentView
      badge="PERLINDUNGAN DATA"
      title="Kebijakan Privasi"
      subtitle="Komitmen PT Piposmart Digital Indonesia dalam menjaga keamanan dan kerahasiaan data outlet maupun pelanggan."
      updatedAt="Diperbarui: Desember 2026"
      summary="Kebijakan Privasi ini menjelaskan tata cara pengumpulan, penggunaan, penyimpanan, dan perlindungan data pribadi pengguna situs web maupun aplikasi kasir Piposmart."
      sections={SECTIONS}
      companionHref="/snk/terms"
      companionLabel="Baca Syarat & Ketentuan"
    />
  );
}
