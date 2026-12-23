import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import FeatureIcon from "@/components/playful/FeatureIcon";
import { PlayfulPageCta } from "@/components/playful/PageChrome";
import { getSolutionPage, getSolutionPages, LINKS } from "@/components/playful/siteData";
import { getLocale } from "@/lib/locale";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const sol = getSolutionPage(slug, locale);
  if (!sol) {
    return { title: locale === "en" ? "Business Solution" : "Solusi Bisnis Piposmart" };
  }
  return {
    title: `${sol.label} — Piposmart`,
    description: sol.desc,
  };
}

export default async function SolutionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getLocale();
  const isEn = locale === "en";
  const sol = getSolutionPage(slug, locale);

  if (!sol) {
    redirect("/solusi");
  }

  const others = getSolutionPages(locale).filter((item) => item.slug !== sol.slug);

  return (
    <div className="fd-page sd-page">
      <main>
        <section className="fd-hero">
          <div className="fd-hero-grid">
            <div className="fd-hero-copy">
              <Link className="fd-back" href="/solusi">
                <ArrowLeft size={15} strokeWidth={2.4} aria-hidden="true" />
                <span>{isEn ? "All Business Solutions" : "Semua Solusi Bisnis"}</span>
              </Link>
              <h1>
                <span className="fd-eyebrow sd-eyebrow">
                  <FeatureIcon name={sol.icon} />
                  <span>{sol.label}</span>
                </span>
                <span className="fd-headline">{sol.headline}</span>
              </h1>
              <p className="fd-sub">{sol.desc}</p>
              <ul className="sol-bullets sd-bullets">
                {sol.bullets.map((b) => (
                  <li key={b}>
                    <i aria-hidden="true">✓</i>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="fd-cta">
                <a
                  className="fd-btn-outline"
                  href={LINKS.playStore}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {isEn ? "14-Day Free Trial" : "Coba Gratis 14 Hari"}
                </a>
                <a
                  className="fd-btn-solid"
                  href={LINKS.whatsappDemo}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {isEn ? "Schedule Demo" : "Jadwalkan Demo"}
                </a>
              </div>
            </div>

            <div className="fd-hero-media sd-hero-media">
              <div className="fd-hero-backdrop" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sol.image} alt={`${sol.label} - ${sol.headline}`} className="fd-hero-img sd-hero-img" />
            </div>
          </div>
        </section>

        <section className="fd-other" aria-labelledby="sd-other-judul">
          <h2 id="sd-other-judul">
            {isEn ? "Explore other laundry solutions" : "Solusi Bisnis Piposmart lainnya"}
          </h2>
          <ul className="fd-pills">
            {others.map((other) => (
              <li key={other.slug}>
                <Link href={`/solusi/${other.slug}`} className="fd-pill">
                  <span className="fd-pill-ic" aria-hidden="true">
                    <FeatureIcon name={other.icon} />
                  </span>
                  <span>{other.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <PlayfulPageCta locale={locale} />
    </div>
  );
}
