import Image from "next/image";

import hero from "@/assets/images/partner/artikel-laundry.webp";

/** Kartu gradien dengan foto yang menjorok keluar; setengah bawah latar merah menyambung ke area pencarian. */
export default function ArticleHero({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section className="bg-[linear-gradient(to_bottom,var(--background)_50%,var(--brand)_50%)] px-4 pt-16 lg:pt-24">
      <div className="relative mx-auto flex min-h-[260px] max-w-site items-center rounded-[28px] bg-[linear-gradient(135deg,var(--brand)_0%,var(--brand-purple)_100%)] px-8 py-12 text-white shadow-lg sm:px-12 md:min-h-[320px]">
        <div className="relative z-10 max-w-[520px] text-center md:text-left">
          <h1 className="text-[30px] font-bold leading-tight sm:text-[40px]">{title}</h1>
          <p className="mt-3 text-base leading-relaxed sm:text-lg">{subtitle}</p>
        </div>
        <Image
          src={hero}
          alt=""
          priority
          sizes="(min-width: 768px) 360px, 0px"
          className="pointer-events-none absolute -top-14 right-8 hidden h-[calc(100%+3.5rem)] w-auto md:block"
        />
      </div>
    </section>
  );
}
