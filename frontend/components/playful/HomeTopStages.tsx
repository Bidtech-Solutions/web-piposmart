"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

const subscribeReducedMotion = (cb: () => void) => {
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
};
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getServerReducedMotion = () => false;

import type { Locale } from "@/i18n";
import { LINKS } from "./siteData";
import BubbleBelt from "./BubbleBelt";
import FoamDivider from "./FoamDivider";
import { mountHeroPhone, PAGED_QUERY, type PhoneController } from "./HeroPhoneStage";
import HomeHeroHeadline from "./HomeHeroHeadline";
import { subscribeLenisScroll } from "./SmoothScroll";
import WashingMachine, { type WashingMachineHandle } from "./WashingMachine";

const DRUM_DOT_COORDS: [number, number, number][] = [
  [650, 500, 7], [641, 551, 7], [615, 596, 7], [575, 630, 7], [526, 648, 7], [474, 648, 7],
  [425, 630, 7], [385, 596, 7], [359, 551, 7], [350, 500, 7], [359, 449, 7], [385, 404, 7],
  [425, 370, 7], [474, 352, 7], [526, 352, 7], [575, 370, 7], [615, 404, 7], [641, 449, 7],
  [703, 527, 8], [689, 578, 8], [663, 625, 8], [625, 663, 8], [579, 689, 8], [527, 703, 8],
  [473, 703, 8], [422, 689, 8], [375, 663, 8], [337, 625, 8], [311, 579, 8], [297, 527, 8],
  [297, 473, 8], [311, 422, 8], [337, 375, 8], [375, 337, 8], [421, 311, 8], [473, 297, 8],
  [527, 297, 8], [578, 311, 8], [625, 337, 8], [663, 375, 8], [689, 421, 8], [703, 473, 8],
  [753, 567, 8.5], [734, 619, 8.5], [704, 665, 8.5], [665, 703, 8.5], [619, 733, 8.5], [568, 753, 8.5],
  [514, 762, 8.5], [459, 759, 8.5], [407, 745, 8.5], [358, 720, 8.5], [315, 686, 8.5], [281, 643, 8.5],
  [256, 594, 8.5], [241, 541, 8.5], [238, 487, 8.5], [247, 433, 8.5], [266, 381, 8.5], [296, 335, 8.5],
  [335, 297, 8.5], [381, 267, 8.5], [432, 247, 8.5], [486, 238, 8.5], [541, 241, 8.5], [593, 255, 8.5],
  [642, 280, 8.5], [685, 314, 8.5], [719, 357, 8.5], [744, 406, 8.5], [759, 459, 8.5], [762, 513, 8.5],
  [794, 621, 9], [769, 670, 9], [735, 714, 9], [694, 752, 9], [648, 782, 9], [596, 803, 9],
  [542, 815, 9], [487, 818, 9], [432, 811, 9], [379, 794, 9], [330, 769, 9], [286, 735, 9],
  [248, 694, 9], [218, 648, 9], [197, 596, 9], [185, 542, 9], [182, 487, 9], [189, 432, 9],
  [206, 379, 9], [231, 330, 9], [265, 286, 9], [306, 248, 9], [352, 218, 9], [404, 197, 9],
  [458, 185, 9], [513, 182, 9], [568, 189, 9], [621, 206, 9], [670, 231, 9], [714, 265, 9],
  [752, 306, 9], [782, 352, 9], [803, 404, 9], [815, 458, 9], [818, 513, 9], [811, 568, 9],
];

