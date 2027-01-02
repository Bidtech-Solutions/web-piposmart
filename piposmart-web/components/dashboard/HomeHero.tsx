import Image from "next/image";
import type { ReactNode } from "react";

const CLOUD = "M18 38a14 14 0 0 1 2-28 22 22 0 0 1 41-4 17 17 0 0 1 27 9 12 12 0 0 1 14 23Z";

/**
 * Panel sapaan Beranda. Langitnya mengikuti jam (Pagi/Siang/Sore/Malam); semua warna
 * diatur lewat `.home-hero[data-waktu]` di globals.css.
 */
export default function HomeHero({
  waktu,
  name,
  children,
}: {
  waktu: string;
  name: string;
  children?: ReactNode;
}) {
  return (
    <section className="home-hero @container relative z-30 rounded-3xl" data-waktu={waktu.toLowerCase()}>
      {/* Dipotong di lapisan sendiri supaya menu outlet tetap bisa keluar dari panel. */}
      <div className="absolute inset-0 overflow-hidden rounded-3xl" aria-hidden="true">
        <span className="hero-stars" />
        <span className="hero-sun" />
        <svg viewBox="0 0 48 48" className="hero-moon">
          <path d="M30 4a21 21 0 1 0 14 29A18 18 0 0 1 30 4Z" />
        </svg>
        <svg viewBox="0 0 120 40" className="hero-cloud hero-cloud-a">
          <path d={CLOUD} />
        </svg>
        <svg viewBox="0 0 120 40" className="hero-cloud hero-cloud-b">
          <path d={CLOUD} />
        </svg>
        <svg viewBox="0 0 1200 90" preserveAspectRatio="none" className="hero-hills">
          <path d="M0 52 Q190 8 430 40 T860 30 T1200 44 V90 H0Z" fill="var(--hero-hill-far)" />
          <path d="M0 66 Q260 34 560 62 T1200 58 V90 H0Z" fill="var(--hero-hill)" />
        </svg>
      </div>

      <div className="relative flex flex-col gap-x-6 px-4 sm:px-6 @min-[920px]:min-h-[184px] @min-[920px]:flex-row @min-[920px]:items-stretch">
        <div className="flex min-w-0 flex-1 items-end gap-4 sm:gap-5">
          <Image
            src="/assets/dashboard/login/pipo-hero.webp"
            alt=""
            width={452}
            height={691}
            priority
            className="hero-mascot mt-4 h-[116px] w-auto shrink-0 object-contain sm:h-[160px]"
          />
          <div className="min-w-0 flex-1 self-center py-4">
            <h1 className="hero-title font-heading">
              <span className="hero-greet">Selamat {waktu},</span>{" "}
              <span className="hero-name" title={name}>
                {name}
              </span>
            </h1>
            <p className="hero-tagline">Raih penjualan terbaik hari ini</p>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-2 pb-4 sm:pb-5 @min-[920px]:shrink-0 @min-[920px]:flex-nowrap">{children}</div>
      </div>
    </section>
  );
}
