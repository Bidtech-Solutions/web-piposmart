import Image from "next/image";

import SectionHeading from "@/components/ui/SectionHeading";
import type { copy } from "@/lib/copy";
import { partnerLogos } from "@/lib/partners";

export default function PartnerWall({ t }: { t: (typeof copy) }) {
  const p = t.home.partners;
  // Daftar digandakan agar marquee (translateX -50%) berulang mulus.
  const loop = [...partnerLogos, ...partnerLogos];
  return (
    <section className="py-12">
      <div className="mx-auto max-w-site border-t border-gray-200 px-4 pt-12 text-center">
        <SectionHeading title={p.title} subtitle={p.body} />
      </div>
      <div className="mt-8 bg-black/5">
        {/* Marquee dibatasi lebar container: 5 logo terlihat, sisanya terpotong (seperti situs asli). */}
        <div className="mx-auto max-w-site overflow-hidden">
          <ul className="animate-marquee flex h-[132px] w-max items-center">
            {loop.map((logo, i) => (
              <li key={i} aria-hidden={i >= partnerLogos.length} className="flex w-[228px] shrink-0 items-center justify-center">
                <div className="flex h-[90px] w-[188px] items-center justify-center rounded-[30px] bg-white">
                  <Image
                    src={logo.src}
                    alt={i < partnerLogos.length ? logo.alt : ""}
                    sizes="80px"
                    className="h-20 w-20 object-contain"
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
