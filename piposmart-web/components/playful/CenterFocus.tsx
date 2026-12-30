"use client";

import { useEffect } from "react";

/**
 * Menandai kartu yang tidak berada di tengah carousel dengan kelas `is-side`
 * (diburamkan lewat CSS di mobile).
 */
export default function CenterFocus({ selector }: { selector: string }) {
  useEffect(() => {
    const track = document.querySelector<HTMLElement>(selector);
    if (!track) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = track.getBoundingClientRect();
      const middle = box.left + box.width / 2;
      const cards = Array.from(track.children) as HTMLElement[];
      const distances = cards.map((card) => {
        const r = card.getBoundingClientRect();
        return Math.abs(r.left + r.width / 2 - middle);
      });
      const nearest = Math.min(...distances);
      cards.forEach((card, i) => card.classList.toggle("is-side", distances[i] > nearest + 1));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    track.addEventListener("scroll", schedule, { passive: true });
    const ro = new ResizeObserver(schedule);
    ro.observe(track);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", schedule);
      ro.disconnect();
    };
  }, [selector]);

  return null;
}
