import Link from "next/link";

import type { Dictionary, Locale } from "@/i18n";
import { site } from "@/lib/site";
import LanguageSwitcher from "./LanguageSwitcher";

export default function Header({ t, locale }: { t: Dictionary; locale: Locale }) {
  // TODO(dev): sesuaikan href setelah halaman Fitur/Harga/dll dibuat.
  const links = [
    { href: "/", label: t.nav.home },
    { href: "/#fitur", label: t.nav.features },
    { href: "/#harga", label: t.nav.pricing },
    { href: "/#solusi", label: t.nav.solutions },
    { href: "/artikel", label: t.nav.articles },
    { href: "/#kemitraan", label: t.nav.partnership },
    { href: "/#support", label: t.nav.support },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3">
        <Link href="/" className="text-xl font-bold text-brand">
          {site.name}
        </Link>
        <nav className="hidden gap-5 text-sm text-gray-700 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-brand">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <LanguageSwitcher current={locale} label={t.language.label} />
          <a
            href={`https://wa.me/${site.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90 sm:inline-block"
          >
            {t.nav.tryFree}
          </a>
        </div>
      </div>
    </header>
  );
}
