import type { copy } from "@/lib/copy";
import { Chevron } from "./marks";
import PricingHeroGallery from "./PricingHeroGallery";

export default function PricingHero({ t }: { t: (typeof copy) }) {
  const h = t.pricingPage.hero;
  return (
    <section className="bg-[linear-gradient(180deg,var(--brand)_0%,var(--brand-purple)_100%)] px-4 pb-16 pt-[calc(var(--nav-h)+2.5rem)] text-white lg:pb-20">
      <div className="mx-auto grid max-w-site items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,660px)] lg:gap-14">
        <div className="text-center lg:text-left">
          <h1 className="text-[40px] font-bold leading-[1.08] sm:text-[52px] lg:text-[56px]">{h.title}</h1>
          <p className="mx-auto mt-6 max-w-[580px] text-base leading-relaxed sm:mt-7 sm:text-lg lg:mx-0 lg:text-xl">
            {h.subtitle} {h.note}
          </p>
          <a
            href="#paket"
            className="mt-8 flex w-full items-center justify-center gap-2.5 rounded-[4px] bg-[#f00] px-8 py-3.5 text-base font-medium text-white transition-colors duration-300 hover:bg-[#d40000] sm:inline-flex sm:w-auto sm:text-lg lg:mt-9 lg:text-xl"
          >
            {h.cta}
            <Chevron dir="up" className="h-5 w-5" />
          </a>
        </div>

        <PricingHeroGallery captions={t.pricingPage.heroCaptions} />
      </div>
    </section>
  );
}
