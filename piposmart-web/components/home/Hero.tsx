import Link from "next/link";

import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/icons";
import type { copy } from "@/lib/copy";
import { routes } from "@/lib/nav";
import { site, whatsappLink } from "@/lib/site";
import LaundryTabs from "./LaundryTabs";

const chipColors = ["#00a2f3", "#ebb41a", "#5d78fd", "#16a34a", "#e11d48", "#9333ea"];

export default function Hero({ t }: { t: (typeof copy) }) {
  const h = t.home.hero;
  const socials = [
    { Icon: TikTokIcon, label: "@piposmart.indonesia", href: site.social.tiktok },
    { Icon: InstagramIcon, label: "@piposmart", href: site.social.instagram },
    { Icon: FacebookIcon, label: "Piposmart Indonesia", href: site.social.facebook },
    { Icon: WhatsAppIcon, label: "0811 773 036", href: whatsappLink("") },
  ];

  return (
    // padding-top setinggi nav: header transparan menumpuk di atas gradien ini.
    <section className="bg-[linear-gradient(179deg,var(--brand)_0%,var(--brand-purple)_100%)] pt-[var(--nav-h)] text-white">
      <div className="mx-auto grid max-w-site items-center gap-10 px-4 py-8 lg:grid-cols-[1fr_486px] lg:py-5">
        <div className="text-center lg:text-left">
          <h1 className="text-3xl font-semibold leading-tight sm:text-[35px]">{h.eyebrow}</h1>
          <p className="mt-4 text-base">{h.title}</p>

          <ul className="mt-8 flex flex-wrap justify-center gap-2 lg:justify-start">
            {h.chips.map((chip, i) => (
              <li
                key={chip}
                style={{ backgroundColor: chipColors[i % chipColors.length] }}
                className="rounded-[3px] px-3 py-1.5 text-xs font-medium text-white sm:text-[13px]"
              >
                {chip}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link href={routes.tryFree} className="rounded-[3px] bg-white px-6 py-3 text-[15px] font-medium text-brand hover:bg-gray-100">
              {h.cta}
            </Link>
            <a
              href={whatsappLink(h.demoMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-[3px] border border-white px-6 py-3 text-[15px] font-medium hover:bg-white/10"
            >
              {h.demo}
            </a>
          </div>

          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs lg:justify-start">
            {socials.map(({ Icon, label, href }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 whitespace-nowrap opacity-95 hover:underline">
                  <Icon className="h-4 w-4" />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <LaundryTabs tabs={t.home.tabs} prevLabel={t.ui.prev} nextLabel={t.ui.next} />
      </div>
    </section>
  );
}
