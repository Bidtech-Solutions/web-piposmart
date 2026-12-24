"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Locale } from "@/i18n";
import CenterFocus from "./CenterFocus";
import type { PromoCardItem } from "./siteData";

export default function PromoCarousel({
  promos,
  locale,
  id = "promo",
  headingId = "promo-judul",
}: {
  promos: PromoCardItem[];
  locale: Locale;
  id?: string;
  headingId?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const count = promos.length;
  const loopable = count > 1;
  const [activeDot, setActiveDot] = useState(0);
  const activeDotRef = useRef(0);
  const virtualIdxRef = useRef(loopable ? count : 0);
  const isProgrammaticRef = useRef(false);
  const programmaticTimerRef = useRef(0);

  // Gandakan 3x untuk infinite seamless scroll ke kiri & kanan tanpa mentok.
  const renderedPromos = useMemo(() => (loopable ? [...promos, ...promos, ...promos] : promos), [promos, loopable]);

  const getStep = useCallback(() => {
    const track = trackRef.current;
    if (!track) return 320;
    const card = track.querySelector<HTMLElement>(".promo-card");
    if (!card) return 320;
    const style = window.getComputedStyle(track);
    const gap = Number.parseFloat(style.columnGap || style.gap || "28") || 28;
    return card.offsetWidth + gap;
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !loopable) return;

    const initLeft = () => {
      const step = getStep();
      virtualIdxRef.current = count;
      activeDotRef.current = 0;
      setActiveDot(0);
      track.scrollLeft = count * step;
    };
    initLeft();

    let settleTimer = 0;

    const normalizeIfEdge = () => {
      const step = getStep();
      if (!step) return;
      const vIdx = Math.round(track.scrollLeft / step);
      const norm = ((vIdx % count) + count) % count;
      if (vIdx < count * 0.5 || vIdx >= count * 2) {
        const centeredIdx = count + norm;
        virtualIdxRef.current = centeredIdx;
        track.scrollLeft = centeredIdx * step;
      } else {
        virtualIdxRef.current = vIdx;
      }
    };

    const onScroll = () => {
      const step = getStep();
      if (!step) return;
      const vIdx = Math.round(track.scrollLeft / step);
      const norm = ((vIdx % count) + count) % count;

      // Saat scroll terprogram masih berlangsung, jangan timpa target virtualIdx/activeDot agar klik cepat akurat.
      if (!isProgrammaticRef.current) {
        virtualIdxRef.current = vIdx;
        activeDotRef.current = norm;
        setActiveDot(norm);
      }

      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        normalizeIfEdge();
      }, 160);
    };

    const onResize = () => {
      const step = getStep();
      const target = count + activeDotRef.current;
      virtualIdxRef.current = target;
      track.scrollLeft = target * step;
    };

    track.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(settleTimer);
      window.clearTimeout(programmaticTimerRef.current);
      track.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [count, loopable, getStep]);

  const markProgrammaticScroll = () => {
    isProgrammaticRef.current = true;
    window.clearTimeout(programmaticTimerRef.current);
    programmaticTimerRef.current = window.setTimeout(() => {
      isProgrammaticRef.current = false;
    }, 550);
  };

  const stepBy = (delta: number) => {
    const track = trackRef.current;
    if (!track || !loopable) return;
    const step = getStep();

    let curVirtual = virtualIdxRef.current;
    const curNorm = ((curVirtual % count) + count) % count;
    let targetVirtual = curVirtual + delta;

    // Jika mendekati batas luar kloning 3x, lompat instan ke posisi ekuivalen di salinan tengah terlebih dulu.
    if (targetVirtual < 0 || targetVirtual >= count * 2.5) {
      curVirtual = count + curNorm;
      track.scrollLeft = curVirtual * step;
      targetVirtual = curVirtual + delta;
    }

    const nextNorm = ((targetVirtual % count) + count) % count;
    virtualIdxRef.current = targetVirtual;
    activeDotRef.current = nextNorm;
    setActiveDot(nextNorm);
    markProgrammaticScroll();

    track.scrollTo({ left: targetVirtual * step, behavior: "smooth" });
  };

  const scrollToDot = (idx: number) => {
    const track = trackRef.current;
    if (!track) return;
    const step = getStep();
    const target = loopable ? count + idx : idx;
    virtualIdxRef.current = target;
    activeDotRef.current = idx;
    setActiveDot(idx);
    markProgrammaticScroll();

    track.scrollTo({ left: target * step, behavior: "smooth" });
  };

  return (
    <section className="promo" id={id} aria-labelledby={headingId}>
      <h2 id={headingId}>{locale === "en" ? "Featured Promos" : "Promo Menarik"}</h2>
      <div className="promo-wrap">
        <CenterFocus selector={`#${id} .promo-track`} />
        <div className="promo-track" ref={trackRef}>
          {renderedPromos.map((p, i) => (
            <article className="promo-card" key={`${p.slug}-${i}`}>
              <Link className="promo-img" href={p.href}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt={p.alt} />
              </Link>
              <h3>{p.title}</h3>
              <p className="kat">{p.category}</p>
              <p className="ket">{p.excerpt}</p>
              <Link className="lihat" href={p.href}>
                {locale === "en" ? "View Details" : "Lihat Selengkapnya"}
              </Link>
            </article>
          ))}
        </div>

        <div className="promo-geser">
          {loopable && (
            <button
              type="button"
              className="promo-nav-btn"
              onClick={() => stepBy(-1)}
              aria-label={locale === "en" ? "Previous promo" : "Promo sebelumnya"}
            >
              <ChevronLeft strokeWidth={2.4} />
            </button>
          )}

          <span className="pg-dots" role="tablist" aria-label={locale === "en" ? "Promo slides" : "Slide promo"}>
            {promos.map((p, i) => (
              <button
                key={p.slug + i}
                type="button"
                className={`pg-dot${activeDot === i ? " on" : ""}`}
                onClick={() => scrollToDot(i)}
                aria-label={p.title}
                aria-current={activeDot === i ? "true" : undefined}
              />
            ))}
          </span>

          {loopable && (
            <button
              type="button"
              className="promo-nav-btn"
              onClick={() => stepBy(1)}
              aria-label={locale === "en" ? "Next promo" : "Promo berikutnya"}
            >
              <ChevronRight strokeWidth={2.4} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
