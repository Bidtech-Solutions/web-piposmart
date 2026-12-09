import type { Metadata } from "next";
import { notFound } from "next/navigation";

import FeatureHero from "@/components/features/FeatureHero";
import FeaturePoints from "@/components/features/FeaturePoints";
import RelatedFeatures from "@/components/features/RelatedFeatures";
import FinalCta from "@/components/shared/FinalCta";
import { featureIcons } from "@/lib/featureIcons";
import { featureAssets, featureHref, featureSlugs, isFeatureSlug } from "@/lib/features";
import { getI18n } from "@/lib/locale";

// URL publik /fitur-<slug> di-rewrite ke route ini (next.config.ts).
export const dynamicParams = false;

export function generateStaticParams() {
  return featureSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/fitur/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!isFeatureSlug(slug)) return {};
  const { t } = await getI18n();
  const item = t.featureDetail.items[slug];
  return {
    title: item.title,
    description: item.body,
    alternates: { canonical: featureHref(slug) },
  };
}

export default async function FeatureDetailPage({ params }: PageProps<"/fitur/[slug]">) {
  const { slug } = await params;
  if (!isFeatureSlug(slug)) notFound();

  const { t } = await getI18n();
  const item = t.featureDetail.items[slug];
  const assets = featureAssets[slug];

  return (
    <div className="bg-white">
      <FeatureHero t={t} title={item.title} subtitle={item.subtitle} body={item.body} image={assets.hero} />
      <FeaturePoints title={item.title} blocks={item.blocks} icons={featureIcons[slug]} video={assets.video} image={assets.content} />
      <RelatedFeatures title={t.featureDetail.related} labels={t.nav.featureLinks} current={slug} />
      <FinalCta t={t} />
    </div>
  );
}
