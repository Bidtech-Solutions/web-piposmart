"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Pemicu animasi masuk saat elemen terlihat di layar (sekali saja). Anak memakai kelas
 * `reveal reveal-up|left|right` (globals.css) dan `--reveal-delay`; animasi aktif ketika
 * ancestor punya data-active="true". Reduced motion ditangani di CSS (langsung tampil).
 */
export default function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} data-active={active} className={className}>
      {children}
    </div>
  );
}
