"use client";

import { Children, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  children: ReactNode;
  /** Jumlah slide terlihat pada layar >= md (di bawahnya selalu 1). */
  perView?: 1 | 2;
  autoplayMs?: number;
  arrows?: boolean;
  dots?: boolean;
  /** "glass": bulat putih transparan (di atas gambar); "solid": bulat merah solid (di tepi section). */
  arrowVariant?: "glass" | "solid";
  /** Posisi vertikal panah dari atas (mis. "8rem" agar sejajar gambar kartu). Default: tengah. */
  arrowTop?: string;
  /** Jarak panah dari tepi kiri/kanan (panjang CSS). Default menempel ke tepi (0.5rem). */
  arrowInset?: string;
  /** Di layar mobile (< md), pindahkan panah ke bawah mengapit dots agar tidak menimpa kartu. */
  mobileBottomArrows?: boolean;
  /** Nama carousel untuk pembaca layar. */
  label: string;
  className?: string;
  slideClassName?: string;
  prevLabel?: string;
  nextLabel?: string;
};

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

/**
 * Carousel tanpa dependensi. Loop mulus: daftar slide digandakan, setelah mencapai
 * salinan pertama posisi di-reset ke awal tanpa transisi. Autoplay berhenti saat
 * hover/fokus/tab tersembunyi dan mati bila pengguna memilih reduced motion.
 */
export default function Carousel({
  children,
  perView = 1,
  autoplayMs = 4500,
  arrows = true,
  dots = true,
  arrowTop,
  arrowInset,
  mobileBottomArrows = false,
  arrowVariant = "glass",
  label,
  className = "",
  slideClassName = "",
  prevLabel = "Previous",
  nextLabel = "Next",
}: Props) {
  const slides = Children.toArray(children);
  const real = slides.length;
  const isMd = useMediaQuery("(min-width: 768px)", false);
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)", true);
  const tabHidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
  const visible = perView === 2 && isMd && real >= 2 ? 2 : 1;
  // Slide digandakan untuk loop, jadi 2 slide dengan 2 terlihat pun tetap bisa bergerak.
  const movable = real > 1;

  const [index, setIndex] = useState(0);
  const [instant, setInstant] = useState(false);
  const [paused, setPaused] = useState(false);
  const drag = useRef<number | null>(null);

  const all = movable ? [...slides, ...slides] : slides;

  // Lompat tanpa transisi, lalu aktifkan transisi lagi pada frame berikutnya.
  function jump(to: number, then?: number) {
    setInstant(true);
    setIndex(to);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setInstant(false);
        if (then !== undefined) setIndex(then);
      }),
    );
  }

  const next = () => setIndex((i) => Math.min(i + 1, real));
  const prev = () => {
    if (index === 0) jump(real, real - 1);
    else setIndex(index - 1);
  };

  useEffect(() => {
    if (!movable || reduceMotion || paused || tabHidden) return;
    const timer = setTimeout(() => setIndex((i) => Math.min(i + 1, real)), autoplayMs);
    return () => clearTimeout(timer);
  }, [index, real, movable, reduceMotion, paused, tabHidden, autoplayMs]);

  function onTransitionEnd(e: React.TransitionEvent) {
    if (e.target === e.currentTarget && movable && index >= real) jump(0);
  }

  // Jumlah "halaman" tanpa loop: 3 kartu dengan 2 terlihat -> 2 dots (sama dengan situs asli).
  const pages = Math.max(real - visible + 1, 1);
  const shown = Math.min(index % Math.max(real, 1), pages - 1);
  const activeSlides = new Set(Array.from({ length: visible }, (_, k) => (index + k) % Math.max(real, 1)));
  const arrowClass = `absolute z-10 flex h-9 w-9 items-center justify-center rounded-full text-xl leading-none shadow opacity-20 scale-90 transition-all duration-300 ease-out group-hover/carousel:scale-100 group-hover/carousel:opacity-100 group-focus-within/carousel:scale-100 group-focus-within/carousel:opacity-100 hover:scale-110 focus-visible:scale-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none ${
    arrowVariant === "solid"
      ? "bg-brand text-white hover:bg-brand-dark"
      : "bg-white/70 text-brand hover:bg-white"
  }`;
  const arrowStyle = { top: arrowTop ?? "50%", transform: arrowTop ? undefined : "translateY(-50%)" };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={`group/carousel relative ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="overflow-hidden"
        style={{ touchAction: "pan-y" }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") drag.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (drag.current === null || !movable) return;
          const dx = e.clientX - drag.current;
          drag.current = null;
          if (Math.abs(dx) > 40) (dx < 0 ? next : prev)();
        }}
      >
        <div
          className={`flex ${instant ? "" : "transition-transform duration-[600ms] ease-out"} motion-reduce:transition-none`}
          style={{ transform: `translateX(-${index * (100 / visible)}%)` }}
          onTransitionEnd={onTransitionEnd}
        >
          {all.map((slide, i) => {
            // Salinan dan aslinya dianggap aktif bersamaan, supaya reset loop tidak memutar ulang animasi.
            const active = activeSlides.has(i % real);
            return (
              <div
                key={i}
                data-active={active}
                aria-hidden={!active || i >= real}
                role="group"
                aria-roledescription="slide"
                aria-label={`${(i % real) + 1} / ${real}`}
                className={`group/slide shrink-0 ${slideClassName}`}
                style={{ flexBasis: `${100 / visible}%` }}
              >
                {slide}
              </div>
            );
          })}
        </div>
      </div>

      {arrows && movable && (
        <>
          <button
            type="button"
            aria-label={prevLabel}
            onClick={prev}
            className={`${arrowClass} left-2 ${mobileBottomArrows ? "hidden md:flex" : ""}`}
            style={{ ...arrowStyle, ...(arrowInset ? { left: arrowInset } : {}) }}
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            aria-label={nextLabel}
            onClick={next}
            className={`${arrowClass} right-2 ${mobileBottomArrows ? "hidden md:flex" : ""}`}
            style={{ ...arrowStyle, ...(arrowInset ? { right: arrowInset } : {}) }}
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </>
      )}

      {dots && movable && pages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3 sm:mt-6">
          {arrows && mobileBottomArrows && (
            <button
              type="button"
              aria-label={prevLabel}
              onClick={prev}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white shadow-xs transition hover:bg-brand-dark md:hidden"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
            </button>
          )}
          <div className="flex items-center justify-center gap-2">
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`${i + 1} / ${pages}`}
                aria-current={i === shown}
                onClick={() => setIndex(i)}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  i === shown ? "w-7 bg-brand-dark" : "w-2.5 border border-brand bg-transparent"
                }`}
              />
            ))}
          </div>
          {arrows && mobileBottomArrows && (
            <button
              type="button"
              aria-label={nextLabel}
              onClick={next}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white shadow-xs transition hover:bg-brand-dark md:hidden"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
