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
    <div className="flex items-center gap-1 text-sm" aria-label={label}>
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          disabled={pending}
          onClick={() => change(locale)}
          aria-pressed={locale === current}
          className={`rounded px-2 py-1 uppercase transition ${
            locale === current ? "bg-brand text-white" : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {locale}
        </button>
      ))}
    </div>
  );
}
