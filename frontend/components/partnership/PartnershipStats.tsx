"use client";

import { useEffect, useRef, useState } from "react";

import { partnershipStatTargets } from "@/lib/partnership";

const DURATION = 2000;

export default function PartnershipStats({ labels }: { labels: string[] }) {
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
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const eased = 1 - Math.pow(1 - progress, 3);

  return (
    <section className="relative z-20 -mt-14 px-4 sm:-mt-16 lg:-mt-[82px]">
      <div className="mx-auto max-w-site rounded-[10px] bg-[linear-gradient(180deg,#E51418_0%,#BD3758_100%)] px-6 py-6 shadow-xl sm:px-8 sm:py-8">
        <dl ref={ref} className="mx-auto grid max-w-[871px] grid-cols-2 gap-y-6 text-center md:grid-cols-4">
          {labels.map((label, i) => {
            const { target, suffix } = partnershipStatTargets[i];
            return (
              <div key={label}>
                <dd className="font-heading text-[28px] font-normal leading-tight text-white sm:text-[36px] lg:text-[45px]">
                  {Math.round(target * eased).toLocaleString("en-US")}
                  {suffix}
                </dd>
                <dt className="mt-1 text-xs font-normal text-white/95 sm:text-sm lg:text-[15px]">{label}</dt>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
