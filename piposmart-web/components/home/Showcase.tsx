import Image, { type StaticImageData } from "next/image";
import type { CSSProperties } from "react";

import rectangle1 from "@/assets/images/fitur/rectangle-1.webp";
import rectangle11 from "@/assets/images/fitur/rectangle-1-1.webp";
import rectangle2 from "@/assets/images/fitur/rectangle-2.webp";
import Carousel from "@/components/ui/Carousel";
import type { copy } from "@/lib/copy";

// Satu mockup HP (464x1024, versi desktop situs asli) per slide. Urutan sama dengan home.showcase di kamus i18n.
const phones: StaticImageData[] = [rectangle11, rectangle2, rectangle1];

const delay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;

export default function Showcase({ t }: { t: (typeof copy) }) {
  return (
    <section className="mx-auto max-w-site px-4 py-10">
      <Carousel
        label={t.home.showcase[0].title}
        autoplayMs={5500}
        arrowVariant="solid"
        prevLabel={t.ui.prev}
        nextLabel={t.ui.next}
      >
        {t.home.showcase.map((row, i) => (
          <div key={row.title} className="flex min-h-[26rem] flex-col items-center gap-8 px-3 text-center md:min-h-[32rem] md:flex-row md:gap-[21px] md:text-left">
            <div style={delay(120)} className="reveal reveal-left w-[206px] shrink-0">
              <Image src={phones[i]} alt="" sizes="206px" className="h-auto w-full" />
            </div>
            <div className="md:max-w-[863px]">
              <h2
                style={delay(250)}
                className="reveal reveal-up text-gradient-brand mx-auto w-fit max-w-full md:mx-0 text-[32px] font-bold leading-[1.05] sm:text-[50px] sm:leading-[50px]"
              >
                {row.title}
              </h2>
              <p style={delay(450)} className="reveal reveal-up mt-4 text-base text-heading">
                {row.body}
              </p>
            </div>
          </div>
        ))}
      </Carousel>
    </section>
  );
}
