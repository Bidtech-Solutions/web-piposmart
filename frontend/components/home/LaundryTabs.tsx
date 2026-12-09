"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import koin from "@/assets/images/hero/after-edit03.webp";
import satuan from "@/assets/images/hero/whats-app-image2026-03-16at11.05.201.webp";
import kiloan from "@/assets/images/hero/whats-app-image2026-03-16at11.05.2011.webp";
import express from "@/assets/images/hero/whats-app-image2026-03-16at11.05.2021.webp";

// Urutan harus sama dengan home.tabs di kamus i18n.
const images = [satuan, kiloan, express, koin];

export default function LaundryTabs({
  tabs,
  prevLabel,
  nextLabel,
}: {
  tabs: { label: string; body: string }[];
  prevLabel: string;
  nextLabel: string;
}) {
  const [active, setActive] = useState(0);
  const step = (d: number) => setActive((i) => (i + d + tabs.length) % tabs.length);
  const arrow =
    "absolute top-1/2 z-10 -translate-y-1/2 text-[25px] leading-none text-[#ededed]/90 drop-shadow transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

  return (
    <div className="w-full max-w-[486px] mx-auto lg:mx-0 lg:justify-self-end overflow-hidden rounded-b-[30px] rounded-tr-[100px] bg-white text-gray-800 shadow-xl">
      <div className="relative aspect-[486/493] w-full bg-gray-100">
        <Image
          key={active}
          src={images[active]}
          alt={tabs[active].label}
          fill
          priority={active === 0}
          sizes="(min-width: 1024px) 486px, 100vw"
          className="object-cover"
        />
        <button type="button" aria-label={prevLabel} onClick={() => step(-1)} className={`${arrow} left-3`}>
          <ChevronLeft className="h-6 w-6" strokeWidth={2.2} />
        </button>
        <button type="button" aria-label={nextLabel} onClick={() => step(1)} className={`${arrow} right-3`}>
          <ChevronRight className="h-6 w-6" strokeWidth={2.2} />
        </button>
      </div>

      <div className="px-3 pb-5 pt-4">
        <div role="tablist" className="flex flex-wrap">
          {tabs.map((tab, i) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={`rounded-[50px] border-[0.8px] p-2.5 text-sm transition ${
                i === active
                  ? "border-[rgba(148,0,0,0.9)] text-[#70001f]"
                  : "border-[rgba(37,37,37,0.15)] text-black hover:border-[rgba(148,0,0,0.9)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="mt-3 min-h-[4.5rem]">
          <p className="text-sm font-semibold text-[#70001f]">{tabs[active].label}</p>
          <p className="mt-1 text-sm text-gray-600">{tabs[active].body}</p>
        </div>
      </div>
    </div>
  );
}
