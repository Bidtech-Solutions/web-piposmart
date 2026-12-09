"use client";

import Image from "next/image";
import { useState } from "react";

import img1 from "@/assets/images/misc/harga-hero-section-1.webp";
import img2 from "@/assets/images/misc/harga-hero-section-2.webp";
import img3 from "@/assets/images/misc/harga-hero-section-3.webp";

type Caption = { title: string; body: string };

const photos = [
  { src: img3, pos: "object-[50%_12%]" },
  { src: img1, pos: "object-[50%_38%]" },
  { src: img2, pos: "object-[50%_8%]" },
] as const;

/**
 * Galeri 3 foto hero halaman Harga:
 * - Mobile (< sm): accordion VERTIKAL dalam satu strip — tap panel membuatnya memanjang ke atas/bawah,
 *   foto zoom halus, judul turun dari atas & deskripsi naik dari bawah.
 * - Desktop (sm+): accordion HORIZONTAL — hover/fokus membuat panel melebar ke samping dengan efek yang sama.
 */
export default function PricingHeroGallery({ captions }: { captions: Caption[] }) {
  // Panel pertama terbuka secara default di mobile agar efek & teks langsung terlihat; tap panel lain untuk berpindah.
  const [active, setActive] = useState<number | null>(0);

  return (
    <div className="flex h-[420px] flex-col overflow-hidden rounded-[22px] shadow-[0_12px_32px_rgba(0,0,0,0.28)] sm:h-[380px] sm:flex-row sm:rounded-[24px] lg:h-[440px]">
      {photos.map((photo, i) => {
        const caption = captions[i];
        const isActive = active === i;
        return (
          <figure
            key={caption.title}
            tabIndex={0}
            role="button"
            aria-expanded={isActive}
            data-active={isActive}
            onClick={() => setActive((cur) => (cur === i ? null : i))}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setActive((cur) => (cur === i ? null : i));
              }
            }}
            className="group relative flex-1 cursor-pointer overflow-hidden border-b border-white/15 outline-none transition-[flex-grow] duration-500 ease-out last:border-b-0 motion-reduce:transition-none max-sm:data-[active=true]:flex-[2.8] sm:border-b-0 sm:border-r sm:last:border-r-0 sm:hover:flex-[2.3] sm:focus-visible:flex-[2.3] [@media(hover:none)]:sm:data-[active=true]:flex-[2.3]"
          >
            <Image
              src={photo.src}
              alt=""
              sizes="(min-width: 1024px) 330px, (min-width: 640px) 33vw, 100vw"
              quality={90}
              priority
              className={`h-full w-full object-cover ${photo.pos} transition-transform duration-700 ease-out motion-reduce:transition-none max-sm:group-data-[active=true]:scale-105 sm:object-center sm:group-hover:scale-105 sm:group-focus-visible:scale-105 motion-reduce:scale-100 [@media(hover:none)]:sm:group-data-[active=true]:scale-105`}
            />

            <figcaption className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 px-5 text-center transition-colors duration-500 max-sm:group-data-[active=true]:bg-black/62 sm:group-hover:bg-black/65 sm:group-focus-visible:bg-black/65 [@media(hover:none)]:sm:group-data-[active=true]:bg-black/65">
              <div className="flex max-w-[260px] flex-col items-center gap-2 sm:w-[190px] sm:max-w-none lg:w-[200px]">
                <span className="-translate-y-14 text-xl font-semibold leading-tight opacity-0 transition-all duration-500 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none max-sm:group-data-[active=true]:translate-y-0 max-sm:group-data-[active=true]:opacity-100 sm:-translate-y-20 sm:text-2xl sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100 lg:text-[28px] [@media(hover:none)]:sm:group-data-[active=true]:translate-y-0 [@media(hover:none)]:sm:group-data-[active=true]:opacity-100">
                  {caption.title}
                </span>
                <span className="translate-y-14 text-sm leading-snug opacity-0 transition-all duration-500 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none max-sm:group-data-[active=true]:translate-y-0 max-sm:group-data-[active=true]:opacity-100 sm:translate-y-20 sm:text-base sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100 lg:text-[17px] [@media(hover:none)]:sm:group-data-[active=true]:translate-y-0 [@media(hover:none)]:sm:group-data-[active=true]:opacity-100">
                  {caption.body}
                </span>
              </div>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
