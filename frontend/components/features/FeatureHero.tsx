import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import FeatureIcon, { type FeatureIconKey } from "@/components/playful/FeatureIcon";
import type { Dictionary } from "@/i18n";
import { routes } from "@/lib/nav";
import { whatsappLink } from "@/lib/site";

type Props = {
  t: Dictionary;
  title: string;
  subtitle: string;
  body: string;
  image?: StaticImageData;
  /** Dipakai bila belum ada gambar. */
  icon?: FeatureIconKey;
  /** Dalam slide daftar fitur: tidak semua gambar perlu prioritas. */
  priority?: boolean;
  compact?: boolean;
  /** Slot opsional di atas judul (mis. tombol kembali pada halaman detail fitur). */
  topSlot?: ReactNode;
  ctaHref?: string;
  demoHref?: string;
};

export default function FeatureHero({
  t,
  title,
  subtitle,
  body,
  image,
  priority = true,
  compact = false,
  icon = "sliders",
  topSlot,
  ctaHref,
  demoHref,
}: Props) {
  const h = t.home.hero;
  const resolvedCta = ctaHref ?? routes.tryFree;
  const isExternalCta = /^https?:\/\//.test(resolvedCta);
  const resolvedDemo = demoHref ?? whatsappLink(h.demoMessage);

  return (
    <section className={`overflow-x-clip bg-white px-4 ${compact ? "py-5 sm:py-8 lg:py-14" : "py-8 sm:py-10 lg:py-24"}`}>
      <div className="mx-auto grid max-w-site items-center lg:grid-cols-[1fr_minmax(0,580px)]">
        <div className="order-2 mt-6 bg-white text-center sm:mt-10 lg:order-1 lg:mt-0 lg:-mr-28 lg:flex lg:min-h-[520px] lg:flex-col lg:justify-center lg:rounded-[24px] lg:px-10 lg:py-16 lg:pr-36 lg:text-left">
          {topSlot && <div className="mb-4 flex justify-center lg:justify-start">{topSlot}</div>}
          <h1>
            <span className="block text-sm font-medium text-brand-dark sm:text-base">{title}</span>
            <span className="text-gradient-brand mt-2 block text-[26px] font-bold leading-[1.1] sm:mt-3 sm:text-[38px] lg:text-[48px]">{subtitle}</span>
          </h1>
          <p className="mx-auto mt-3.5 max-w-[480px] text-sm leading-relaxed text-gray-600 sm:mt-6 sm:text-base lg:mx-0 lg:border-l-[3px] lg:border-brand lg:pl-4">{body}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5 sm:mt-8 sm:gap-3 lg:justify-start">
            {isExternalCta ? (
              <a
                href={resolvedCta}
                target="_blank"
                rel="noopener noreferrer"
                className="fd-btn-outline rounded-full border border-brand-dark px-4 py-2.5 text-sm font-medium text-brand-dark hover:bg-brand-dark hover:text-white sm:px-6 sm:py-3 sm:text-[15px]"
              >
                {h.cta}
              </a>
            ) : (
              <Link
                href={resolvedCta}
                className="fd-btn-outline rounded-full border border-brand-dark px-4 py-2.5 text-sm font-medium text-brand-dark hover:bg-brand-dark hover:text-white sm:px-6 sm:py-3 sm:text-[15px]"
              >
                {h.cta}
              </Link>
            )}
            <a
              href={resolvedDemo}
              target="_blank"
              rel="noopener noreferrer"
              className="fd-btn-solid rounded-full bg-brand-dark px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 sm:px-6 sm:py-3 sm:text-[15px]"
            >
              {h.demo}
            </a>
          </div>
        </div>

        <div className="order-1 pr-3 lg:order-2 lg:pr-0">
          <div className="relative">
            {/* Panel gradien miring di belakang foto memberi kedalaman. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 translate-x-3 translate-y-3 rotate-2 rounded-[24px] bg-[linear-gradient(135deg,var(--brand)_0%,var(--brand-purple)_100%)] lg:translate-x-6 lg:translate-y-6 lg:rotate-3 lg:rounded-[28px]"
            />
            {image ? (
              <Image
                src={image}
                alt={`${title} - ${subtitle}`}
                priority={priority}
                sizes="(min-width: 1024px) 580px, 100vw"
                className="relative h-auto w-full rounded-[24px] lg:rounded-[28px]"
              />
            ) : (
              <div
                aria-hidden="true"
                className="relative grid aspect-[4/3] w-full place-items-center rounded-[24px] bg-[#fff5f6] text-brand lg:rounded-[28px]"
              >
                <FeatureIcon name={icon} className="h-auto w-1/3" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
