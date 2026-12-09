import type { Metadata } from "next";

import AllFeaturesBanner from "@/components/features/AllFeaturesBanner";
import FeatureSlider from "@/components/features/FeatureSlider";
import FinalCta from "@/components/shared/FinalCta";
import { getI18n } from "@/lib/locale";
import { routes } from "@/lib/nav";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.featuresPage.meta.title,
    description: t.featuresPage.meta.description,
    alternates: { canonical: routes.features },
  };
}

export default async function AllFeaturesPage() {
  const { t } = await getI18n();
  return (
    <div className="bg-white">
      <AllFeaturesBanner title={t.featuresPage.title} subtitle={t.featuresPage.subtitle} />
      <FeatureSlider t={t} />
      <FinalCta t={t} />
    </div>
  );
}
