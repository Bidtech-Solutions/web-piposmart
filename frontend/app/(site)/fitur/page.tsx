import type { Metadata } from "next";
import Link from "next/link";

import FeatureSlider from "@/components/features/FeatureSlider";
import { PlayfulPageCta, PlayfulPageHero } from "@/components/playful/PageChrome";
import { getI18n, getLocale } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "All Piposmart Features" : "Semua Fitur Piposmart",
    description:
      locale === "en"
        ? "Explore all operational features, cashier workflows, customer deposits, and automated reports."
        : "Aplikasi kasir laundry pintar: kelola layanan, kasir, deposit pelanggan, dan laporan usaha otomatis.",
  };
}

export default async function FiturPage() {
  const { locale, t } = await getI18n();
  const isEn = locale === "en";

  return (
    <div>
      <PlayfulPageHero
        heroClass="fitur-hero"
        locale={locale}
        topSlot={
          <Link className="fitur-back" href="/">
            {isEn ? "Back to home" : "Kembali ke beranda"}
          </Link>
        }
        title={isEn ? "All Piposmart features, inside one app" : "Semua fitur Piposmart, dalam satu aplikasi"}
        subtitle={
          isEn
            ? "Your business solution: smart laundry POS managing transactions, customers, and reports automatically, fast and efficiently."
            : "Solusi bisnismu: gunakan Piposmart sebagai kasir laundry pintar. Kelola transaksi, pelanggan, dan laporan dengan mudah — semua serba otomatis, cepat, dan efisien dalam satu sistem."
        }
      />

      {/* Slider 9 fitur seperti "Lihat Semua Fitur" di piposmart.com, dengan warna merah situs ini. */}
      <main className="fitur-slides">
        <FeatureSlider t={t} />
      </main>

      <PlayfulPageCta locale={locale} />
    </div>
  );
}
