import Image from "next/image";
import Link from "next/link";
import type { ComponentType, CSSProperties, ReactNode } from "react";

import helper from "@/assets/images/misc/kak-bila-41.webp";
import { ChevronRight } from "@/components/ui/icons";

export type MenuLink = { label: string; href: string; external?: boolean; icon?: ComponentType<{ className?: string }> };

function Anchor({
  link,
  className,
  style,
  children,
}: {
  link: MenuLink;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  if (link.external) {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={className} style={style}>
        {children}
      </a>
    );
  }
  return (
    <Link href={link.href} className={className} style={style}>
      {children}
    </Link>
  );
}

type Props = {
  /** Teks pemicu di bar nav. */
  trigger: ReactNode;
  triggerHref?: string;
  title: string;
  intro?: string;
  cta: MenuLink;
  secondary?: MenuLink;
  groupTitle: string;
  groupLink?: MenuLink;
  pills: MenuLink[];
  variant?: "pills" | "support";
  promo?: string;
};

/**
 * Item nav dengan panel putih selebar nav (mengikuti situs lama). Panel hanya terbuka saat
 * kursor ada di teks menunya (atau fokus keyboard). Begitu terbuka, "jembatan" transparan di
 * bawah teks aktif supaya kursor bisa turun ke panel tanpa menutupnya; area itu tidak
 * bereaksi saat menu masih tertutup.
 */
export default function MegaMenu({ trigger, triggerHref, title, intro, cta, secondary, groupTitle, groupLink, pills, variant = "pills", promo }: Props) {
  const triggerClass = "nav-link";
  const caret = (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" fill="currentColor">
      <path d="M1 3h8L5 8z" />
    </svg>
  );

  return (
    <div className="group inline-flex">
      <span className="relative inline-flex">
        {triggerHref ? (
          <Link href={triggerHref} className={triggerClass}>
            {trigger} {caret}
          </Link>
        ) : (
          <button type="button" className={triggerClass} aria-haspopup="true">
            {trigger} {caret}
          </button>
        )}
        <span aria-hidden="true" className="pointer-events-none absolute -inset-x-4 top-full h-10 group-hover:pointer-events-auto" />
      </span>

      <div className="invisible absolute inset-x-0 top-full z-50 whitespace-normal bg-white text-brand-dark opacity-0 shadow-xl transition-[opacity,visibility] delay-150 duration-150 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:delay-0 group-hover:visible group-hover:opacity-100 group-hover:delay-0">
        {/* Tinggi minimal disamakan agar ketiga panel (Fitur, Solusi, Support) berukuran dan berposisi sama. */}
        <div className="mx-auto grid max-w-site content-start gap-10 px-4 py-8 lg:min-h-[25rem] lg:grid-cols-[1fr_2fr]">
          {variant === "support" ? (
            <div className="relative min-h-[17rem] overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#c9202f_0%,var(--brand)_100%)]">
              <Image src={helper} alt="" className="absolute bottom-0 left-1/2 h-[118%] w-auto max-w-none -translate-x-1/2" />
              <Anchor
                link={cta}
                className="absolute inset-x-5 bottom-4 flex items-center justify-center gap-3 rounded-full border-2 border-white bg-brand-dark/90 py-3 font-semibold text-white hover:bg-brand-dark"
              >
                {cta.label} <ChevronRight />
              </Anchor>
            </div>
          ) : (
            <div>
              <p className="text-5xl font-bold text-heading">{title}</p>
              {intro && <p className="mt-3 text-lg leading-snug text-[#8a1c9a]">{intro}</p>}
              <Anchor
                link={cta}
                className="mt-6 inline-flex items-center gap-3 rounded-[3px] bg-[linear-gradient(135deg,var(--brand)_0%,var(--brand-purple)_100%)] px-7 py-3.5 font-semibold text-white hover:opacity-90"
              >
                {cta.label} <ChevronRight />
              </Anchor>
              {secondary && (
                <div className="mt-4 flex flex-col gap-4 rounded-3xl border border-brand-purple px-3 py-3 text-sm leading-relaxed">
                  {promo && <p>{promo}</p>}
                  <Anchor link={secondary} className="inline-flex items-center gap-2 px-2 font-semibold hover:underline">
                    {secondary.label} <ChevronRight className="h-3 w-3" />
                  </Anchor>
                </div>
              )}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-4">
              <p className="text-lg font-bold text-heading">{groupTitle}</p>
              {groupLink && (
                <Anchor link={groupLink} className="inline-flex items-center gap-2 text-sm font-semibold hover:underline">
                  {groupLink.label} <ChevronRight className="h-3 w-3" />
                </Anchor>
              )}
            </div>
            {variant === "support" ? (
              <ul className="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-2">
                {pills.map((pill) => {
                  const Icon = pill.icon;
                  return (
                    <li key={pill.label} className="min-w-0">
                      <Anchor link={pill} className="group/item flex items-center gap-4 text-lg font-semibold text-[#b01c15] hover:underline">
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#c9202f] text-white">
                          {Icon && <Icon className="h-6 w-6" />}
                        </span>
                        {pill.label}
                      </Anchor>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-x-6 gap-y-4">
                {pills.map((pill) => (
                  <li key={pill.label} className="min-w-0">
                    <Anchor
                      link={pill}
                      className="flex h-11 items-center justify-between gap-2 rounded-full border-2 border-brand-dark bg-white px-4 text-[15px] font-semibold leading-tight text-brand-dark transition hover:bg-brand-dark hover:text-white"
                    >
                      {pill.label} <ChevronRight className="h-3 w-3 shrink-0" />
                    </Anchor>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
