import Link from "next/link";

import SectionHeading from "@/components/ui/SectionHeading";
import { featureHref, featureSlugs, type FeatureSlug } from "@/lib/features";
import { pillColors } from "@/lib/nav";

type Props = { title: string; labels: readonly string[]; current: FeatureSlug };

// labels = nav.featureLinks (urutan sama dengan featureSlugs).
export default function RelatedFeatures({ title, labels, current }: Props) {
  return (
    <section className="mx-auto max-w-site px-4 pb-4 text-center">
      <SectionHeading title={title} />
      <ul className="mt-6 flex flex-wrap justify-center gap-3">
        {featureSlugs.map((slug, i) =>
          slug === current ? null : (
            <li key={slug}>
              <Link
                href={featureHref(slug)}
                style={{ backgroundColor: pillColors[i % pillColors.length] }}
                className="inline-block rounded-full px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:opacity-90"
              >
                {labels[i]}
              </Link>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
