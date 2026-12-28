import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import FeatureHero from "@/components/features/FeatureHero";
import FeaturePoints from "@/components/features/FeaturePoints";
import FeatureIcon from "@/components/playful/FeatureIcon";
import { PlayfulPageCta } from "@/components/playful/PageChrome";
import { getFeaturePage, getFeaturePages, LINKS } from "@/components/playful/siteData";
import { featureIcons } from "@/lib/featureIcons";
import { featureAssets, isFeatureSlug } from "@/lib/features";
import { getI18n } from "@/lib/locale";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const feat = getFeaturePage(slug, locale);
  if (!feat) {
    return { title: locale === "en" ? "Feature Detail" : "Detail Fitur Piposmart" };
  }
  const baseSlug = feat.slug.replace(/^fitur-/, "");
  const dictItem = isFeatureSlug(baseSlug) ? t.featureDetail.items[baseSlug] : undefined;
  return {
    title: `${dictItem?.title ?? feat.eyebrow} — Piposmart`,
    description: dictItem?.body ?? feat.sub,
  };
}

export default async function FeatureDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const isEn = locale === "en";
  const feat = getFeaturePage(slug, locale);

  if (!feat) {
    redirect("/fitur");
  }

  const baseSlug = feat.slug.replace(/^fitur-/, "");
  const validSlug = isFeatureSlug(baseSlug);
  const dictItem = validSlug ? t.featureDetail.items[baseSlug] : undefined;
  const assets = validSlug ? featureAssets[baseSlug] : undefined;
  const eyebrow = dictItem?.title ?? feat.eyebrow;
  const headline = dictItem?.subtitle ?? feat.headline;
  const sub = dictItem?.body ?? feat.sub;
  const cards = dictItem ? dictItem.blocks : feat.cards.map((c) => ({ title: c.title, body: c.desc }));
  const cardIcons = featureIcons[baseSlug] ?? [];

  const others = getFeaturePages(locale).filter((item) => item.slug !== feat.slug);

  return (
    <div className="fd-page">
      <main>
        <FeatureHero
          t={t}
          title={eyebrow}
          subtitle={headline}
          body={sub}
          image={assets?.hero}
          icon={feat.icon ?? "sliders"}
          ctaHref={LINKS.playStore}
          demoHref={LINKS.whatsappDemo}
          compact
          topSlot={
            <Link className="fd-back fd-back-inline" href="/fitur">
              <ArrowLeft size={15} strokeWidth={2.4} aria-hidden="true" />
              <span>{isEn ? "All Features" : "Semua Fitur"}</span>
            </Link>
          }
        />

        <div className="bg-[#f6f7f9] pb-8 pt-4">
          <FeaturePoints
            title={eyebrow}
            heading={eyebrow}
            soft
            blocks={cards}
            icons={cardIcons}
            image={assets?.content}
          />
        </div>

        <section className="fd-other" aria-labelledby="fd-other-judul">
          <h2 id="fd-other-judul">{t.featureDetail.related}</h2>
          <ul className="fd-pills">
            {others.map((other) => {
              const otherBase = other.slug.replace(/^fitur-/, "");
              const otherDict = isFeatureSlug(otherBase) ? t.featureDetail.items[otherBase] : undefined;
              return (
                <li key={other.slug}>
                  <Link href={`/fitur/${other.slug}`} className="fd-pill">
                    <span className="fd-pill-ic" aria-hidden="true">
                      <FeatureIcon name={other.icon ?? other.cards[0]?.icon ?? "sliders"} />
                    </span>
                    <span>{otherDict?.title ?? other.eyebrow}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      <PlayfulPageCta locale={locale} />
    </div>
  );
}
