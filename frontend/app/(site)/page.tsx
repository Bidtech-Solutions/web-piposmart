import Coverage from "@/components/home/Coverage";
import FeatureCards from "@/components/home/FeatureCards";
import Hero from "@/components/home/Hero";
import PartnerWall from "@/components/home/PartnerWall";
import PromoCards from "@/components/home/PromoCards";
import Showcase from "@/components/home/Showcase";
import FinalCta from "@/components/shared/FinalCta";
import { postsApi, safe } from "@/lib/api";
import { getI18n } from "@/lib/locale";

export default async function HomePage() {
  const { locale, t } = await getI18n();
  const empty = { data: [], page: 1, limit: 10, total: 0 };

  let promos = await safe(postsApi.list(locale, 1, 10, true), empty);
  if (promos.data.length === 0 && locale !== "id") {
    promos = await safe(postsApi.list("id", 1, 10, true), empty);
  }

  return (
    <>
      <Hero t={t} />
      <PromoCards t={t} posts={promos.data} />
      <Showcase t={t} />
      <Coverage t={t} />
      <FeatureCards t={t} />
      <PartnerWall t={t} />
      <FinalCta t={t} />
    </>
  );
}
