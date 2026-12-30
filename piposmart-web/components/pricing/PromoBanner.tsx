import Image from "next/image";

import banner from "@/assets/images/misc/image-footer.webp";
import type { copy } from "@/lib/copy";
import { Chevron } from "./marks";

export default function PromoBanner({ t }: { t: (typeof copy) }) {
  const b = t.pricingPage.promoBanner;
  return (
    <section className="mx-auto max-w-site px-4 pb-6 pt-2">
      <div className="relative flex min-h-[170px] flex-col items-center justify-center rounded-[20px] bg-[linear-gradient(90deg,#b23650_0%,#704b7e_100%)] px-6 py-10 text-center text-white md:pl-56">
        <Image
          src={banner}
          alt=""
          sizes="210px"
          className="pointer-events-none absolute -bottom-4 left-6 hidden h-[210px] w-auto drop-shadow-[0_10px_14px_rgba(0,0,0,0.3)] md:block"
        />
        <h2 className="text-[34px] font-semibold leading-tight sm:text-[40px]">{b.title}</h2>
        <p className="mt-2 text-lg lg:text-xl">{b.body}</p>
      </div>
      <div className="mt-9 text-center">
        <a
          href="#promo"
          className="flex w-full items-center justify-center gap-3 rounded-[4px] bg-[#b23650] px-9 py-3.5 text-base sm:inline-flex sm:w-auto font-medium text-white transition-opacity duration-300 hover:opacity-85"
        >
          {b.cta}
          <Chevron dir="down" className="h-5 w-5" />
        </a>
      </div>
    </section>
  );
}
