"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export default function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const mobileSix =
      window.innerWidth <= 820 ? Array.from(document.querySelectorAll<HTMLElement>(".six-card")) : [];

    const countUpRupiah = (el: HTMLElement) => {
      const end = Number(el.dataset.count || 0);
      const start = performance.now();
      const dur = 1300;
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / dur);
        el.textContent = "Rp" + Math.round(end * (1 - (1 - p) ** 3)).toLocaleString("id-ID");
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const formatInt = (n: number) => Math.round(n).toLocaleString("id-ID");

    if (reduce || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("in"));
      mobileSix.forEach((el) => el.classList.add("in"));
      document.querySelectorAll<HTMLElement>(".sebar-num").forEach((el) => {
        el.textContent = formatInt(Number(el.dataset.count || 0));
      });
      const cta = document.getElementById("cta-panel");
      if (cta) cta.classList.add("in");
      return;
    }

    const revealIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          el.classList.add("in");
          const counter = el.querySelector<HTMLElement>("[data-count]");
          if (counter && !counter.classList.contains("sebar-num")) {
            countUpRupiah(counter);
          }
          revealIo.unobserve(el);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px 0px" },
    );

    targets.forEach((el) => revealIo.observe(el));
    mobileSix.forEach((el) => revealIo.observe(el));

    const cta = document.getElementById("cta-panel");
    let ctaIo: IntersectionObserver | null = null;
    if (cta) {
      ctaIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              cta.classList.add("in");
              ctaIo?.disconnect();
            }
          });
        },
        { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
      );
      ctaIo.observe(cta);
    }

    const sebarNums = Array.from(document.querySelectorAll<HTMLElement>(".sebar-num"));
    let sebarIo: IntersectionObserver | null = null;
    if (sebarNums.length) {
      sebarIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target as HTMLElement;
            sebarIo?.unobserve(el);
            const target = Number(el.dataset.count || 0);
            const start = performance.now();
            const dur = 1500;
            const step = (now: number) => {
              const g = Math.min(1, (now - start) / dur);
              const eased = 1 - (1 - g) ** 3;
              el.textContent = formatInt(target * eased);
              if (g < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          });
        },
        { threshold: 0.45 },
      );
      sebarNums.forEach((el) => sebarIo?.observe(el));
    }

    return () => {
      revealIo.disconnect();
      ctaIo?.disconnect();
      sebarIo?.disconnect();
    };
  }, [pathname]);

  return null;
}
