import Image from "next/image";

import logo from "@/assets/images/logo/logo-1.webp";
import type { copy } from "@/lib/copy";
import { site } from "@/lib/site";
import FooterColumns from "./FooterColumns";
import { FacebookIcon, InstagramIcon, TikTokIcon, YouTubeIcon } from "@/components/ui/icons";

const socials = [
  { name: "TikTok", href: site.social.tiktok, Icon: TikTokIcon },
  { name: "Instagram", href: site.social.instagram, Icon: InstagramIcon },
  { name: "YouTube", href: site.social.youtube, Icon: YouTubeIcon },
  { name: "Facebook", href: site.social.facebook, Icon: FacebookIcon },
];

export default function Footer({ t }: { t: (typeof copy) }) {
  const f = t.footer;
  return (
    <footer className="mt-auto bg-brand text-white">
      <div className="mx-auto max-w-site px-4 pb-6 pt-14">
        <div className="flex flex-col items-center gap-4">
          <Image src={logo} alt={site.name} className="h-14 w-auto" />
          <div className="flex gap-4">
            {socials.map(({ name, href, Icon }) => (
              <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} className="opacity-90 hover:opacity-100">
                <Icon className="h-5 w-5" />
              </a>
            ))}
          </div>
        </div>

        <div className="mt-10 grid text-sm md:mt-12 md:grid-cols-2 md:gap-8 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="space-y-1 pb-6 text-center md:pb-0 md:text-left">
            <p className="font-bold">{f.hq}</p>
            <p>{f.company}</p>
            <p>{f.address}</p>
            <p className="pt-2 font-bold">{f.emailLabel}</p>
            <a href={`mailto:${site.email}`} className="hover:underline">
              {site.email}
            </a>
            <p className="pt-2 font-bold">{f.careLabel}</p>
            <p>Whatsapp: 0811 – 773 – 036</p>
          </div>

          <FooterColumns columns={f.columns} href={site.playStore} />
        </div>

        <p className="mt-8 border-t border-white/25 pt-6 text-center text-sm md:mt-12 md:border-0 md:pt-0">{f.copyright.replace("{year}", String(new Date().getFullYear()))}</p>
      </div>
    </footer>
  );
}
