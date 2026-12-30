import Image from "next/image";

import desktop from "@/assets/images/misc/all-fitur-image.webp";
import mobile from "@/assets/images/misc/all-fitur-mobile-image.webp";

/** Banner gradien merah dengan foto gedung di paling atas halaman semua fitur (gambar dari situs asli). */
export default function AllFeaturesBanner({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section className="mx-auto max-w-site px-4 pt-5 sm:pt-8 lg:pt-10">
      <div className="relative min-h-[250px] overflow-hidden rounded-[20px] text-white sm:min-h-[320px] sm:rounded-[24px] md:aspect-[1202/315] md:min-h-0">
        <Image src={mobile} alt="" fill priority sizes="100vw" className="object-cover object-bottom md:hidden" />
        <Image src={desktop} alt="" fill priority sizes="1140px" className="hidden object-cover object-bottom md:block" />
        <div className="relative z-10 flex h-full flex-col justify-start px-5 py-7 text-center sm:px-6 sm:py-9 md:max-w-[62%] md:justify-center md:px-12 md:py-8 md:text-left lg:px-14">
          <h1 className="text-[24px] font-bold leading-tight sm:text-[34px] lg:text-[40px]">{title}</h1>
          <p className="mt-2.5 text-sm leading-relaxed sm:mt-4 sm:text-lg">{subtitle}</p>
        </div>
      </div>
    </section>
  );
}
