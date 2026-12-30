"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import SectionHeading from "@/components/ui/SectionHeading";
import type { copy } from "@/lib/copy";
import { partnershipBenefitImages } from "@/lib/partnership";

function subscribeMedia(query: string) {
  return (cb: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  };
}

function useMediaQuery(query: string, serverValue: boolean) {
  return useSyncExternalStore(
    subscribeMedia(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

function subscribeVisibility(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

const delay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;

/**
 * Tango Slider untuk section benefit mitra:
 * - Rel horizontal 3 kartu se-lebar (desktop) / 1 kartu (mobile) dengan infinite loop.
 * - Live drag mouse & touch swipe.
 * - Kartu samping dipotong vertikal via clip-path (10% atas/bawah); kartu tengah terbuka penuh.
 * - Overlay gelap fade-in khusus kartu tengah; judul UPPERCASE muncul dari kiri & deskripsi dari kanan.
 */
export default function BenefitCarousel({ t }: { t: (typeof copy) }) {
  const b = t.partnershipPage.benefits;
  const total = b.items.length;
  // 3 salinan slide agar infinite loop mulus ke kiri maupun ke kanan dengan kartu tengah selalu diapit.
  const slides = [...b.items, ...b.items, ...b.items];

  const isDesktop = useMediaQuery("(min-width: 1024px)", true);
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)", false);
  const tabHidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);

  const perView = isDesktop ? 3 : 1;
  const [index, setIndex] = useState(total);
  const [instant, setInstant] = useState(false);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragPx, setDragPx] = useState(0);

  const dragRef = useRef<{ pointerId: number; startX: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);

  const realActive = ((index % total) + total) % total;

  function stepBy(delta: number) {
    setInstant(false);
    setIndex((cur) => {
      const nextIdx = cur + delta;
      // Jaga agar klik cepat tidak pernah melewati ujung salinan luar.
      return Math.max(2, Math.min(slides.length - 3, nextIdx));
    });
  }

  function goToReal(target: number) {
    let diff = target - realActive;
    if (diff > total / 2) diff -= total;
    if (diff <= -total / 2) diff += total;
    if (diff !== 0) stepBy(diff);
  }

  const prev = () => stepBy(-1);
  const next = () => stepBy(1);

  // Reset instan ke salinan tengah setelah animasi selesai agar loop tidak pernah habis.
  function handleTransitionEnd(e: React.TransitionEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget || e.propertyName !== "transform") return;
    if (index < total || index >= total * 2) {
      const normalized = total + realActive;
      setInstant(true);
      setIndex(normalized);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setInstant(false);
        }),
      );
    }
  }

  useEffect(() => {
    if (reduceMotion || paused || dragging || tabHidden || total <= 1) return;
    const timer = setTimeout(() => {
      setInstant(false);
      setIndex((cur) => Math.min(slides.length - 3, cur + 1));
    }, 5000);
    return () => clearTimeout(timer);
  }, [index, paused, dragging, reduceMotion, tabHidden, total, slides.length]);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { pointerId: e.pointerId, startX: e.clientX, moved: false };
    setDragging(true);
    setDragPx(0);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const state = dragRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startX;
    if (Math.abs(dx) > 6) state.moved = true;
    setDragPx(dx);
  }

  function finishDrag(e: React.PointerEvent<HTMLDivElement>) {
    const state = dragRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startX;
    const wasMoved = state.moved;
    dragRef.current = null;
    setDragging(false);
    setDragPx(0);
    if (wasMoved) {
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
    if (Math.abs(dx) > 60) {
      stepBy(dx < 0 ? 1 : -1);
    }
  }

  // Geser rel sehingga kartu `index` selalu tepat di tengah viewport.
  const centerOffsetSlots = (perView - 1) / 2;
  const trackShiftPercent = (index - centerOffsetSlots) * (100 / perView);

  return (
    <section className="py-14 lg:py-20">
      <div className="mx-auto max-w-[1260px] px-4">
        <SectionHeading title={b.title} />

        <div
          role="region"
          aria-roledescription="carousel"
          aria-label={b.carouselLabel}
          className="group/carousel relative mt-10"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div
            className={`overflow-hidden select-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
            style={{ touchAction: "pan-y" }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
          >
            <div
              onTransitionEnd={handleTransitionEnd}
              className={`flex items-center ${
                instant || dragging
                  ? "transition-none"
                  : "transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              } motion-reduce:transition-none`}
              style={{ transform: `translate3d(calc(-${trackShiftPercent}% + ${dragPx}px), 0, 0)` }}
            >
              {slides.map((item, i) => {
                const realIdx = i % total;
                // Salinan dengan realIdx sama dianggap aktif bersamaan agar reset loop tanpa kedipan.
                const isCenter = realIdx === realActive;
                const isAdjacent = Math.abs(i - index) === 1;
                const isMainCopy = i >= total && i < total * 2;

                return (
                  <div
                    key={i}
                    className="shrink-0 px-3 sm:px-6 lg:px-5"
                    style={{ flexBasis: `${100 / perView}%` }}
                  >
                    <article
                      data-active={isCenter}
                      aria-hidden={!isCenter || !isMainCopy}
                      onClick={() => {
                        if (suppressClickRef.current || isCenter) return;
                        if (isAdjacent) stepBy(i > index ? 1 : -1);
                      }}
                      style={{
                        clipPath: isCenter
                          ? "inset(0% 0 0% 0 round 54px)"
                          : "inset(10% 0 10% 0 round 54px)",
                      }}
                      className={`relative mx-auto aspect-[4/5] w-full max-w-[400px] overflow-hidden bg-gray-100 lg:max-w-none ${
                        instant
                          ? "transition-none"
                          : "transition-[clip-path] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      } motion-reduce:transition-none ${!isCenter && isAdjacent ? "cursor-pointer" : ""}`}
                    >
                      <Image
                        src={partnershipBenefitImages[realIdx]}
                        alt={isMainCopy ? item.title : ""}
                        fill
                        draggable={false}
                        sizes="(min-width: 1024px) 380px, 400px"
                        className="pointer-events-none object-cover"
                      />

                      {/* Overlay gelap hanya muncul bertahap di kartu tengah agar kartu samping tetap cerah. */}
                      <div
                        className={`pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,0.92)_0%,rgba(0,0,0,0.45)_50%,rgba(0,0,0,0)_100%)] ${
                          instant ? "transition-none" : "transition-opacity duration-700 ease-out"
                        } motion-reduce:transition-none ${
                          isCenter ? "opacity-100 delay-150" : "opacity-0 delay-0"
                        }`}
                      />

                      <div
                        className={`pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden px-5 pb-14 pt-10 text-center text-white sm:px-7 sm:pb-16 ${
                          instant ? "transition-none" : "transition-opacity duration-300"
                        } motion-reduce:transition-none ${isCenter ? "opacity-100" : "opacity-0"}`}
                      >
                        <h3
                          style={delay(180)}
                          className="reveal reveal-left text-[17px] font-bold uppercase leading-snug tracking-wide sm:text-[19px]"
                        >
                          {item.title}
                        </h3>
                        <p
                          style={delay(300)}
                          className="reveal reveal-right mt-2.5 text-sm font-light leading-relaxed text-white/95 sm:text-[15px]"
                        >
                          {item.description}
                        </p>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            aria-label={t.ui.prev}
            onClick={prev}
            className="absolute left-1 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-brand text-white opacity-0 shadow-md transition-all duration-300 group-hover/carousel:opacity-100 group-focus-within/carousel:opacity-100 hover:bg-brand-dark focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:left-3"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            aria-label={t.ui.next}
            onClick={next}
            className="absolute right-1 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-brand text-white opacity-0 shadow-md transition-all duration-300 group-hover/carousel:opacity-100 group-focus-within/carousel:opacity-100 hover:bg-brand-dark focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:right-3"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
          </button>

          <div className="mt-6 flex justify-center gap-2">
            {b.items.map((item, i) => (
              <button
                key={item.title}
                type="button"
                aria-label={`${i + 1} / ${total}`}
                aria-current={i === realActive}
                onClick={() => goToReal(i)}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  i === realActive ? "w-7 bg-brand-dark" : "w-2.5 border border-brand bg-transparent"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
