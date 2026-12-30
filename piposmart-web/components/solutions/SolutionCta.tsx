import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import phones from "@/assets/images/solusi/phone-footer-solusi-bisnis.webp";
import Reveal from "@/components/ui/Reveal";
import type { copy } from "@/lib/copy";
import { routes } from "@/lib/nav";
import { site } from "@/lib/site";

const delay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;

/** CTA akhir untuk semua halaman Solusi Bisnis: kotak gradien vertikal, dua HP menjorok ke atas. Teks = home.finalCta. */
export default function SolutionCta({ t }: { t: (typeof copy) }) {
  const c = t.home.finalCta;
  return (
    // Pita merah (menyambung ke footer) dimulai tepat di tengah kotak, seperti situs asli.
    <section className="mt-24 bg-[linear-gradient(to_bottom,transparent_50%,var(--brand)_50%)] py-2.5 md:mt-28">
      <Reveal className="mx-auto w-[min(var(--container-site),calc(100%-2rem))]">
        <div className="relative flex flex-col justify-center rounded-[23px] border-[2.4px] border-[#704b7e] bg-[linear-gradient(180deg,#c9334a_0%,#6c4a80_100%)] px-6 py-10 text-center text-white md:min-h-[400px] md:px-[60px] md:text-left">
          <div className="md:max-w-[540px]">
            <h2 style={delay(0)} className="reveal reveal-up text-[32px] font-bold leading-tight md:text-[40px]">
              {c.title}
            </h2>
            <p style={delay(150)} className="reveal reveal-up mt-3 text-base md:text-lg">
              {c.body}
            </p>
            <div style={delay(300)} className="reveal reveal-up mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link href={routes.tryFree} className="rounded-[3px] bg-white px-6 py-3 text-[15px] font-medium text-[#b23650] hover:bg-gray-100">
                {c.trial}
              </Link>
              <a
                href={site.playStore}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-[3px] bg-[#df3a35] px-6 py-3 text-[15px] font-medium text-white hover:opacity-90"
              >
                {c.subscribe}
              </a>
            </div>
            <div style={delay(400)} className="reveal reveal-up mt-5 flex items-center justify-center gap-6 text-sm md:justify-start">
              <Link href={routes.articles} className="inline-flex items-center gap-2 hover:underline">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M7.5 12.5l3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {c.promo}
              </Link>
              <Link href={routes.articles} className="hover:underline">
                {c.articles}
              </Link>
            </div>
          </div>

          {/* Dua HP menjorok ke atas kotak di desktop; di mobile mengalir di bawah teks. */}
          <div
            style={delay(200)}
            className="reveal reveal-right mx-auto mt-8 w-[260px] md:absolute md:-top-10 md:right-[60px] md:mx-0 md:mt-0 md:w-auto"
          >
            <Image
              src={phones}
              alt=""
              sizes="360px"
              className="h-auto w-full drop-shadow-[0_18px_26px_rgba(0,0,0,0.3)] md:h-[420px] md:w-auto"
            />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
