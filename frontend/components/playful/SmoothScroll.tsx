"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

type ScrollListener = (scroll: number) => void;

const listeners = new Set<ScrollListener>();
let lenisInstance: Lenis | null = null;
let lastScrollY = 0;

export function subscribeLenisScroll(fn: ScrollListener) {
  listeners.add(fn);
  fn(lastScrollY);
  return () => {
    listeners.delete(fn);
  };
}

export function getLenisInstance() {
  return lenisInstance;
}

export function getCurrentScrollY() {
  return lastScrollY;
}

export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const html = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    html.classList.add("js");
    if (reduce) html.classList.add("reduce");
    else html.classList.remove("reduce");

    const emit = (y: number) => {
      lastScrollY = y;
      listeners.forEach((fn) => fn(y));
    };

    if (reduce) {
      const onScroll = () => emit(window.scrollY);
      window.addEventListener("scroll", onScroll, { passive: true });
      emit(window.scrollY);
      return () => window.removeEventListener("scroll", onScroll);
    }

    const lenis = new Lenis({
      lerp: window.innerWidth <= 820 ? 0.15 : 0.09,
      wheelMultiplier: window.innerWidth <= 820 ? 0.88 : 1,
      smoothWheel: true,
    });
    lenisInstance = lenis;
    lenis.on("scroll", (e) => emit(e.scroll));
    const onNativeScroll = () => {
      if (Math.abs(window.scrollY - lastScrollY) > 0.5) emit(window.scrollY);
    };
    window.addEventListener("scroll", onNativeScroll, { passive: true });

    let rafId = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    const onAnchorClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
      if (!target) return;
      const href = target.getAttribute("href") ?? "";
      if (href === "#") {
        e.preventDefault();
        return;
      }
      if (href.length > 1) {
        const dest = document.querySelector(href);
        if (dest) {
          e.preventDefault();
          lenis.scrollTo(dest as HTMLElement, { offset: window.innerWidth <= 820 ? 0 : -20 });
        }
      }
    };
    document.addEventListener("click", onAnchorClick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onNativeScroll);
      document.removeEventListener("click", onAnchorClick);
      lenis.destroy();
      if (lenisInstance === lenis) lenisInstance = null;
    };
  }, []);

  useEffect(() => {
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    if (hash && hash.length > 1) {
      const el = document.querySelector(hash);
      if (el) {
        if (lenisInstance) lenisInstance.scrollTo(el as HTMLElement, { offset: -20, immediate: true });
        else el.scrollIntoView();
        return;
      }
    }
    if (lenisInstance) lenisInstance.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
    lastScrollY = 0;
    listeners.forEach((fn) => fn(0));
  }, [pathname]);

  return null;
}
