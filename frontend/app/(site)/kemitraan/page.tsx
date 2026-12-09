import type { Metadata } from "next";

import BenefitCarousel from "@/components/partnership/BenefitCarousel";
import ContactBanner from "@/components/partnership/ContactBanner";
import ContactSection from "@/components/partnership/ContactSection";
import PartnerShowcase from "@/components/partnership/PartnerShowcase";
import PartnershipHero from "@/components/partnership/PartnershipHero";
import PartnershipStats from "@/components/partnership/PartnershipStats";
import { getI18n } from "@/lib/locale";
import { routes } from "@/lib/nav";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.partnershipPage.meta.title,
    description: t.partnershipPage.meta.description,
    alternates: { canonical: routes.partnership },
  };
}

export default async function PartnershipPage() {
  const { t } = await getI18n();
  return (
    <>
      <PartnershipHero t={t} />
      <PartnershipStats labels={t.partnershipPage.stats} />
      <BenefitCarousel t={t} />
      <PartnerShowcase t={t} />
      <ContactBanner t={t} />
      <ContactSection t={t} />
    </>
  );
}
