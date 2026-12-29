"use client";

import { ArrowRight, ChevronDown, ExternalLink } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { Locale } from "@/i18n";
import FeatureIcon from "./FeatureIcon";
import { getHeaderNav, LINKS, type HeaderDropdownItem, type HeaderNavItem } from "./siteData";
import { subscribeLenisScroll } from "./SmoothScroll";

function StoreBadges({ locale, onSelect }: { locale: Locale; onSelect: () => void }) {
  const isEn = locale === "en";
  const hasAppStore = Boolean(LINKS.appStore);
  const iosWaHref = `https://wa.me/62811773036?text=${encodeURIComponent(
    isEn
      ? "Hello Piposmart, when will the iOS App Store version be released?"
      : "Halo Piposmart, kapan aplikasi versi App Store (iOS) dirilis?",
  )}`;
  const appStoreHref = hasAppStore ? LINKS.appStore : iosWaHref;
  const appStoreSublabel = hasAppStore
    ? isEn
      ? "DOWNLOAD ON"
      : "UNDUH DI"
    : isEn
      ? "COMING SOON"
      : "SEGERA HADIR";

  return (
    <div className="nav-store-badges">
      <a
        className="nav-store-badge"
        href={LINKS.playStore}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onSelect}
        aria-label={isEn ? "Download on Google Play" : "Unduh di Google Play"}
      >
        <svg className="nav-store-svg" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M3.6 2.3a1.5 1.5 0 0 0-.6 1.2v17c0 .5.2.9.6 1.2l.1.1 9.5-9.5v-.2L3.7 2.2l-.1.1Z" />
          <path fill="#FBBC04" d="m16.4 15.3-3.2-3.2v-.2l3.2-3.2.1.1 3.7 2.1c1.1.6 1.1 1.6 0 2.2l-3.7 2.1-.1.1Z" />
          <path fill="#EA4335" d="M16.5 15.2 13.2 12 3.6 21.6c.4.4 1 .4 1.6.1l11.3-6.5Z" />
          <path fill="#34A853" d="M16.5 8.8 5.2 2.3c-.6-.3-1.2-.3-1.6.1L13.2 12l3.3-3.2Z" />
        </svg>
        <span className="nav-store-meta">
          <small>{isEn ? "GET IT ON" : "TERSEDIA DI"}</small>
          <b>Google Play</b>
        </span>
      </a>

      <a
        className={`nav-store-badge${hasAppStore ? "" : " is-coming-soon"}`}
        href={appStoreHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onSelect}
        title={
          hasAppStore
            ? isEn
              ? "Download Piposmart on App Store"
              : "Unduh Piposmart di App Store"
            : isEn
              ? "iOS App Store version coming soon — ask our team via WhatsApp"
              : "Versi App Store (iOS) segera hadir — tanya tim Piposmart via WhatsApp"
        }
        aria-label={
          hasAppStore
            ? isEn
              ? "Download on App Store"
              : "Unduh di App Store"
            : isEn
              ? "App Store coming soon"
              : "App Store segera hadir"
        }
      >
        <svg className="nav-store-svg is-apple" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11Z" />
        </svg>
        <span className="nav-store-meta">
          <small>{appStoreSublabel}</small>
          <b>App Store</b>
        </span>
      </a>
    </div>
  );
}

/** Susun item menjadi kolom: per kelompok bila ada, selain itu dibagi rata ke tiga kolom. */
function columns(items: HeaderDropdownItem[]) {
  if (items.some((item) => item.group)) {
    const sorted = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const titles = [...new Set(sorted.map((item) => item.group))];
    return titles.map((title) => ({ title, items: sorted.filter((item) => item.group === title) }));
  }
  const size = Math.ceil(items.length / 3);
  return [0, 1, 2].map((i) => ({ title: undefined, items: items.slice(i * size, (i + 1) * size) }));
}

