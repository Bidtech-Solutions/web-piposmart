import type { Locale } from "@/i18n";
import FoamDivider from "./FoamDivider";
import { LINKS } from "./siteData";

export function LaundryCtaDecor() {
  return (
    <div className="cta-laundry-decor" aria-hidden="true">
      <span className="cl-b cl-b1" />
      <span className="cl-b cl-b2" />
      <span className="cl-b cl-b3" />
      <span className="cl-b cl-b4" />
      <span className="cl-b cl-b5" />
      <svg className="cl-foam" viewBox="0 0 1200 110" preserveAspectRatio="none">
        <path
          fill="rgba(255, 255, 255, 0.12)"
          d="M0,62 C110,18 220,96 340,56 C460,16 560,88 680,48 C810,8 920,86 1040,46 C1120,20 1165,42 1200,56 L1200,110 L0,110 Z"
        />
        <path
          fill="rgba(255, 255, 255, 0.08)"
          d="M0,78 C140,44 260,104 410,72 C560,40 690,98 840,66 C980,36 1090,82 1200,64 L1200,110 L0,110 Z"
        />
      </svg>
    </div>
  );
}

export function PlayfulPageHero({
  title,
  subtitle,
  locale,
  topSlot,
  heroClass = "page-hero",
}: {
  title: string;
  subtitle: string;
  locale: Locale;
  topSlot?: React.ReactNode;
  heroClass?: "page-hero" | "fitur-hero";
}) {
  return (
    <section className={heroClass}>
      {topSlot}
      <h1>{title}</h1>
      <p className="sub">{subtitle}</p>
      <div className="cta">
        <a className="btn btn-solid" href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
          {locale === "en" ? "14-Day Free Trial" : "Coba Gratis 14 Hari"}
        </a>
        <a className="btn btn-ghost" href={LINKS.whatsappDemo} target="_blank" rel="noopener noreferrer">
          {locale === "en" ? "Schedule Demo" : "Jadwalkan Demo"}
        </a>
      </div>
      <FoamDivider />
    </section>
  );
}

export function PlayfulPageCta({ locale }: { locale: Locale }) {
  return (
    <section className="page-cta">
      <div className="panel laundry-cta" data-reveal>
        <LaundryCtaDecor />
        <h2>{locale === "en" ? "Start Piposmart now, FREE!" : "Mulai Piposmart sekarang, GRATIS!"}</h2>
        <p>
          {locale === "en"
            ? "Experience complete tools and services to run every type of laundry business. Start a 14-day free trial or book a demo first."
            : "Rasakan fitur dan layanan lengkap untuk mengelola segala jenis laundry juragan. Coba gratis 14 hari, atau jadwalkan demo dulu."}
        </p>
        <div className="tombol">
          <a href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
            {locale === "en" ? "14-Day Free Trial" : "Coba Gratis 14 Hari"}
          </a>
          <a className="garis" href={LINKS.whatsappDemo} target="_blank" rel="noopener noreferrer">
            {locale === "en" ? "Schedule Demo" : "Jadwalkan Demo"}
          </a>
        </div>
      </div>
    </section>
  );
}
