import { ArrowRight, FileCheck2, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";

import type { Locale } from "@/i18n";
import { PlayfulPageCta, PlayfulPageHero } from "./PageChrome";
import { LINKS } from "./siteData";

export type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
};

export default function LegalDocumentView({
  locale,
  badge,
  title,
  subtitle,
  updatedAt,
  summary,
  sections,
  companionHref,
  companionLabel,
}: {
  locale: Locale;
  badge: string;
  title: string;
  subtitle: string;
  updatedAt: string;
  summary: string;
  sections: LegalSection[];
  companionHref?: string;
  companionLabel?: string;
}) {
  const isEn = locale === "en";

  return (
    <div>
      <PlayfulPageHero locale={locale} title={title} subtitle={subtitle} />

      <main className="page-main">
        <section className="mx-auto max-w-[960px] px-4 py-12 sm:px-6 lg:py-16">
          {/* Header ringkas dokumen legal */}
          <div className="rounded-[26px] border border-[#ffe1e4] bg-[linear-gradient(135deg,#fff6f7_0%,#fff_100%)] p-6 shadow-[0_14px_34px_rgba(190,20,32,0.06)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#fdecec] px-3.5 py-1 text-xs font-extrabold text-brand">
                <ShieldCheck className="h-4 w-4" />
                {badge}
              </span>
              <span className="text-xs font-semibold text-gray-500">{updatedAt}</span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-gray-700 sm:text-base">{summary}</p>

            {/* Navigasi cepat pasal */}
            <nav aria-label={isEn ? "Document sections" : "Daftar pasal"} className="mt-5 flex flex-wrap gap-2">
              {sections.map((sec, idx) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="rounded-full border border-red-100 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-brand hover:text-brand"
                >
                  {idx + 1}. {sec.title}
                </a>
              ))}
            </nav>
          </div>

          {/* Daftar Pasal */}
          <div className="mt-8 space-y-5">
            {sections.map((sec, idx) => (
              <article
                key={sec.id}
                id={sec.id}
                className="scroll-mt-24 rounded-[24px] border border-gray-200/80 bg-white p-6 text-left shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:p-8"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#fdecec] font-heading text-sm font-extrabold text-brand">
                    {idx + 1}
                  </span>
                  <h2 className="font-heading text-xl font-extrabold text-gray-900 sm:text-2xl">{sec.title}</h2>
                </div>

                <div className="mt-4 space-y-3 pl-0 text-sm leading-relaxed text-gray-700 sm:pl-11 sm:text-[15px]">
                  {sec.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="mt-3 space-y-2 rounded-2xl border border-gray-100 bg-[#fafbfc] p-4">
                      {sec.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2.5">
                          <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Kontak Resmi & Dokumen Terkait */}
          <div className="mt-8 flex flex-col justify-between gap-5 rounded-[24px] border border-gray-200/80 bg-white p-6 shadow-2xs sm:flex-row sm:items-center sm:p-7">
            <div className="space-y-1.5 text-left">
              <div className="font-heading text-base font-extrabold text-gray-900">
                PT Piposmart Digital Indonesia
              </div>
              <p className="text-xs leading-relaxed text-gray-600 sm:text-sm">
                Batam, Kepulauan Riau, Indonesia ·{" "}
                {isEn ? "Official Customer & Licensing Support" : "Dukungan Resmi Pelanggan & Lisensi"}
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-brand">
                <a href={LINKS.email} className="inline-flex items-center gap-1.5 hover:underline">
                  <Mail className="h-3.5 w-3.5" />
                  support@piposmartlaundry.com
                </a>
                <a
                  href={LINKS.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:underline"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  (+62) 811-773-036
                </a>
              </div>
            </div>

            {companionHref && companionLabel && (
              <Link
                href={companionHref}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border-2 border-brand bg-white px-5 py-2.5 text-xs font-bold text-brand transition hover:bg-[#fff5f6] sm:text-sm"
              >
                {companionLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>
      </main>

      <PlayfulPageCta locale={locale} />
    </div>
  );
}
