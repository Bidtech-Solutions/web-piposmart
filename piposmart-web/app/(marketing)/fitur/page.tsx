import type { Metadata } from "next";
import Link from "next/link";

import FeatureSlider from "@/components/features/FeatureSlider";
import { PlayfulPageCta, PlayfulPageHero } from "@/components/playful/PageChrome";

export const metadata: Metadata = {
  title: "Semua Fitur Piposmart",
  description:
    "Aplikasi kasir laundry pintar: kelola layanan, kasir, deposit pelanggan, dan laporan usaha otomatis.",
};

export default function FiturPage() {
  return (
    <div>
      <PlayfulPageHero
        heroClass="fitur-hero"
        topSlot={
          <Link className="fitur-back" href="/">
            Kembali ke beranda
          </Link>
        }
        title="Semua fitur Piposmart, dalam satu aplikasi"
        subtitle="Solusi bisnismu: gunakan Piposmart sebagai kasir laundry pintar. Kelola transaksi, pelanggan, dan laporan dengan mudah — semua serba otomatis, cepat, dan efisien dalam satu sistem."
      />

      {/* Slider 9 fitur seperti "Lihat Semua Fitur" di piposmart.com, dengan warna merah situs ini. */}
      <main className="fitur-slides">
        <FeatureSlider />
      </main>

      <PlayfulPageCta />
    </div>
  );
}
