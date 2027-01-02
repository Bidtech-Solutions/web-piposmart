"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const THEME_KEY = "piposmart_theme";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_KEY) {
      applyDomTheme(getSnapshot());
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): "dark" | "light" {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "dark") return "dark";
    if (saved === "light") return "light";
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  } catch {
    return "light";
  }
}

function applyDomTheme(mode: "dark" | "light") {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", mode === "dark");
  document.documentElement.style.colorScheme = mode;
}

/**
 * Ganti tema dengan lingkaran yang melebar dari tombol yang ditekan. Browser tanpa
 * View Transitions, atau pengguna yang mengurangi animasi, langsung berganti warna.
 */
function toggleThemeFrom(el: HTMLElement) {
  const root = document.documentElement;
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    toggleWebsiteTheme();
    return;
  }
  const rect = el.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  root.classList.add("theme-switching");
  const transition = document.startViewTransition(() => flushSync(toggleWebsiteTheme));
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 520, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {
      // Transisi dilewati browser (misalnya tab tersembunyi); tema tetap sudah berganti.
    });
  void transition.finished.finally(() => root.classList.remove("theme-switching"));
}

/** Ikon berputar masuk setiap kali tema berganti. */
function ThemeIcon({ isDark, sunClass = "" }: { isDark: boolean; sunClass?: string }) {
  return (
    <span key={isDark ? "sun" : "moon"} className="theme-icon-in inline-flex">
      {isDark ? <Sun className={`h-4 w-4 ${sunClass}`} /> : <Moon className="h-4 w-4" />}
    </span>
  );
}

export function toggleWebsiteTheme() {
  const next: "dark" | "light" = getSnapshot() === "dark" ? "light" : "dark";
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {
    // ignore storage errors
  }
  applyDomTheme(next);
  listeners.forEach((cb) => cb());
}

export default function ThemeToggle({
  variant = "dashboard",
  className = "",
}: {
  variant?: "dashboard" | "public";
  className?: string;
}) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, () => "light");
  const isDark = theme === "dark";

  if (variant === "public") {
    return (
      <button
        type="button"
        onClick={(e) => toggleThemeFrom(e.currentTarget)}
        aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
        title={isDark ? "Mode Terang" : "Mode Gelap"}
        className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-current/20 bg-white/15 text-current backdrop-blur-xs transition hover:bg-white/25 active:scale-95 ${className}`}
      >
        <ThemeIcon isDark={isDark} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => toggleThemeFrom(e.currentTarget)}
      aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
      title={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
      className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-brand active:scale-95 ${className}`}
    >
      <ThemeIcon isDark={isDark} sunClass="text-amber-400" />
    </button>
  );
}
