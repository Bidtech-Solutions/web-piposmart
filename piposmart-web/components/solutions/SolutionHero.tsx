import Image from "next/image";
import type { CSSProperties } from "react";
import Link from "next/link";

import hero from "@/assets/images/solusi/solusi-bisnis-hero.webp";
import Reveal from "@/components/ui/Reveal";
import type { copy } from "@/lib/copy";
import { routes } from "@/lib/nav";
import { whatsappLink } from "@/lib/site";

export default function SolutionHero({ t }: { t: (typeof copy) }) {
  const h = t.solutionsPage.hero;
  return (
    // padding-top setinggi nav: header transparan menyatu dengan gradien hero.
    <section className="bg-[linear-gradient(180deg,var(--brand)_0%,var(--brand-purple)_100%)] px-4 pb-14 pt-[calc(var(--nav-h)+2.5rem)] text-white lg:pb-20">
      <Reveal className="mx-auto grid max-w-site items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-14">
        <div className="text-center lg:text-left">
          <h1 style={{ "--reveal-delay": "0ms" } as CSSProperties} className="reveal reveal-up text-[40px] font-bold leading-[1.08] sm:text-[52px]">{h.title}</h1>
          <p style={{ "--reveal-delay": "150ms" } as CSSProperties} className="reveal reveal-up mx-auto mt-5 max-w-[520px] text-base leading-relaxed sm:text-lg lg:mx-0">{h.tagline}</p>
          <div style={{ "--reveal-delay": "300ms" } as CSSProperties} className="reveal reveal-up mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Link href={routes.tryFree} className="rounded-[4px] bg-white px-7 py-3.5 text-center text-base font-medium text-brand transition-colors hover:bg-gray-100">
              {h.cta}
            </Link>
            <a
              href={whatsappLink(h.consultMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-[4px] border border-white px-7 py-3.5 text-center text-base font-medium transition-colors hover:bg-white/10"
            >
              {h.consult}
            </a>
          </div>
        </div>

        <div style={{ "--reveal-delay": "200ms" } as CSSProperties} className="reveal reveal-right relative mx-auto w-full max-w-[420px] lg:max-w-none">
          <Image src={hero} alt="" priority sizes="(min-width: 1024px) 460px, 80vw" className="h-auto w-full" />
        </div>
      </Reveal>
    </section>
  );
}
