import type { Metadata } from "next";

import MitraForm from "@/components/playful/MitraForm";
import { PlayfulPageCta, PlayfulPageHero } from "@/components/playful/PageChrome";
import SpotlightCard from "@/components/playful/react-bits/SpotlightCard";
import { PARTNER_LOGOS } from "@/components/playful/siteData";
import { getLocale } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "Partnership" : "Kemitraan Piposmart",
    description:
      locale === "en"
        ? "Grow with Piposmart. Partner with trusted outlets and teams building modern laundry services."
        : "Bersama partner terpercaya, menciptakan layanan laundry yang modern dan profesional.",
  };
}

export default async function KemitraanPage() {
  const locale = await getLocale();
  const isEn = locale === "en";

  const benefits = isEn
    ? [
        {
          title: "A product outlets actually use",
          desc: "A complete laundry POS with customer deposits, WhatsApp receipts, and seven automatic reports. Partners offer real operational value.",
          icon: (
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="16" r="7" />
                <path d="M6 41c1.5-7 6.5-10.5 12-10.5S28.5 34 30 41" />
                <path d="M33 12a7 7 0 0 1 0 13M37 31c3.4 1.6 5.4 4.8 6 10" />
              </g>
            </svg>
          ),
        },
        {
          title: "Fits multiple laundry types",
          desc: "Kilo, per-item & dry clean, shoe care, self-service, through hotels & boarding houses. One system serving many business segments.",
          icon: (
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 21h32l-3.4 19a4 4 0 0 1-4 3.2H15.4a4 4 0 0 1-4-3.2L8 21Z" />
                <path d="M16 21l4-9a5.5 5.5 0 0 1 8 0l4 9" />
                <path d="M16 30v7M24 30v7M32 30v7" />
              </g>
            </svg>
          ),
        },
        {
          title: "Easy to get started",
          desc: "Every prospective outlet gets a 14-day free trial and scheduled live demo so they experience the workflow before subscribing.",
          icon: (
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 5h22v34l-3.7-2.7L23.7 39 20 36.3 16.3 39 12.7 36.3 9 39V5Z" />
                <path d="M15 15h10M15 21h10M15 27h6" />
                <path d="M31 30h6a4 4 0 0 1 4 4v3l-4-2.4h-6a4 4 0 0 1-4-4v-.6a4 4 0 0 1 4-4Z" />
              </g>
            </svg>
          ),
        },
      ]
    : [
        {
          title: "Produk yang memang dipakai",
          desc: "Aplikasi kasir laundry dengan deposit, struk WhatsApp, dan tujuh laporan otomatis. Mitra menawarkan sesuatu yang jelas manfaatnya buat outlet.",
          icon: (
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="16" r="7" />
                <path d="M6 41c1.5-7 6.5-10.5 12-10.5S28.5 34 30 41" />
                <path d="M33 12a7 7 0 0 1 0 13M37 31c3.4 1.6 5.4 4.8 6 10" />
              </g>
            </svg>
          ),
        },
        {
          title: "Cocok banyak jenis laundry",
          desc: "Kiloan, satuan dan dry clean, sepatu, self service, sampai hotel dan kos. Satu produk untuk banyak segmen usaha.",
          icon: (
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 21h32l-3.4 19a4 4 0 0 1-4 3.2H15.4a4 4 0 0 1-4-3.2L8 21Z" />
                <path d="M16 21l4-9a5.5 5.5 0 0 1 8 0l4 9" />
                <path d="M16 30v7M24 30v7M32 30v7" />
              </g>
            </svg>
          ),
        },
        {
          title: "Mulai tanpa ribet",
          desc: "Ada coba gratis 14 hari dan demo yang bisa dijadwalkan, jadi calon pengguna bisa merasakan dulu sebelum berlangganan.",
          icon: (
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 5h22v34l-3.7-2.7L23.7 39 20 36.3 16.3 39 12.7 36.3 9 39V5Z" />
                <path d="M15 15h10M15 21h10M15 27h6" />
                <path d="M31 30h6a4 4 0 0 1 4 4v3l-4-2.4h-6a4 4 0 0 1-4-4v-.6a4 4 0 0 1 4-4Z" />
              </g>
            </svg>
          ),
        },
      ];

  return (
    <div>
      <PlayfulPageHero
        locale={locale}
        title={isEn ? "Grow together with Piposmart" : "Tumbuh bareng Piposmart"}
        subtitle={
          isEn
            ? "With trusted partners, building modern and professional laundry operations across Indonesia."
            : "Bersama partner terpercaya, menciptakan layanan laundry yang modern dan profesional."
        }
      />

      <main className="page-main">
        <section className="page-sec" data-reveal>
          <h2>{isEn ? "Why partner with Piposmart" : "Kenapa jadi mitra Piposmart"}</h2>
          <p className="sub">
            {isEn
              ? "Piposmart powers daily cashier and operations at partner outlets. Tell us your goals and we'll craft the right partnership model."
              : "Piposmart dipakai partner laundry untuk kasir dan operasional hariannya. Ceritakan kebutuhan juragan, tim kami bantu carikan bentuk kemitraannya."}
          </p>

          <div className="page-grid">
            {benefits.map((b) => (
              <article key={b.title} className="page-card has-spot">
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
                    <span className="page-ic">{b.icon}</span>
                    <h3>{b.title}</h3>
                    <p>{b.desc}</p>
                  </div>
                </SpotlightCard>
              </article>
            ))}
          </div>
        </section>

        <section className="page-sec" data-reveal>
          <h2>{isEn ? "Our Partners" : "Partner Kami"}</h2>
          <p className="sub">
            {isEn
              ? "Together with trusted partners, delivering modern and professional laundry service."
              : "Bersama partner terpercaya, menciptakan layanan laundry yang modern dan profesional."}
          </p>

          <div className="partner-grid">
            {PARTNER_LOGOS.map((p) => (
              <div key={p.name} className="partner-cell">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt={`Logo partner ${p.name}`} loading="lazy" />
              </div>
            ))}
          </div>
        </section>

        <section className="page-sec" data-reveal>
          <h2>{isEn ? "Interested in partnering?" : "Minat jadi mitra"}</h2>
          <p className="sub">
            {isEn
              ? "Fill out this short form. Submitting opens official Piposmart WhatsApp with your details pre-filled."
              : "Isi singkat saja. Tombolnya membuka WhatsApp resmi Piposmart dengan pesan yang sudah terisi, tinggal kirim."}
          </p>
          <MitraForm locale={locale} />
        </section>
      </main>

      <PlayfulPageCta locale={locale} />
    </div>
  );
}
