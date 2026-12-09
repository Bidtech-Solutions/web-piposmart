import type { Metadata } from "next";

import SolutionCta from "@/components/solutions/SolutionCta";
import SolutionDetails from "@/components/solutions/SolutionDetails";
import SolutionHero from "@/components/solutions/SolutionHero";
import SolutionIntro from "@/components/solutions/SolutionIntro";
import { getI18n } from "@/lib/locale";
import { routes } from "@/lib/nav";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.solutionsPage.meta.title,
    description: t.solutionsPage.meta.description,
    alternates: { canonical: routes.solutions },
  };
}

export default async function SolutionsPage() {
  const { t } = await getI18n();
  return (
    <>
      <SolutionHero t={t} />
      <div className="bg-white">
        <SolutionIntro t={t} />
      </div>
      <SolutionDetails t={t} />
      <SolutionCta t={t} />
    </>
  );
}