function DesktopSubItem({ sub, onSelect }: { sub: HeaderDropdownItem; onSelect: () => void }) {
  const detail = sub.desc ?? sub.sublabel;
  const content = (
    <>
      <span className="nav-subic" aria-hidden="true">
        <FeatureIcon name={sub.icon} />
      </span>
      <span className="nav-submeta">
        <b>{sub.shortLabel ?? sub.label}</b>
        {detail && <small>{detail}</small>}
      </span>
      {sub.external && <ExternalLink className="nav-subext" size={14} aria-hidden="true" />}
    </>
  );
  return sub.external ? (
    <a href={sub.href} target="_blank" rel="noopener noreferrer" className="nav-subitem" onClick={onSelect}>
      {content}
    </a>
  ) : (
    <Link href={sub.href} className="nav-subitem" onClick={onSelect}>
      {content}
    </Link>
  );
}

export default function Header({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [openDropdownState, setOpenDropdownState] = useState<{
    key: HeaderNavItem["key"];
    path: string;
  } | null>(null);
  const [mobileAccordionKey, setMobileAccordionKey] = useState<HeaderNavItem["key"] | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const headerRef = useRef<HTMLElement>(null);

  const menuOpen = openPath === pathname;
  const openDropKey =
    openDropdownState && openDropdownState.path === pathname ? openDropdownState.key : null;

  const navItems = getHeaderNav(locale);
  const isLightPageTop =
    (pathname.startsWith("/artikel/") && pathname !== "/artikel") ||
    (pathname.startsWith("/fitur/") && pathname !== "/fitur") ||
    (pathname.startsWith("/solusi/") && pathname !== "/solusi");

  const setMenuOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    setOpenPath((prev) => {
      const cur = prev === pathname;
      const resolved = typeof next === "function" ? next(cur) : next;
      return resolved ? pathname : null;
    });
  };

  const cancelCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openDropdown = (key: HeaderNavItem["key"]) => {
    cancelCloseTimer();
    setOpenDropdownState({ key, path: pathname });
  };

  const scheduleCloseDropdown = () => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenDropdownState(null);
    }, 130);
  };

  const closeAllMenus = () => {
    cancelCloseTimer();
    setOpenDropdownState(null);
    setOpenPath(null);
    setMobileAccordionKey(null);
  };

  useEffect(() => {
    return subscribeLenisScroll((y) => setScrolled(y > 36));
  }, []);

  useEffect(() => {
    const clearAll = () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setOpenDropdownState(null);
      setOpenPath(null);
      setMobileAccordionKey(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") clearAll();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        clearAll();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, []);

  const isScrolled = isLightPageTop || scrolled;
  const downloadLabel = locale === "en" ? "Download app" : "Unduh aplikasi";

  return (
    <header
      ref={headerRef}
      className={`header${isScrolled ? " is-scrolled" : ""}${menuOpen ? " menu-open" : ""}`}
      id="header"
    >
      <div className="bar">
        <Link
          className="logo"
          href="/"
          onClick={closeAllMenus}
          aria-label={locale === "en" ? "Piposmart, back to home" : "Piposmart, kembali ke beranda"}
        >
          <span className="mark">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="white" src="/assets/img-1-mark.png" alt="" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="red" src="/assets/img-2-red.png" alt="" />
          </span>
          Piposmart
          <span className="logo-pro">PRO</span>
        </Link>

        <nav className="nav" id="nav" data-lenis-prevent aria-label={locale === "en" ? "Main menu" : "Menu utama"}>
          {navItems.map((item) => {
            const active = item.match(pathname);
            const drop = item.dropdown;
            const isOpen = openDropKey === item.key;
            const isMobOpen = mobileAccordionKey === item.key;

            if (!drop) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-direct${active ? " aktif" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={closeAllMenus}
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <div
                key={item.href}
                className={`nav-item has-drop${isOpen ? " is-open" : ""}${isMobOpen ? " mob-open" : ""}`}
                onMouseEnter={() => {
                  if (window.innerWidth > 1080) openDropdown(item.key);
                }}
                onMouseLeave={() => {
                  if (window.innerWidth > 1080) scheduleCloseDropdown();
                }}
              >
                <div className={`nav-trigger-pill${active ? " aktif" : ""}`}>
                  <Link
                    href={item.href}
                    className={`nav-trigger-link${active ? " aktif" : ""}`}
                    aria-current={active ? "page" : undefined}
                    onClick={(e) => {
                      // Menu mobile: menekan nama menu membuka daftarnya, bukan pindah halaman.
                      if (window.innerWidth <= 1080) {
                        e.preventDefault();
                        setMobileAccordionKey((prev) => (prev === item.key ? null : item.key));
                      } else {
                        closeAllMenus();
                      }
                    }}
                  >
                    {item.label}
                  </Link>
                  <button
                    type="button"
                    className="nav-caret"
                    aria-label={
                      locale === "en" ? `Toggle ${item.label} submenu` : `Buka submenu ${item.label}`
                    }
                    aria-expanded={menuOpen ? isMobOpen : isOpen}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (window.innerWidth <= 1080) {
                        setMobileAccordionKey((prev) => (prev === item.key ? null : item.key));
                      } else if (isOpen) {
                        setOpenDropdownState(null);
                      } else {
                        openDropdown(item.key);
                      }
                    }}
                  >
                    <ChevronDown className="nav-chevron" size={15} strokeWidth={2.4} aria-hidden="true" />
                  </button>
                </div>

                {/* Desktop mega-menu konsisten untuk Fitur, Solusi Bisnis, & Bantuan */}
                <div className="nav-drop is-mega" role="region" aria-label={item.label}>
                  <div className="nav-panel">
                    <div className="nav-cols">
                      {columns(drop.items).map((column, col) => (
                        <div key={column.title ?? col} className="nav-col">
                          {column.title && <p className="nav-col-title">{column.title}</p>}
                          {column.items.map((sub) => (
                            <DesktopSubItem key={sub.href + sub.label} sub={sub} onSelect={closeAllMenus} />
                          ))}
                        </div>
                      ))}
                    </div>
                    <div className="nav-panel-foot">
                      <Link className="nav-panel-all" href={drop.viewAllHref} onClick={closeAllMenus}>
                        <span>{drop.viewAllLabel}</span>
                        <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
                      </Link>
                      <div className="nav-panel-apps">
                        <span>{drop.promoText}</span>
                        <StoreBadges locale={locale} onSelect={closeAllMenus} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mobile accordion submenu */}
                <div className="nav-mob-sub">
                  <div className="nav-mob-clip">
                  <div className="nav-mob-box">
                  {drop.items.map((sub) =>
                    sub.external ? (
                      <a
                        key={sub.href + sub.label}
                        href={sub.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="nav-mob-link"
                        onClick={closeAllMenus}
                      >
                        <FeatureIcon name={sub.icon} className="nav-mob-ic" />
                        <span>{sub.label}</span>
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        key={sub.href + sub.label}
                        href={sub.href}
                        className="nav-mob-link"
                        onClick={closeAllMenus}
                      >
                        <FeatureIcon name={sub.icon} className="nav-mob-ic" />
                        <span>{sub.label}</span>
                      </Link>
                    ),
                  )}
                  <Link className="nav-mob-link nav-mob-all" href={drop.viewAllHref} onClick={closeAllMenus}>
                    <span>{drop.viewAllLabel}</span>
                    <ArrowRight size={14} strokeWidth={2.4} aria-hidden="true" />
                  </Link>
                  </div>
                  </div>
                </div>
              </div>
            );
          })}

          <a className="nav-unduh" href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
            {downloadLabel}
          </a>
        </nav>

        <a className="btn-unduh" href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
          {downloadLabel}
        </a>

        <button
          type="button"
          className="burger"
          id="burger"
          aria-label={locale === "en" ? "Open menu" : "Buka menu"}
          aria-expanded={menuOpen}
          aria-controls="nav"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
