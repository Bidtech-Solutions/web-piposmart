import Image from "next/image";
import type { CSSProperties } from "react";

import Reveal from "@/components/ui/Reveal";
import { solutionImages, type SolutionSlug } from "@/lib/solutions";

/** Isi halaman detail satu solusi (seperti situs asli): judul + penjelasan di kiri, gambar solusinya di kanan, latar terang. */
export default function SolutionDetailHero({ slug, title, body }: { slug: SolutionSlug; title: string; body: string }) {
  return (
    <section className="bg-background px-4 py-14 lg:py-24">
      <Reveal className="mx-auto grid max-w-site items-center gap-10 md:grid-cols-2 md:gap-14">
        <div className="mx-auto w-full max-w-[520px] text-center md:mx-0 md:text-left">
          <h1 style={{ "--reveal-delay": "0ms" } as CSSProperties} className="reveal reveal-up text-[30px] font-bold leading-tight text-[#8a1c9a] sm:text-[38px]">{title}</h1>
          <p style={{ "--reveal-delay": "180ms" } as CSSProperties} className="reveal reveal-up mt-4 text-base leading-relaxed text-[#8a1c9a] sm:text-lg">{body}</p>
        </div>
        <div style={{ "--reveal-delay": "100ms" } as CSSProperties} className="reveal reveal-right mx-auto w-full max-w-[460px] md:order-2">
          <Image src={solutionImages[slug]} alt={title} priority sizes="(min-width: 768px) 460px, 90vw" className="h-auto w-full" />
        </div>
      </Reveal>
    </section>
  );
}
