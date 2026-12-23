"use client";

import Link from "next/link";
import { forwardRef, useImperativeHandle, useRef, useState, type PointerEvent } from "react";

import type { Locale } from "@/i18n";
import FeatureIcon from "./FeatureIcon";
import SpotlightCard from "./react-bits/SpotlightCard";
import { WASHER_CATEGORIES_EN, WASHER_CATEGORIES_ID } from "./siteData";
import { WASHER_SHOTS } from "./washerShots";

export type WashingMachineHandle = {
  setScroll: (scrollY: number) => void;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const smooth = (t: number) => t * t * (3 - 2 * t);

const PANEL_WINDOWS: [number, number][] = [
  [0.43, 0.5],
  [0.6, 0.67],
  [0.77, 0.84],
];

const WashingMachine = forwardRef<WashingMachineHandle, { locale: Locale }>(({ locale }, ref) => {
  const categories = locale === "en" ? WASHER_CATEGORIES_EN : WASHER_CATEGORIES_ID;

  // Fitur yang terbuka per kategori (drop-down desktop); -1 = semua tertutup.
  // Baris yang terbuka juga menentukan gambar di layar HP.
  const [openRows, setOpenRows] = useState<number[]>(() => categories.map(() => -1));
  const toggleRow = (cat: number, row: number) =>
    setOpenRows((prev) => prev.map((cur, i) => (i === cat ? (cur === row ? -1 : row) : cur)));

  // HP ikut miring mengikuti kursor (desktop, diatur CSS lewat --tx/--ty).
  const tiltPhone = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    e.currentTarget.style.setProperty("--ty", `${(x * 30).toFixed(1)}deg`);
    e.currentTarget.style.setProperty("--tx", `${(-y * 18).toFixed(1)}deg`);
  };
  const resetTilt = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.removeProperty("--ty");
    e.currentTarget.style.removeProperty("--tx");
  };

  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const machineRef = useRef<HTMLDivElement>(null);
  const drumLoadRef = useRef<HTMLImageElement>(null);
  const doorRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const miniPhoneRef = useRef<HTMLDivElement>(null);
  const paginationRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const bubbleRefs = useRef<HTMLDivElement>(null);
  const floorRef = useRef<HTMLDivElement>(null);
  const basketRef = useRef<HTMLImageElement>(null);
  const foldedRef = useRef<HTMLImageElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const screenRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const prevCat = useRef(-1);
  const prevBeat = useRef("");
  const prevPin = useRef("");

  useImperativeHandle(ref, () => ({
    setScroll(scrollY: number) {
      const section = sectionRef.current;
      const track = trackRef.current;
      const sticky = stickyRef.current;
      const machine = machineRef.current;
      const drumLoad = drumLoadRef.current;
      const door = doorRef.current;
      const detail = detailRef.current;
      const phone = miniPhoneRef.current;
      const pagination = paginationRef.current;
      const cta = ctaRef.current;
      if (!section || !track || !sticky || !machine || !drumLoad || !door || !detail || !phone || !pagination || !cta) {
        return;
      }

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) return;

      const vh = window.innerHeight;
      section.style.setProperty("--wash-vh", `${vh}px`);

      let trackTop = 0;
      let cur: HTMLElement | null = track;
      while (cur) {
        trackTop += cur.offsetTop;
        cur = cur.offsetParent as HTMLElement | null;
      }

      const dist = Math.max(1, track.offsetHeight - vh);
      const pinMode = scrollY < trackTop ? "before" : scrollY > trackTop + dist ? "after" : "pinned";
      if (pinMode !== prevPin.current) {
        prevPin.current = pinMode;
        sticky.classList.toggle("pin-fixed", pinMode === "pinned");
        sticky.classList.toggle("pin-end", pinMode === "after");
      }

      const progress = clamp01((scrollY - trackTop) / dist);
      const isMobile = window.matchMedia("(max-width: 820px)").matches;

      const doorOpen = smooth(seg(progress, 0.07, 0.15));
      door.style.transform = `rotateY(${(-74 * doorOpen).toFixed(1)}deg)`;
      drumLoad.style.animationPlayState = doorOpen > 0.02 ? "paused" : "";

      const loadFade = smooth(seg(progress, 0.16, 0.3));
      drumLoad.style.opacity = (1 - 0.88 * loadFade).toFixed(3);

      const machineExit = smooth(seg(progress, 0.25, 0.35));
      machine.style.opacity = (1 - machineExit).toFixed(3);
      machine.style.visibility = machineExit >= 1 ? "hidden" : "visible";
      machine.style.transform = `translate(-50%, calc(-50% + ${(76 * machineExit).toFixed(1)}px)) scale(${((isMobile ? 1 : 1.08) * (1 - 0.15 * machineExit)).toFixed(3)})`;

      const propsFade = smooth(seg(progress, 0.16, 0.29));
      const propOpacity = (1 - propsFade).toFixed(3);
      [basketRef.current, foldedRef.current, bubbleRefs.current, floorRef.current].forEach((el) => {
        if (el) el.style.opacity = propOpacity;
      });

      const activeCat = progress < 0.465 ? 0 : progress < 0.635 ? 1 : progress < 0.805 ? 2 : 3;
      detail.style.opacity = "1";
      detail.style.visibility = progress <= 0.12 ? "hidden" : "visible";
      detail.style.transform = "none";
      detail.style.setProperty("--card", smooth(seg(progress, 0.22, 0.33)).toFixed(3));

      const panels = panelRefs.current;
      const screens = screenRefs.current;
      const panelCount = panels.length;

      panels.forEach((panel, idx) => {
        if (!panel) return;
        const enter = idx === 0 ? 1 : smooth(seg(progress, PANEL_WINDOWS[idx - 1][0], PANEL_WINDOWS[idx - 1][1]));
        const exit = idx === panelCount - 1 ? 0 : smooth(seg(progress, PANEL_WINDOWS[idx][0], PANEL_WINDOWS[idx][1]));
        const alpha = Math.min(enter, 1 - exit);
        panel.style.opacity = alpha.toFixed(3);
        panel.style.visibility = alpha <= 0.001 ? "hidden" : "visible";
        const dy = (exit > 0 ? -54 * exit : 54 * (1 - enter)).toFixed(1);
        const sc = (0.988 + 0.012 * alpha).toFixed(4);
        panel.style.transform = isMobile
          ? `translateY(${dy}px) scale(${sc})`
          : `translateY(calc(-50% + ${dy}px)) scale(${sc})`;

        const scr = screens[idx];
        if (scr) {
          scr.style.opacity = alpha.toFixed(3);
          scr.style.visibility = alpha <= 0.001 ? "hidden" : "visible";
          scr.style.transform = `translateY(${(exit > 0 ? -24 * exit : 24 * (1 - enter)).toFixed(1)}px)`;
        }
      });

      const firstPanel = panels[0];
      if (firstPanel) {
        const firstCards = Array.from(firstPanel.querySelectorAll<HTMLElement>(".detail-list li"));
        const firstHeads = Array.from(firstPanel.querySelectorAll<HTMLElement>("h3, .detail-lead"));

        if (progress < 0.37) {
          firstCards.forEach((c) => (c.style.transform = "none"));
          phone.style.transform = "none";
          const mRect = machine.getBoundingClientRect();
          const cx = mRect.left + mRect.width * 0.525;
          const cy = mRect.top + mRect.height * 0.597;

          const flyFromDrum = (el: HTMLElement, t: number, tilt: number, minScale: number, baseRot = 0) => {
            const rect = el.getBoundingClientRect();
            const dx = cx - (rect.left + rect.width / 2);
            const dy = cy - (rect.top + rect.height / 2);
            const arc = Math.sin(t * Math.PI) * 26;
            el.style.opacity = clamp01(t * 2.6).toFixed(3);
            el.style.transform = `translate(${(dx * (1 - t)).toFixed(1)}px, ${(dy * (1 - t) - arc).toFixed(1)}px) rotate(${(baseRot + tilt * (1 - t)).toFixed(2)}deg) scale(${(minScale + (1 - minScale) * t).toFixed(3)})`;
          };

          firstCards.forEach((cardEl, ci) => {
            const t = smooth(seg(progress, 0.145 + ci * 0.028, 0.265 + ci * 0.028));
            flyFromDrum(cardEl, t, ci % 2 ? 6 : -6, 0.3);
          });

          const phoneT = smooth(seg(progress, 0.2, 0.33));
          flyFromDrum(phone, phoneT, -7, 0.35);

          const headT = smooth(seg(progress, 0.24, 0.33));
          firstHeads.forEach((el) => {
            el.style.opacity = headT.toFixed(3);
            el.style.transform = `translateY(${(18 * (1 - headT)).toFixed(1)}px)`;
          });
        } else {
          firstCards.forEach((el) => {
            el.style.transform = "";
            el.style.opacity = "";
          });
          phone.style.transform = "";
          phone.style.opacity = "";
          firstHeads.forEach((el) => {
            el.style.transform = "";
            el.style.opacity = "";
          });
        }
      }

      const pagIn = smooth(seg(progress, 0.27, 0.35));
      const ctaIn = smooth(seg(progress, 0.93, 0.97));
      const pagOpacity = pagIn * (1 - ctaIn);
      pagination.style.opacity = pagOpacity.toFixed(3);
      pagination.style.visibility = pagOpacity <= 0.001 ? "hidden" : "visible";
      pagination.style.transform = `translate(-50%, ${(10 * ctaIn).toFixed(1)}px) scale(${(1 - 0.08 * ctaIn).toFixed(3)})`;

      if (activeCat !== prevCat.current) {
        prevCat.current = activeCat;
        dotRefs.current.forEach((dot, idx) => dot?.classList.toggle("on", idx === activeCat));
      }

      cta.style.opacity = ctaIn.toFixed(3);
      cta.style.visibility = ctaIn <= 0.001 ? "hidden" : "visible";
      cta.style.transform = `translate(-50%, ${(10 * (1 - ctaIn)).toFixed(1)}px) scale(${(0.94 + 0.06 * ctaIn).toFixed(3)})`;
      const ctaReady = ctaIn > 0.98;
      cta.tabIndex = ctaReady ? 0 : -1;
      cta.style.pointerEvents = ctaReady ? "auto" : "none";

      const beat = progress < 0.14 ? "working" : progress < 0.93 ? "detail" : "cta";
      if (beat !== prevBeat.current) {
        prevBeat.current = beat;
        section.dataset.beat = beat;
      }
    },
  }));

  return (
    <section className="washer" id="mesin" ref={sectionRef} data-beat="working" aria-labelledby="mesin-judul">
      <h2 id="mesin-judul">
        {locale === "en" ? "The machine spins, features open up" : "Mesinnya bekerja, fiturnya terbuka"}
      </h2>
      <p className="wash-sub">
        {locale === "en"
          ? "Just like freshly washed laundry, Piposmart's operational features open up ready for use."
          : "Seperti cucian yang selesai dicuci, fitur Piposmart langsung terbuka siap dipakai juragan."}
      </p>

      <div className="wash-track" ref={trackRef}>
        <div className="wash-sticky" ref={stickyRef}>
          <div className="wash-stage">
            <div className="wash-floor" ref={floorRef} aria-hidden="true" />
            <div className="wash-bubbles" ref={bubbleRefs} aria-hidden="true">
              <i style={{ left: "16%", top: "20%", width: 34, height: 34 }} />
              <i style={{ left: "24%", top: "44%", width: 20, height: 20, animationDelay: "0.7s" }} />
              <i style={{ right: "17%", top: "16%", width: 44, height: 44, animationDelay: "1.2s" }} />
              <i style={{ right: "25%", top: "48%", width: 22, height: 22, animationDelay: "0.4s" }} />
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="basket" ref={basketRef} src="/assets/img-3-basket.webp" alt="" aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="folded" ref={foldedRef} src="/assets/img-4-folded.webp" alt="" aria-hidden="true" />

            <div className="machine" ref={machineRef} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="drum-load" ref={drumLoadRef} src="/assets/img-5-machine.webp" alt="" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="machine-body" src="/assets/img-6-machine-body.webp" alt="" />
              <div className="drum-door" ref={doorRef} />
            </div>

            <div
              className="wash-detail"
              ref={detailRef}
              role="region"
              aria-label={locale === "en" ? "Piposmart feature category guide" : "Penjelasan kategori fitur Piposmart"}
            >
              <p className="wash-title">{locale === "en" ? "Piposmart Features" : "Fitur Unggulan Piposmart"}</p>

              <div className="wash-phone-fly" ref={miniPhoneRef} aria-hidden="true">
                <div className="mini-phone wash-phone" onPointerMove={tiltPhone} onPointerLeave={resetTilt}>
                  <div className="mini-screen">
                    {categories.map((cat, idx) => {
                      const shots = WASHER_SHOTS[cat.id];
                      const current = shots.rows[openRows[idx]] ?? shots.cover;
                      return (
                        <div
                          key={cat.id}
                          ref={(el) => {
                            screenRefs.current[idx] = el;
                          }}
                          className={`mp-screen mp-shot${idx === 0 ? " on" : ""}`}
                        >
                          {[...new Set([shots.cover, ...shots.rows])].map((src) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={src} src={src} alt="" className={src === current ? "on" : undefined} />
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="detail-panels">
                {categories.map((cat, idx) => (
                  <div
                    key={cat.id}
                    className="detail-panel"
                    data-panel={idx}
                    ref={(el) => {
                      panelRefs.current[idx] = el;
                    }}
                  >
                    <h3>{cat.title}</h3>
                    <p className="detail-lead">{cat.lead}</p>
                    <ul className="detail-list">
                      {cat.cards.map((card, row) => (
                        <li key={card.title} className={openRows[idx] === row ? "open" : undefined}>
                          <div className="wash-card has-spot">
                            <SpotlightCard
                              className="wash-spot"
                              theme="light"
                              spotlightColor="#ff7d88"
                              intensity={0.85}
                              spotlightSize={320}
                              softness={0.85}
                              borderGlow={0.55}
                              proximity={70}
                              smoothing={0.35}
                              ambient={false}
                              flare={false}
                              grain={0}
                            >
                              <div className="wash-inner">
                                <button
                                  type="button"
                                  className="wc-top"
                                  aria-expanded={openRows[idx] === row}
                                  onClick={() => toggleRow(idx, row)}
                                >
                                  <span className="wc-icon" aria-hidden="true">
                                    <FeatureIcon name={card.icon} />
                                  </span>
                                  <b>{card.title}</b>
                                  <span className="wc-caret" aria-hidden="true" />
                                </button>
                                <span className="wc-drop">
                                  <span className="wash-desc">{card.desc}</span>
                                </span>
                              </div>
                            </SpotlightCard>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="wash-foot">
              <div className="wash-pagination" ref={paginationRef} aria-hidden="true">
                <span className="page-dots">
                  {categories.map((cat, idx) => (
                    <span
                      key={cat.id}
                      ref={(el) => {
                        dotRefs.current[idx] = el;
                      }}
                      className={`page-dot${idx === 0 ? " on" : ""}`}
                    />
                  ))}
                </span>
              </div>
              <Link className="wash-cta" ref={ctaRef} href="/fitur">
                {locale === "en" ? "Explore all features" : "Lihat semua fitur"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});

WashingMachine.displayName = "WashingMachine";
export default WashingMachine;
