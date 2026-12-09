import type { Metadata } from "next";
import { notFound } from "next/navigation";

import SolutionCta from "@/components/solutions/SolutionCta";
import SolutionDetailHero from "@/components/solutions/SolutionDetailHero";
import { getI18n } from "@/lib/locale";
import { isSolutionSlug, solutionHref, solutionSlugs } from "@/lib/solutions";

// URL publik /laundry-<slug> di-rewrite ke route ini (next.config.ts).
export const dynamicParams = false;

export function generateStaticParams() {
  return solutionSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/solusi/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!isSolutionSlug(slug)) return {};
  const { t } = await getI18n();
  const item = t.solutionsPage.items[solutionSlugs.indexOf(slug)];
  return { title: item.title, description: item.body, alternates: { canonical: solutionHref(slug) } };
}

export default async function SolutionDetailPage({ params }: PageProps<"/solusi/[slug]">) {
  const { slug } = await params;
  if (!isSolutionSlug(slug)) notFound();

  const { t } = await getI18n();
  const item = t.solutionsPage.items[solutionSlugs.indexOf(slug)];

  return (
    <div className="bg-background">
      <SolutionDetailHero slug={slug} title={item.title} body={item.body} />
      <SolutionCta t={t} />
    </div>
  );
}
