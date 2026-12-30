"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { copy } from "@/lib/copy";
import { partnershipHeroImages } from "@/lib/partnership";
import { site } from "@/lib/site";

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export default function PartnershipHero({ t }: { t: (typeof copy) }) {
  const h = t.partnershipPage.hero;
  const total = h.slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const dragX = useRef<number | null>(null);
  const reduceMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );

  const prev = () => setIndex((i) => (i - 1 + total) % total);
  const next = () => setIndex((i) => (i + 1) % total);

  useEffect(() => {
    if (reduceMotion || paused || total <= 1) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % total), 6000);
    return () => clearTimeout(timer);
  }, [index, paused, reduceMotion, total]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={h.carouselLabel}
      className="group relative overflow-hidden bg-[#1e202b] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="overflow-hidden"
        style={{ touchAction: "pan-y" }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") dragX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (dragX.current === null) return;
          const dx = e.clientX - dragX.current;
          dragX.current = null;
          if (Math.abs(dx) > 40) (dx < 0 ? next : prev)();
        }}
      >
        <div
          className="flex transition-transform duration-700 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {h.slides.map((slide, i) => {
            const Heading = i === 0 ? "h1" : "h2";
            return (
              <div
                key={slide.title}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} / ${total}`}
                aria-hidden={i !== index}
                className="relative flex min-h-[540px] w-full shrink-0 items-center sm:min-h-[600px] lg:h-[84vh] lg:max-h-[820px] lg:min-h-[640px]"
              >
                <Image
                  src={partnershipHeroImages[i]}
                  alt=""
                  fill
                  priority={i === 0}
                  sizes="100vw"
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-[#3B3F52]/50" />
                <div className="absolute inset-0 bg-gradient-to-l from-black/45 via-black/15 to-transparent" />

                <div className="relative z-10 mx-auto w-full max-w-site px-6 pb-20 pt-12 md:px-10">
                  <div className="mx-auto max-w-[680px] text-center md:ml-auto md:mr-0 md:pr-8 md:text-right">
                    <Heading className="text-[40px] font-bold leading-[1.06] tracking-tight text-white drop-shadow-sm sm:text-[52px] lg:text-[64px]">
                      {slide.title}
                    </Heading>
                    <p className="mt-4 text-sm leading-relaxed text-white/95 sm:text-[15px]">
                      {slide.description}
                    </p>
                    <div className="mt-7">
                      <a
                        href={site.playStore}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={i === index ? 0 : -1}
                        className="inline-block rounded bg-brand px-11 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#ec284d]"
                      >
                        {slide.cta}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        aria-label={t.ui.prev}
        onClick={prev}
        className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white/85 transition hover:bg-black/45 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:left-5"
      >
        <ChevronLeft className="h-6 w-6" strokeWidth={2.2} />
      </button>
      <button
        type="button"
        aria-label={t.ui.next}
        onClick={next}
        className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white/85 transition hover:bg-black/45 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:right-5"
      >
        <ChevronRight className="h-6 w-6" strokeWidth={2.2} />
      </button>

      <div className="absolute bottom-24 left-1/2 z-20 flex -translate-x-1/2 gap-2 lg:bottom-28">
        {h.slides.map((slide, i) => (
          <button
            key={slide.title}
            type="button"
            aria-label={`${i + 1} / ${total}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === index ? "w-6 bg-white" : "w-2 bg-white/45 hover:bg-white/75"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
