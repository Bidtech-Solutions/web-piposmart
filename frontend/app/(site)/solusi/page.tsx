import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import FeatureIcon from "@/components/playful/FeatureIcon";
import FoamDivider from "@/components/playful/FoamDivider";
import { PlayfulPageCta } from "@/components/playful/PageChrome";
import SpotlightCard from "@/components/playful/react-bits/SpotlightCard";
import { getSolutionPages, LINKS } from "@/components/playful/siteData";
import { getLocale } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "Business Solutions — Piposmart" : "Solusi Bisnis Piposmart",
    description:
      locale === "en"
        ? "Solutions for per-item, kilo, coin, express, hotel & business, and hybrid self-service laundry."
        : "Dari transaksi hingga laporan, semua jadi simpel. Solusi kasir modern untuk laundry satuan, kiloan, koin, express, hotel & bisnis, hingga self-service hybrid.",
  };
}

const STEPS_ID = [
  { no: "1", title: "Order masuk", desc: "Pilih layanan kiloan, satuan, atau paket khusus, detail item dan parfumnya tercatat." },
  { no: "2", title: "Struk terkirim", desc: "Struk digital terintegrasi ke WhatsApp, pelanggan tahu cucian dan tagihannya." },
  { no: "3", title: "Status terpantau", desc: "Orderan dipantau dari antrian hingga selesai, bahkan dari jarak jauh." },
  { no: "4", title: "Laporan tersusun", desc: "Keuntungan, penjualan, pengeluaran, sampai loyalitas pelanggan tersusun otomatis." },
];

const STEPS_EN = [
  { no: "1", title: "Order received", desc: "Choose kilo, per-item, or special packages with garment notes and scent preferences." },
  { no: "2", title: "Receipt sent", desc: "Digital receipt sends via WhatsApp so customers know their total immediately." },
  { no: "3", title: "Status tracked", desc: "Monitor progress from intake through ready-for-pickup from anywhere." },
  { no: "4", title: "Reports ready", desc: "Profit, sales, expenses, and customer loyalty compile automatically." },
];

export default async function SolusiPage() {
  const locale = await getLocale();
  const isEn = locale === "en";
  const solutions = getSolutionPages(locale);
  const steps = isEn ? STEPS_EN : STEPS_ID;

  return (
    <div className="sol-page">
      <section className="sol-hero">
        <div className="sol-hero-grid">
          <div className="sol-hero-copy">
            <h1>{isEn ? "Your Business Solution!" : "Solusi Bisnis Anda!"}</h1>
            <p className="sub">
              {isEn
                ? "From transactions to financial reports, everything runs smoothly. A modern cashier solution helping your laundry earn more every day!"
                : "Dari transaksi hingga laporan, semua jadi simpel. Solusi kasir modern yang bantu bisnis laundry-mu makin untung setiap hari!"}
            </p>
            <div className="cta">
              <a className="btn btn-solid" href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
                {isEn ? "Try Free Now" : "Coba Gratis Sekarang"}
              </a>
              <a className="btn btn-ghost" href={LINKS.whatsappDemo} target="_blank" rel="noopener noreferrer">
                {isEn ? "Consult With Us" : "Konsultasi Dulu"}
              </a>
            </div>
          </div>

          <div className="sol-hero-media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/solusi/solusi-bisnis-hero.webp"
              alt={isEn ? "Piposmart Business Solution" : "Solusi Bisnis Piposmart"}
            />
          </div>
        </div>
        <FoamDivider />
      </section>

      <main>
        <section className="sol-intro" data-reveal>
          <div className="sol-intro-grid">
            <div className="sol-intro-copy">
              <h2>
                {isEn
                  ? "Neat laundry, profitable business, all from one app!"
                  : "Laundry rapi, bisnis untung, semua dari satu aplikasi!"}
              </h2>
              <p>
                {isEn
                  ? "Manage transactions, customers, and financial reports automatically and effortlessly without manual recaps."
                  : "Kelola transaksi, pelanggan, hingga laporan keuangan secara otomatis dan praktis, tanpa ribet."}
              </p>
              <div className="sol-jump">
                {solutions.map((sol) => (
                  <a key={sol.slug} href={`#${sol.slug}`} className="sol-jump-pill">
                    <FeatureIcon name={sol.icon} />
                    <span>{sol.label}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="sol-intro-phone">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/solusi/solusi-bisnis-phone.webp"
                alt={isEn ? "Piposmart mobile app preview" : "Tampilan aplikasi kasir laundry Piposmart"}
                loading="lazy"
              />
            </div>
          </div>
        </section>

        {solutions.map((sol, idx) => (
          <section
            key={sol.slug}
            id={sol.slug}
            className={`sol-band${idx % 2 === 1 ? " is-soft" : ""}`}
            data-reveal
          >
            <div className={`sol-row${idx % 2 === 1 ? " is-rev" : ""}`}>
              <div className="sol-row-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sol.image} alt={sol.label} loading="lazy" />
              </div>

              <div className="sol-row-copy">
                <span className="sol-badge">
                  <FeatureIcon name={sol.icon} />
                  <span>{sol.label}</span>
                </span>
                <h2>{sol.headline}</h2>
                <p className="sol-desc">{sol.desc}</p>
                <ul className="sol-bullets">
                  {sol.bullets.map((b) => (
                    <li key={b}>
                      <i aria-hidden="true">✓</i>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <div className="sol-actions">
                  <a
                    className="fd-btn-solid"
                    href={LINKS.playStore}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {isEn ? "14-Day Free Trial" : "Coba Gratis 14 Hari"}
                  </a>
                  <Link className="fd-btn-outline sol-detail-btn" href={`/solusi/${sol.slug}`}>
                    <span>{isEn ? "See Details" : "Pelajari Solusi"}</span>
                    <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        ))}

        <section className="page-sec sol-steps" data-reveal>
          <h2>{isEn ? "Workflow as simple as this" : "Alurnya sesederhana ini"}</h2>
          <p className="sub">
            {isEn
              ? "From dirty laundry intake to financial reports, every step flows from the same POS entry."
              : "Dari cucian masuk sampai laporan, semua jalan dari transaksi kasir yang sama."}
          </p>

          <div className="langkah">
            {steps.map((st) => (
              <article key={st.no} className="page-card has-spot">
                <SpotlightCard
                  className="page-spot"
                  theme="light"
                  spotlightColor="#ff7d88"
                  intensity={0.85}
                  spotlightSize={320}
                  softness={0.85}
                  borderGlow={0.55}
                  proximity={70}
                  smoothing={0.35}
                >
                  <div>
                    <div className="no">{st.no}</div>
                    <h3>{st.title}</h3>
                    <p>{st.desc}</p>
                  </div>
                </SpotlightCard>
              </article>
            ))}
          </div>
        </section>
      </main>

      <PlayfulPageCta locale={locale} />
    </div>
  );
}
