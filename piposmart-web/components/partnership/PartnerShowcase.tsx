import Image from "next/image";

import SectionHeading from "@/components/ui/SectionHeading";
import type { copy } from "@/lib/copy";
import { partnershipLogos } from "@/lib/partnership";

export default function PartnerShowcase({ t }: { t: (typeof copy) }) {
  const p = t.partnershipPage.partners;
  // Gandakan daftar agar marquee (translateX -50%) berulang mulus.
  const loop = [...partnershipLogos, ...partnershipLogos];

  return (
    <section className="py-12 lg:py-16">
      <div className="mx-auto max-w-site px-4 text-center">
        <SectionHeading title={p.title} subtitle={p.subtitle} />
      </div>

      <div className="mx-auto mt-10 max-w-site overflow-hidden px-4">
        <ul className="animate-marquee flex w-max items-center hover:[animation-play-state:paused]">
          {loop.map((logo, i) => (
            <li
              key={i}
              aria-hidden={i >= partnershipLogos.length}
              className="flex w-[200px] shrink-0 items-center justify-center px-4 py-3 sm:w-[228px]"
            >
              <div className="flex h-[104px] w-full items-center justify-center rounded-2xl border border-transparent bg-white p-4 shadow-xs transition-colors hover:border-[#1085e4]/40">
                <Image
                  src={logo.src}
                  alt={i < partnershipLogos.length ? logo.alt : ""}
                  sizes="140px"
                  className="max-h-16 w-auto object-contain"
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
