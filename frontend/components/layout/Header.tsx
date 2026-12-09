import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import logo from "@/assets/images/logo/logo-1.webp";
import type { Dictionary, Locale } from "@/i18n";
import { featureHrefs, routes, solutionHrefs } from "@/lib/nav";
import { site } from "@/lib/site";
import { BookIcon, HeartHandIcon, WhatsAppIcon, YouTubeIcon } from "@/components/ui/icons";
import HeaderShell from "./HeaderShell";
import LanguageSwitcher from "./LanguageSwitcher";
import MegaMenu, { type MenuLink } from "./MegaMenu";
import MobileMenu, { type MobileItem } from "./MobileMenu";
import NavLink from "./NavLink";

export default function Header({ t, locale }: { t: Dictionary; locale: Locale }) {
  const n = t.nav;

  const featurePills: MenuLink[] = n.featureLinks.map((label, i) => ({ label, href: featureHrefs[i] }));
  const solutionPills: MenuLink[] = n.solutionLinks.map((label, i) => ({ label, href: solutionHrefs[i] }));
  const supportPills: MenuLink[] = [
    { label: n.contactUs, href: site.support.contactWhatsapp, external: true },
    { label: n.youtube, href: site.social.youtube, external: true },
    { label: n.youtubeTutorial, href: site.support.youtubeTutorial, external: true },
    { label: n.guideBook, href: site.support.guideBook, external: true },
    { label: n.whatsappTutorial, href: site.support.whatsappTutorial, external: true },
  ];
  // Popup desktop Support memakai ikon dan hanya 4 kanal (seperti situs asli).
  const supportIcons: MenuLink[] = [
    { ...supportPills[0], icon: HeartHandIcon },
    { ...supportPills[3], icon: BookIcon },
    { ...supportPills[2], icon: YouTubeIcon },
    { ...supportPills[4], icon: WhatsAppIcon },
  ];

  // Grup (Fitur, Solusi, Support) dibuka sebagai accordion di menu mobile.
  const mobileItems: MobileItem[] = [
    { href: "/", label: n.home },
    { label: n.features, children: [{ label: n.viewAll, href: routes.features }, ...featurePills] },
    { href: routes.pricing, label: n.pricing },
    { label: n.solutions, children: [{ label: n.viewAll, href: routes.solutions }, ...solutionPills] },
    { href: routes.articles, label: n.articles },
    { href: routes.partnership, label: n.partnership },
    { label: n.support, children: supportPills },
  ];

  return (
    <>
      {/* Top bar ada di alur normal, jadi ikut tergulir hilang; bar nav di bawahnya yang menempel. */}
      <div className="flex items-center justify-center gap-3 bg-[#c01418] px-4 py-2 text-sm font-medium text-white">
        <span className="rounded-full bg-[#0f0004] px-3 py-0.5 text-[13px]">{t.topbar.badge}</span>
        <a href={site.playStore} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold hover:underline">
          {t.topbar.text}
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.8} />
        </a>
      </div>

      <HeaderShell>
        <div className="mx-auto flex h-[var(--nav-h)] max-w-site items-center justify-between gap-4 px-4">
          <Link href="/" aria-label={site.name} className="shrink-0">
            <Image src={logo} alt={site.name} priority className="h-12 w-auto" />
          </Link>

          <nav aria-label={site.name} className="hidden items-center gap-6 whitespace-nowrap text-base font-medium lg:flex">
            <NavLink href="/">{n.home}</NavLink>

            <MegaMenu
              trigger={n.features}
              title={n.features}
              intro={n.featuresIntro}
              cta={{ label: n.moreInfo, href: routes.features }}
              secondary={{ label: n.featuresUpdate, href: site.playStore, external: true }}
              groupTitle={n.featuresGroup}
              groupLink={{ label: n.viewAll, href: routes.features }}
              pills={featurePills}
            />

            <NavLink href={routes.pricing}>{n.pricing}</NavLink>

            <MegaMenu
              trigger={n.solutions}
              title={n.solutions}
              intro={n.solutionsIntro}
              cta={{ label: n.moreInfo, href: routes.solutions }}
              secondary={{ label: n.solutionsDownload, href: site.playStore, external: true }}
              groupTitle={n.solutionsGroup}
              groupLink={{ label: n.viewAll, href: routes.solutions }}
              pills={solutionPills}
              promo={n.navPromo}
            />

            <NavLink href={routes.articles}>{n.articles}</NavLink>
            <NavLink href={routes.partnership}>{n.partnership}</NavLink>

            <MegaMenu
              trigger={n.support}
              title={n.support}
              intro={n.supportIntro}
              cta={{ label: n.download, href: site.playStore, external: true }}
              groupTitle={n.supportGroup}
              pills={supportIcons}
              variant="support"
            />
          </nav>

          <div className="flex items-center gap-3">
            <LanguageSwitcher current={locale} label={t.language.label} />
            <Link
              href={routes.tryFree}
              className="hidden h-10 items-center whitespace-nowrap rounded-md border border-white bg-white px-4 text-[15px] font-semibold text-brand-dark hover:bg-gray-100 sm:inline-flex"
            >
              {n.tryFree}
            </Link>
            <MobileMenu items={mobileItems} cta={{ href: routes.tryFree, label: n.tryFree }} label={n.menu} />
          </div>
        </div>
      </HeaderShell>
    </>
  );
}
