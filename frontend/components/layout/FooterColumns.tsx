"use client";

import { useState } from "react";

import Collapsible from "@/components/ui/Collapsible";

type Column = { title: string; links: string[] };

/**
 * Kolom tautan footer. Mobile (<768px): accordion, satu kolom terbuka dalam satu waktu.
 * Desktop: semua kolom selalu terbuka dan judulnya bukan tombol.
 */
export default function FooterColumns({ columns, href }: { columns: Column[]; href: string }) {
  const [openTitle, setOpenTitle] = useState<string | null>(null);

  return (
    <>
      {columns.map((col) => {
        const isOpen = openTitle === col.title;
        return (
          <div key={col.title} className="border-t border-white/25 md:border-0">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenTitle(isOpen ? null : col.title)}
              className="flex min-h-12 w-full items-center justify-between py-3 text-left font-bold md:pointer-events-none md:min-h-0 md:cursor-default md:py-0 md:pb-3"
            >
              {col.title}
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
                className={`transition-transform duration-300 motion-reduce:transition-none md:hidden ${isOpen ? "rotate-180" : ""}`}
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            <Collapsible open={isOpen} className="md:grid-rows-[1fr]" innerClassName="md:visible">
              <ul className="space-y-2 pb-4 md:space-y-1.5 md:pb-0">
                {col.links.map((label) => (
                  <li key={label}>
                    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-block py-0.5 hover:underline">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </Collapsible>
          </div>
        );
      })}
    </>
  );
}
