import Image from "next/image";

import maps from "@/assets/images/misc/maps.webp";
import type { copy } from "@/lib/copy";
import CoverageStats from "./CoverageStats";

export default function Coverage({ t }: { t: (typeof copy) }) {
  const c = t.home.coverage;
  return (
    <section className="bg-[#f1f1f1]">
      <div className="mx-auto grid max-w-site items-center gap-6 px-4 py-8 md:min-h-[254px] md:grid-cols-[530px_1fr] md:gap-0">
        <div>
          <h2 className="text-gradient-brand mx-auto w-fit text-center font-heading text-[32px] font-semibold leading-[1.2] md:text-[40px] md:leading-[48px]">
            {c.title}
          </h2>
          <CoverageStats labels={c.stats} />
        </div>
        <Image src={maps} alt="" sizes="(min-width: 768px) 550px, 100vw" className="mx-auto h-auto w-full max-w-[550px] md:ml-auto md:mr-0" />
      </div>
    </section>
  );
}
