import Image from "next/image";
import type { CSSProperties } from "react";

import phone from "@/assets/images/solusi/solusi-bisnis-phone.webp";
import Reveal from "@/components/ui/Reveal";
import type { copy } from "@/lib/copy";

/** Blok pengantar: judul + satu kalimat di kiri, mockup laporan di kanan (seperti situs asli). */
export default function SolutionIntro({ t }: { t: (typeof copy) }) {
  const i = t.solutionsPage.intro;
  return (
    <section className="mx-auto max-w-site px-4 py-16">
      <Reveal className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,460px)] md:gap-14">
        <div className="mx-auto max-w-[520px] text-center md:mx-0 md:text-left">
          <h2 style={{ "--reveal-delay": "0ms" } as CSSProperties} className="reveal reveal-up text-gradient-brand text-[30px] font-bold leading-tight sm:text-[40px]">{i.title}</h2>
          <p style={{ "--reveal-delay": "180ms" } as CSSProperties} className="reveal reveal-up mt-4 text-base leading-relaxed text-gray-700 sm:text-lg">{i.body}</p>
        </div>
        <div style={{ "--reveal-delay": "150ms" } as CSSProperties} className="reveal reveal-right mx-auto w-full max-w-[420px] md:max-w-none">
          <Image src={phone} alt="" sizes="(min-width: 768px) 460px, 90vw" className="h-auto w-full" />
        </div>
      </Reveal>
    </section>
  );
}
