"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

import type { copy } from "@/lib/copy";
import { partnershipContactBannerImage } from "@/lib/partnership";

/**
 * Banner Kontak dengan efek parallax fixed-scroll (seperti background-attachment: fixed
 * pada halaman asli piposmart.com/kemitraan-2/), kompatibel dengan body zoom dan mobile.
 */
export default function ContactBanner({ t }: { t: (typeof copy) }) {
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const bg = bgRef.current;
    if (!section || !bg) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;

    const update = () => {
      raf = 0;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom < -100 || rect.top > vh + 100) return;
      const centerOffset = rect.top + rect.height / 2 - vh / 2;
      const maxShift = rect.height * 0.42;
      const shift = Math.max(-maxShift, Math.min(maxShift, -centerOffset * 0.45));
      bg.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative mt-10 overflow-hidden bg-[#EFC4C4] py-28 sm:py-36 lg:mt-16 lg:py-44"
    >
      <div ref={bgRef} className="pointer-events-none absolute inset-x-0 -top-[45%] h-[190%] will-change-transform">
        <Image
          src={partnershipContactBannerImage}
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>
      <div className="absolute inset-0 bg-[#2D2D2D]/55" />
      <div className="relative z-10 mx-auto max-w-site px-4 text-center">
        <h2 className="font-heading text-[45px] font-extrabold leading-[1.1] text-white sm:text-[55px] lg:text-[75px]">
          {t.partnershipPage.contact.bannerTitle}
        </h2>
      </div>
    </section>
  );
}
