"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { Locale } from "@/i18n";

/**
 * Slider daftar perangkat: maksimal 5 kartu terlihat (3 di tablet, 2 di HP, diatur CSS),
 * sisanya digeser per halaman. Kontrol hanya muncul kalau barangnya lebih dari satu halaman.
 */
export default function DeviceSlider({ children, locale }: { children: ReactNode; locale: Locale }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [{ page, pages }, setState] = useState({ page: 0, pages: 1 });

  // Satu halaman = lebar isi track + gap antar kartu.
  const pageStep = (track: HTMLElement) => {
    const style = getComputedStyle(track);
    const inner = track.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return inner + (parseFloat(style.columnGap) || 0);
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => {
      const step = pageStep(track);
      const max = track.scrollWidth - track.clientWidth;
      const total = max > 1 ? Math.ceil(max / step - 0.01) + 1 : 1;
      // Halaman terakhir bisa lebih pendek dari satu langkah, jadi mentok kanan = halaman terakhir.
      const current = track.scrollLeft >= max - 1 ? total - 1 : Math.round(track.scrollLeft / step);
      setState({ page: Math.min(current, total - 1), pages: total });
    };
    update();
    track.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(track);
    return () => {
      track.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [children]);

  const goTo = (target: number) => {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: target * pageStep(track), behavior: "smooth" });
  };

  const isEn = locale === "en";

  return (
    <>
      <div className="devices-grid" ref={trackRef}>
        {children}
      </div>
      {pages > 1 && (
        <div className="promo-geser">
          <button
            type="button"
            className="promo-nav-btn"
            onClick={() => goTo(page - 1)}
            disabled={page === 0}
            aria-label={isEn ? "Previous devices" : "Perangkat sebelumnya"}
          >
            <ChevronLeft strokeWidth={2.4} />
          </button>
          <span className="pg-dots">
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                type="button"
                className={`pg-dot${page === i ? " on" : ""}`}
                onClick={() => goTo(i)}
                aria-label={`${isEn ? "Page" : "Halaman"} ${i + 1}`}
                aria-current={page === i ? "true" : undefined}
              />
            ))}
          </span>
          <button
            type="button"
            className="promo-nav-btn"
            onClick={() => goTo(page + 1)}
            disabled={page === pages - 1}
            aria-label={isEn ? "Next devices" : "Perangkat berikutnya"}
          >
            <ChevronRight strokeWidth={2.4} />
          </button>
        </div>
      )}
    </>
  );
}
