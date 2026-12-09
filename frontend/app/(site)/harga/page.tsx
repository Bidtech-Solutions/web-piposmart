import type { Metadata } from "next";

import PromoCards from "@/components/home/PromoCards";
import Showcase from "@/components/home/Showcase";
import CompareTable from "@/components/pricing/CompareTable";
import DeviceList from "@/components/pricing/DeviceList";
import PlanCards from "@/components/pricing/PlanCards";
import PricingHero from "@/components/pricing/PricingHero";
import PromoBanner from "@/components/pricing/PromoBanner";
import FinalCta from "@/components/shared/FinalCta";
import { devicesApi, postsApi, safe } from "@/lib/api";
import { getI18n } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.pricingPage.meta.title, description: t.pricingPage.meta.description };
}

export default async function PricingPage() {
  const { locale, t } = await getI18n();
  const emptyPosts = { data: [], page: 1, limit: 10, total: 0 };

  const [initialPromos, devicesRes] = await Promise.all([
    safe(postsApi.list(locale, 1, 10, true), emptyPosts),
    safe(devicesApi.list(), { data: [], total: 0 }),
  ]);

  const promos =
    initialPromos.data.length === 0 && locale !== "id"
      ? await safe(postsApi.list("id", 1, 10, true), emptyPosts)
      : initialPromos;

  return (
    <div className="[--container-site:1280px]">
      <PricingHero t={t} />
      <Showcase t={t} />
      <PlanCards t={t} />
      <PromoBanner t={t} />
      <CompareTable t={t} />
      <DeviceList t={t} devices={devicesRes.data} />
      <div id="promo" className="scroll-mt-[calc(var(--nav-h)+1rem)]">
        <PromoCards t={t} posts={promos.data} />
      </div>
      <FinalCta t={t} />
    </div>
  );
}
