import Carousel from "@/components/ui/Carousel";
import type { Dictionary } from "@/i18n";
import { featureIcons } from "@/lib/featureIcons";
import { featureAssets, featureSlugs } from "@/lib/features";
import FeatureHero from "./FeatureHero";
import FeaturePoints from "./FeaturePoints";

/**
 * Dua slider terpisah yang berjalan sendiri-sendiri (interval berbeda, jadi tidak selalu
 * menampilkan fitur yang sama): hero ke-9 fitur, lalu poin fitur (HP + 4 kartu) ke-9 fitur.
 * Urutan = nav.featureLinks.
 */
export default function FeatureSlider({ t }: { t: Dictionary }) {
  // Panah sejajar di luar tepi konten (bukan di sudut layar); di layar sempit tetap 0,75rem dari tepi.
  const common = {
    arrowInset: "max(0.75rem, calc((100% - var(--container-site)) / 2 - 3.5rem))",
    arrowVariant: "solid" as const,
    mobileBottomArrows: true,
    prevLabel: t.ui.prev,
    nextLabel: t.ui.next,
  };
  return (
    <>
      <Carousel label={t.featuresPage.sliderLabel} autoplayMs={6000} className="bg-white pb-4" {...common}>
        {featureSlugs.map((slug, i) => {
          const item = t.featureDetail.items[slug];
          return (
            <FeatureHero
              key={slug}
              t={t}
              title={item.title}
              subtitle={item.subtitle}
              body={item.body}
              image={featureAssets[slug].hero}
              icon={slug === "qris" ? "qrCode" : "truck"}
              priority={i === 0}
              compact
            />
          );
        })}
      </Carousel>

      <div className="bg-[#f6f7f9] pb-8 pt-4">
        <Carousel label={t.featuresPage.pointsLabel} autoplayMs={8500} {...common}>
          {featureSlugs.map((slug) => {
            const item = t.featureDetail.items[slug];
            const assets = featureAssets[slug];
            return (
              <FeaturePoints
                key={slug}
                title={item.title}
                heading={item.title}
                soft
                blocks={item.blocks}
                icons={featureIcons[slug]}
                image={assets.content}
              />
            );
          })}
        </Carousel>
      </div>
    </>
  );
}