export default function HomeTopStages({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const heroRef = useRef<HTMLElement>(null);
  const phoneStageRef = useRef<HTMLDivElement>(null);
  const nextHeadRef = useRef<HTMLDivElement>(null);
  const nextStatsRef = useRef<HTMLDivElement>(null);
  const washerRef = useRef<WashingMachineHandle>(null);

  const reduce = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion);

  useEffect(() => {
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const heroNode = heroRef.current;

    let phoneCtrl: PhoneController | null = null;
    let statEls: HTMLElement[] = [];

    let statsVis = 1;
    const syncVisibility = (scrollY: number) => {
      const paged = window.matchMedia(PAGED_QUERY).matches;
      const vh = window.innerHeight;
      ["selanjutnya", "fitur"].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        // Section fitur tetap terlihat saat sudah dilewati.
        const gap = id === "fitur" ? Math.max(0, el.offsetTop - scrollY) : Math.abs(el.offsetTop - scrollY);
        const vis = paged ? Math.min(1, Math.max(0, (0.45 - gap / vh) / 0.35)) : 1;
        el.style.setProperty("--vis", vis.toFixed(3));
        if (id === "selanjutnya") statsVis = vis;
      });
    };

    const syncScroll = (scrollY: number) => {
      syncVisibility(scrollY);
      const heroEl = heroRef.current;
      const stageEl = phoneStageRef.current;
      if (!heroEl || !stageEl) return;

      const heroH = heroEl.offsetHeight || 1;
      const heroPct = Math.min(1, Math.max(0, scrollY / heroH));
      heroEl.style.setProperty("--sp", heroPct.toFixed(4));

      const pose = phoneCtrl ? phoneCtrl.setScroll(scrollY) : null;
      washerRef.current?.setScroll(scrollY);

      if (pose) {
        stageEl.style.visibility =
          pose.y + pose.h / 2 < -40 || pose.y - pose.h / 2 > window.innerHeight + 40 ? "hidden" : "visible";
      }

      // Angka menghitung naik seiring teks muncul.
      statEls.forEach((stat) => {
        const num = stat.querySelector<HTMLElement>(".num");
        if (num) num.textContent = String(Math.round(Number(num.dataset.count || 0) * statsVis));
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !phoneCtrl || !heroRef.current) return;
      const rect = heroRef.current.getBoundingClientRect();
      phoneCtrl.setPointer(((e.clientX - rect.left) / rect.width) * 2 - 1, ((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    const onPointerLeave = () => phoneCtrl?.setPointer(0, 0);

    let cancelled = false;
    let unsubScroll: (() => void) | null = null;
    let onResize = () => {};

    const boot = async () => {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((res) => setTimeout(res, 1600)),
        ]);
      } catch {
        // Ignore font load errors and continue gracefully
      }
      if (cancelled) return;

      if (nextStatsRef.current) {
        statEls = Array.from(nextStatsRef.current.querySelectorAll<HTMLElement>(".next-stat"));
      }
      document.documentElement.classList.add("ready");
      await new Promise((res) => setTimeout(res, 140));
      if (cancelled) return;

      if (phoneStageRef.current) {
        phoneCtrl = mountHeroPhone(phoneStageRef.current, isReduced);
      }
      unsubScroll = subscribeLenisScroll(syncScroll);
      syncScroll(window.scrollY);
      onResize = () => {
        syncScroll(window.scrollY);
      };
      window.addEventListener("resize", onResize);

      if (!isReduced && heroNode) {
        heroNode.addEventListener("pointermove", onPointerMove, { passive: true });
        heroNode.addEventListener("pointerleave", onPointerLeave);
      }
    };

    boot();

    return () => {
      cancelled = true;
      unsubScroll?.();
      window.removeEventListener("resize", onResize);
      if (heroNode) {
        heroNode.removeEventListener("pointermove", onPointerMove);
        heroNode.removeEventListener("pointerleave", onPointerLeave);
      }
      phoneCtrl?.destroy();
    };
  }, []);

  return (
    <>
      <section className="hero" id="hero" ref={heroRef}>
        <svg className="stage-glow drum" viewBox="0 0 1000 1000" aria-hidden="true">
          <defs>
            <radialGradient id="glow" cx="46%" cy="42%" r="60%">
              <stop offset="0" stopColor="rgba(255,205,208,.26)" />
              <stop offset=".5" stopColor="rgba(255,140,145,.12)" />
              <stop offset="1" stopColor="rgba(255,110,115,0)" />
            </radialGradient>
          </defs>
          <circle cx="500" cy="500" r="498" fill="url(#glow)" />
          <g className="drum-rotor">
            <circle cx="500" cy="500" r="392" fill="rgba(255,255,255,.018)" />
            <circle cx="500" cy="500" r="392" fill="none" stroke="rgba(255,255,255,.075)" strokeWidth="3" />
            <circle cx="500" cy="500" r="368" fill="none" stroke="rgba(146,2,12,.07)" strokeWidth="10" />
            <circle cx="500" cy="500" r="112" fill="none" stroke="rgba(255,255,255,.055)" strokeWidth="2.5" />
            {[15, 135, 255].map((deg) => (
              <path
                key={deg}
                d="M500 500 m0 -368 a368 368 0 0 1 128 26 l-34 66 a300 300 0 0 0 -94 -20 Z"
                fill="rgba(255,255,255,.032)"
                transform={`rotate(${deg} 500 500)`}
              />
            ))}
            {DRUM_DOT_COORDS.map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="rgba(146,2,12,.07)" />
            ))}
          </g>
        </svg>

        <BubbleBelt heroRef={heroRef} />
        <FoamDivider />

        <div className="hero-inner">
          <HomeHeroHeadline locale={locale} reduce={reduce} />
        </div>
        <div className="hero-phone-space" aria-hidden="true" />
      </section>

      <div id="phone-stage" ref={phoneStageRef} />

      <section className="next" id="selanjutnya">
        <div className="next-sticky">
          <div className="next-head" id="next-head" ref={nextHeadRef}>
            <h2>{isEn ? "Today at your laundry" : "Hari ini di laundry kamu"}</h2>
            <p>{isEn ? "Check revenue and live orders the moment you open the app." : "Cek omzet dan pesanan saat membuka aplikasi."}</p>
          </div>

          <div className="next-stats" id="next-stats" ref={nextStatsRef}>
          <div className="next-stat l1">
            <div className="top">
              <span className="ic">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="4" y="15" width="18" height="27" rx="4" />
                    <rect x="26" y="15" width="18" height="27" rx="4" />
                    <circle cx="13" cy="29" r="5.5" />
                    <circle cx="35" cy="29" r="5.5" />
                    <path d="M8 20h.1M30 20h.1" />
                  </g>
                </svg>
              </span>
              <span className="numwrap">
                <span className="num" data-count="30">30</span>
                <span className="suf">+</span>
              </span>
            </div>
            <div className="lab">{isEn ? "Laundry partners" : "Partner laundry"}</div>
            <p className="desc">
              {isEn ? "Laundries showcased as verified partners on Piposmart." : "Laundry yang sudah tampil sebagai partner di situs Piposmart."}
            </p>
          </div>

          <div className="next-stat l2">
            <div className="top">
              <span className="ic">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="10" y="5" width="28" height="38" rx="6" />
                    <path d="M10 14h28" />
                    <circle cx="24" cy="28" r="9" />
                    <path d="M17.5 28c2.2-2.4 4.3-2.4 6.5 0s4.3 2.4 6.5 0" />
                    <path d="M15 9.5h.1M20 9.5h.1" />
                  </g>
                </svg>
              </span>
              <span className="numwrap">
                <span className="num" data-count="11">11</span>
              </span>
            </div>
            <div className="lab">{isEn ? "Operational features" : "Fitur operasional"}</div>
            <p className="desc">
              {isEn ? "From customer deposits to loyalty analytics inside one app." : "Dari deposit pelanggan sampai laporan loyalitas, dalam satu aplikasi."}
            </p>
          </div>

          <div className="next-stat r1">
            <div className="top">
              <span className="ic">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 4h22v40l-3.7-2.8L27.6 44l-3.6-2.8L20.3 44l-3.6-2.8L13 44V4Z" />
                    <path d="M19 35V27M24 35V21M29 35V15" />
                  </g>
                </svg>
              </span>
              <span className="numwrap">
                <span className="num" data-count="7">7</span>
              </span>
            </div>
            <div className="lab">{isEn ? "Automated reports" : "Laporan otomatis"}</div>
            <p className="desc">
              {isEn ? "Profit, receivables, to customer loyalty compiled automatically." : "Keuntungan, piutang, sampai loyalitas — tersusun sendiri tanpa rekap manual."}
            </p>
          </div>

          <div className="next-stat r2">
            <div className="top">
              <span className="ic">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="6" y="11" width="31" height="31" rx="6" />
                    <path d="M6 20h31M15 6v9M28 6v9" />
                    <path d="M15 31l4.5 4.5L28 27" />
                    <circle cx="40" cy="9" r="4" />
                    <circle cx="43" cy="17" r="2.4" />
                  </g>
                </svg>
              </span>
              <span className="numwrap">
                <span className="num" data-count="14">14</span>
                <span className="suf word">{isEn ? "days" : "hari"}</span>
              </span>
            </div>
            <div className="lab">{isEn ? "Free trial" : "Coba gratis"}</div>
            <p className="desc">
              {isEn ? "Try every single feature freely before committing to a plan." : "Semua fitur bisa dicoba dulu sebelum juragan berlangganan."}
            </p>
          </div>
        </div>
        <div className="next-phone-space" aria-hidden="true" />
        </div>
        <div className="section-barrier section-barrier-next" aria-hidden="true" />
      </section>

      <section className="six" id="fitur" aria-labelledby="fitur-judul">
        <div className="six-grid" id="six-grid">
          <div className="six-pin-track">
            <div className="six-pin-sticky">
              <div className="six-phone-wrap">
                <div className="six-panel" aria-hidden="true" />
                <div className="six-phone" id="six-phone" aria-hidden="true" />
              </div>
            </div>
          </div>

          {/* Penjelasan singkat tentang Piposmart. */}
          <div className="six-about">
            <p className="six-about-kicker">{isEn ? "About Piposmart" : "Tentang Piposmart"}</p>
            <h2 id="fitur-judul">{isEn ? "One app for every laundry task" : "Satu aplikasi untuk semua urusan laundry"}</h2>
            <p>
              {isEn
                ? "Piposmart is a cashier and management app for laundries. Record orders, manage customer deposits, and track revenue and expenses, with reports compiled automatically."
                : "Piposmart adalah aplikasi kasir dan manajemen laundry. Catat pesanan, kelola deposit pelanggan, dan pantau omzet serta pengeluaran, dengan laporan yang tersusun otomatis."}
            </p>
            <a href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
              {isEn ? "14-Day Free Trial" : "Coba Gratis 14 Hari"}
            </a>
          </div>

        </div>
        <div className="section-barrier section-barrier-six" aria-hidden="true" />
      </section>

      <WashingMachine ref={washerRef} locale={locale} />
    </>
  );
}
