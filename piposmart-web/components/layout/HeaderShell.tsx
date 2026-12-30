"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";

const HERO_PATHS = ["/", "/harga", "/solusi-bisnis"];

function subscribeScroll(cb: () => void) {
  window.addEventListener("scroll", cb, { passive: true });
  return () => window.removeEventListener("scroll", cb);
}

/**
 * Bar navigasi sticky. Di beranda dan sebelum di-scroll bar transparan dan naik ke atas hero
 * (margin negatif setinggi bar); setelah di-scroll, atau di halaman lain, bar jadi merah solid.
 * Harus anak langsung <body> agar sticky bekerja sepanjang halaman.
 */
export default function HeaderShell({ children }: { children: ReactNode }) {
  // Halaman yang dibuka dengan hero berlatar gradien: bar transparan menyatu dengan hero.
  const isHome = HERO_PATHS.includes(usePathname());
  const scrolled = useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > 8,
    () => false,
  );
  const solid = !isHome || scrolled;

  return (
    <header
      className={`sticky top-0 z-40 text-white transition-[background-color,box-shadow] duration-200 ${
        solid ? "bg-brand shadow-md" : "bg-transparent"
      } ${isHome ? "-mb-[var(--nav-h)]" : ""}`}
    >
      {children}
    </header>
  );
}
