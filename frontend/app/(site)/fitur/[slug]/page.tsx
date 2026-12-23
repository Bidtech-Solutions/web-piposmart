import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import FeatureIcon from "@/components/playful/FeatureIcon";
import { PlayfulPageCta } from "@/components/playful/PageChrome";
import SpotlightCard from "@/components/playful/react-bits/SpotlightCard";
import { getFeaturePage, getFeaturePages, LINKS } from "@/components/playful/siteData";
import { getLocale } from "@/lib/locale";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const feat = getFeaturePage(slug, locale);
  if (!feat) {
    return { title: locale === "en" ? "Feature Detail" : "Detail Fitur Piposmart" };
  }
  return {
    title: `${feat.eyebrow} — Piposmart`,
    description: feat.sub,
  };
}

export default async function FeatureDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getLocale();
  const isEn = locale === "en";
  const feat = getFeaturePage(slug, locale);

  if (!feat) {
    redirect("/fitur");
  }

  const others = getFeaturePages(locale).filter((item) => item.slug !== feat.slug);

  return (
    <div className="fd-page">
      <main>
        <section className="fd-hero">
          <div className="fd-hero-grid">
            <div className="fd-hero-copy">
              <Link className="fd-back" href="/fitur">
                <ArrowLeft size={15} strokeWidth={2.4} aria-hidden="true" />
                <span>{isEn ? "All Features" : "Semua Fitur"}</span>
              </Link>
              <h1>
                <span className="fd-eyebrow">{feat.eyebrow}</span>
                <span className="fd-headline">{feat.headline}</span>
              </h1>
              <p className="fd-sub">{feat.sub}</p>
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

            <div className="fd-hero-media">
              <div className="fd-hero-backdrop" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={feat.heroImage}
                alt={`${feat.eyebrow} - ${feat.headline}`}
                className="fd-hero-img"
              />
            </div>
          </div>
        </section>

        <section className="fd-showcase">
          <div className="fd-showcase-grid">
            <div
              className={`mini-phone fd-phone${feat.phoneMedia.kind === "video" ? " is-video" : " is-cropped"}`}
            >
              <div className="mini-screen">
                {feat.phoneMedia.kind === "video" ? (
                  <video
                    className="fd-phone-media"
                    src={feat.phoneMedia.src}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    aria-label={feat.eyebrow}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    className="fd-phone-media"
                    src={feat.phoneMedia.src}
                    alt={feat.eyebrow}
                    loading="lazy"
                  />
                )}
              </div>
            </div>

            <ul className="fd-cards-grid">
              {feat.cards.map((card) => (
                <li key={card.title} className="wash-card has-spot fd-card-wrap">
                  <SpotlightCard
                    className="wash-spot"
                    theme="light"
                    spotlightColor="#ff7d88"
                    intensity={0.85}
                    spotlightSize={320}
                    softness={0.85}
                    borderGlow={0.55}
                    proximity={70}
                    smoothing={0.35}
                  >
                    <div className="wash-inner fd-card-inner">
                      <div className="wc-top">
                        <span className="wc-icon fd-wc-icon" aria-hidden="true">
                          <FeatureIcon name={card.icon} />
                        </span>
                        <b>{card.title}</b>
                      </div>
                      <span className="wash-desc">{card.desc}</span>
                    </div>
                  </SpotlightCard>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="fd-other" aria-labelledby="fd-other-judul">
          <h2 id="fd-other-judul">
            {isEn ? "Explore other Piposmart features" : "Fitur Piposmart lainnya"}
          </h2>
          <ul className="fd-pills">
            {others.map((other) => (
              <li key={other.slug}>
                <Link href={`/fitur/${other.slug}`} className="fd-pill">
                  <span className="fd-pill-ic" aria-hidden="true">
                    <FeatureIcon name={other.cards[0]?.icon ?? "sliders"} />
                  </span>
                  <span>{other.eyebrow}</span>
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
