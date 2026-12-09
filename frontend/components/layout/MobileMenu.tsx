"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import Collapsible from "@/components/ui/Collapsible";

export type MobileLink = { label: string; href?: string; external?: boolean };
export type MobileItem = MobileLink & { children?: MobileLink[] };

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function ItemLink({ item, onNavigate, className }: { item: MobileLink; onNavigate: () => void; className: string }) {
  const pathname = usePathname();
  if (!item.href) return null;
  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" onClick={onNavigate} className={className}>
        {item.label}
      </a>
    );
  }
  const active = pathname === item.href;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`${className} ${active ? "font-bold" : ""}`}
    >
      {item.label}
    </Link>
  );
}

export default function MobileMenu({ items, cta, label }: { items: MobileItem[]; cta: MobileItem; label: string }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const close = () => {
    setOpen(false);
    setExpanded(null);
  };

  // Esc dan klik di luar menu menutup; latar halaman dikunci selama menu terbuka.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setExpanded(null);
      }
    };
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) {
        setOpen(false);
        setExpanded(null);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const bar = "absolute left-0 h-0.5 w-5 rounded bg-current transition-all duration-300 ease-out motion-reduce:transition-none";

  return (
    <div ref={root} className="lg:hidden">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className="flex h-10 w-10 items-center justify-center rounded-md bg-white/15 text-white"
      >
        <span className="relative block h-5 w-5" aria-hidden="true">
          <span className={`${bar} ${open ? "top-[9px] rotate-45" : "top-[3px]"}`} />
          <span className={`${bar} top-[9px] ${open ? "opacity-0" : "opacity-100"}`} />
          <span className={`${bar} ${open ? "top-[9px] -rotate-45" : "top-[15px]"}`} />
        </span>
      </button>

      {/* Panel selalu dirender agar bisa dianimasikan; saat tertutup tak bisa difokus (invisible). */}
      <nav
        aria-label={label}
        className={`absolute inset-x-0 top-full max-h-[calc(100dvh-7rem)] overflow-y-auto bg-brand px-4 pb-5 pt-1 shadow-lg transition-[opacity,transform,visibility] duration-300 ease-out motion-reduce:transition-none ${
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
        }`}
      >
        <ul className="flex flex-col divide-y divide-white/15 text-white">
          {items.map((item) => {
            const isOpen = expanded === item.label;
            return (
              <li key={item.label}>
                {item.children ? (
                  <>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpanded(isOpen ? null : item.label)}
                      className="flex min-h-12 w-full items-center justify-between py-3 text-left font-medium"
                    >
                      {item.label}
                      <Chevron open={isOpen} />
                    </button>
                    <Collapsible open={isOpen}>
                      <ul className="mb-3 ml-1 flex flex-col border-l-2 border-white/30 pl-4">
                        {item.children.map((child) => (
                          <li key={child.label}>
                            <ItemLink item={child} onNavigate={close} className="block min-h-11 py-2.5 text-[15px] text-white/90 hover:text-white" />
                          </li>
                        ))}
                      </ul>
                    </Collapsible>
                  </>
                ) : (
                  <ItemLink item={item} onNavigate={close} className="flex min-h-12 items-center py-3 font-medium" />
                )}
              </li>
            );
          })}
        </ul>
        {cta.href && (
          <Link href={cta.href} onClick={close} className="mt-3 block rounded-md bg-white py-3 text-center font-semibold text-brand">
            {cta.label}
          </Link>
        )}
      </nav>
    </div>
  );
}
