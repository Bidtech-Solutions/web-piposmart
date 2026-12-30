"use client";

import { useEffect, useRef, useState } from "react";

// Angka akhir sama dengan counter di situs lama (Elementor): durasi 2 detik.
const TARGETS = [9000, 500, 60, 5000];
const DURATION = 2000;

export default function CoverageStats({ labels }: { labels: string[] }) {
  const ref = useRef<HTMLDListElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (reduceMotion) {
          setProgress(1);
          return;
        }
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min((now - start) / DURATION, 1);
          setProgress(p);
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  // Angka tumbuh dari kecil ke ukuran penuh (ease-out) selagi menghitung naik.
  const eased = 1 - Math.pow(1 - progress, 3);

  return (
    <dl ref={ref} className="mt-4 flex justify-around">
      {labels.map((label, i) => (
        <div key={label} className="text-center">
          <dd
            style={{ transform: `scale(${0.45 + 0.55 * eased})`, opacity: 0.35 + 0.65 * eased }}
            className="text-[30px] font-medium leading-none text-brand will-change-transform"
          >
            {Math.round(TARGETS[i] * progress).toLocaleString("en-US")}+
          </dd>
          <dt className="mt-1 text-[19px] text-[#343f5a]">{label}</dt>
        </div>
      ))}
    </dl>
  );
}
