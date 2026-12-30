"use client";

import { useRef, type MouseEvent, type ReactNode } from "react";

/**
 * Daftar FAQ dengan buka-tutup yang dianimasikan. Isinya tetap <details>/<summary> biasa,
 * jadi tanpa JavaScript atau dengan "kurangi animasi" tetap bisa dibuka seperti bawaan browser.
 */
export default function FaqList({ children }: { children: ReactNode }) {
  const running = useRef(new WeakMap<HTMLDetailsElement, Animation>());

  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    const summary = (event.target as HTMLElement).closest("summary");
    const item = summary?.parentElement;
    if (!(item instanceof HTMLDetailsElement)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();

    // Diklik lagi saat masih bergerak: lanjutkan dari tinggi saat ini ke arah sebaliknya.
    const opening = !item.open || item.hasAttribute("data-closing");
    const from = item.offsetHeight;
    running.current.get(item)?.cancel();
    item.open = opening;
    const to = item.offsetHeight;
    // Saat menutup, isi harus tetap terpasang sampai animasi selesai.
    item.open = true;
    item.toggleAttribute("data-closing", !opening);
    item.style.overflow = "hidden";

    const animation = item.animate(
      { height: [`${from}px`, `${to}px`] },
      { duration: 340, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    running.current.set(item, animation);
    animation.onfinish = () => {
      item.open = opening;
      item.removeAttribute("data-closing");
      item.style.overflow = "";
    };
  };

  return (
    <div className="faq" onClick={onClick}>
      {children}
    </div>
  );
}
