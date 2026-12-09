"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { LOCALES, type Locale } from "@/i18n";
import { setLocale } from "@/lib/actions";

export default function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(locale: Locale) {
    startTransition(async () => {
      await setLocale(locale);
      router.refresh();
    });
  }

  return (
    <div role="group" aria-label={label} className="inline-flex h-10 items-center rounded-md border border-white/70 p-0.5 text-sm">
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          disabled={pending}
          onClick={() => change(locale)}
          aria-pressed={locale === current}
          className={`h-full min-w-9 rounded px-2.5 font-semibold uppercase leading-none transition disabled:opacity-70 ${
            locale === current ? "bg-white text-brand-dark" : "text-white hover:bg-white/15"
          }`}
        >
          {locale}
        </button>
      ))}
    </div>
  );
}
