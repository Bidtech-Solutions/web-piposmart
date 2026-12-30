import Image from "next/image";
import type { CSSProperties } from "react";

import Reveal from "@/components/ui/Reveal";
import type { copy } from "@/lib/copy";
import { solutionImages, solutionSlugs } from "@/lib/solutions";

/** Enam blok solusi (judul + paragraf asli); gambar kiri/kanan bergantian di desktop. Tiap blok punya anchor untuk menu. */
export default function SolutionDetails({ t }: { t: (typeof copy) }) {
  return (
    <>
      {solutionSlugs.map((slug, i) => {
        const item = t.solutionsPage.items[i];
        const flip = i % 2 === 1;
        return (
          <section key={slug} id={slug} className={`scroll-mt-[calc(var(--nav-h)+1rem)] px-4 py-14 ${i % 2 === 0 ? "bg-white" : "bg-[#f6f7f9]"}`}>
            <Reveal className="mx-auto grid max-w-site items-center gap-10 md:grid-cols-2 md:gap-14">
              <div style={{ "--reveal-delay": "0ms" } as CSSProperties} className={`reveal ${flip ? "reveal-right md:order-2" : "reveal-left"} mx-auto w-full max-w-[460px]`}>
                <Image src={solutionImages[slug]} alt={t.nav.solutionLinks[i]} sizes="(min-width: 768px) 460px, 90vw" className="h-auto w-full transition-transform duration-500 ease-out hover:scale-[1.03] motion-reduce:transition-none motion-reduce:hover:scale-100" />
              </div>
              <div className="mx-auto w-full max-w-[520px] text-center md:mx-0 md:text-left">
                <h2 style={{ "--reveal-delay": "200ms" } as CSSProperties} className="reveal reveal-up text-gradient-brand text-[28px] font-bold leading-tight sm:text-[34px]">{item.title}</h2>
                <p style={{ "--reveal-delay": "380ms" } as CSSProperties} className="reveal reveal-up mt-4 text-base leading-relaxed text-gray-700 sm:text-lg">{item.body}</p>
              </div>
            </Reveal>
          </section>
        );
      })}
    </>
  );
}
