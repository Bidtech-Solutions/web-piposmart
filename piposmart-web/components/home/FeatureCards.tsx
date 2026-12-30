import Image from "next/image";
import Link from "next/link";

import g58 from "@/assets/images/fitur/group58.webp";
import g60 from "@/assets/images/fitur/group60.webp";
import SectionHeading from "@/components/ui/SectionHeading";
import type { copy } from "@/lib/copy";
import { routes } from "@/lib/nav";

// Gambar sudah memuat caption dan teks kartu, jadi cukup ditampilkan apa adanya (statis, seperti situs asli).
// Urutan harus sama dengan home.features.cards di kamus i18n; teks kartu dipakai sebagai alt.
const images = [g60, g58];

export default function FeatureCards({ t }: { t: (typeof copy) }) {
  const f = t.home.features;
  return (
    <section className="mx-auto max-w-site px-4 py-16">
      <SectionHeading title={f.title} subtitle={f.subtitle} />

      <div className="mx-auto mt-10 grid max-w-[1100px] gap-10 md:grid-cols-2">
        {f.cards.map((card, i) => (
          <Image
            key={card.tag}
            src={images[i]}
            alt={`${card.tag}. ${card.title}. ${card.body}`}
            sizes="(min-width: 1140px) 530px, (min-width: 768px) 45vw, 90vw"
            className="h-auto w-full rounded-2xl"
          />
        ))}
      </div>

      <div className="mt-10 text-center">
        <Link
          href={routes.features}
          className="inline-block rounded-full border border-brand px-6 py-2 text-sm font-medium text-brand hover:bg-brand hover:text-white"
        >
          {f.cta}
        </Link>
      </div>
    </section>
  );
}
