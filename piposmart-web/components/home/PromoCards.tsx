import Image from "next/image";
import Link from "next/link";

import moreTime from "@/assets/images/promo/1.webp";
import platinum from "@/assets/images/promo/2.webp";
import oneYear from "@/assets/images/promo/3.webp";
import Carousel from "@/components/ui/Carousel";
import SectionHeading from "@/components/ui/SectionHeading";
import type { copy } from "@/lib/copy";
import type { Post } from "@/lib/api";

// Urutan fallback harus sama dengan home.promo.items di kamus i18n.
const fallbackImages = [platinum, moreTime, oneYear];

export default function PromoCards({ t, posts }: { t: (typeof copy); posts?: Post[] }) {
  const p = t.home.promo;
  const hasDynamic = Boolean(posts && posts.length > 0);

  return (
    <section className="mx-auto max-w-site px-4 py-16">
      <SectionHeading title={p.title} />
      <Carousel
        label={p.title}
        perView={2}
        prevLabel={t.ui.prev}
        nextLabel={t.ui.next}
        arrowTop="var(--arrow-top)"
        className="mt-10 [--arrow-top:6.5rem] md:[--arrow-top:10rem]"
        slideClassName="px-3"
      >
        {hasDynamic
          ? posts!.map((post) => (
              <article key={post.id} className="flex h-full flex-col overflow-hidden bg-transparent">
                {post.cover_url ? (
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-gray-100">
                    <Image
                      src={post.cover_url}
                      alt={post.title}
                      fill
                      unoptimized
                      sizes="(min-width: 1140px) 560px, (min-width: 768px) 45vw, 90vw"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[16/10] w-full items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                    Piposmart Promo
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-3 py-5">
                  <h3 className="text-2xl font-semibold text-[#0d0000]">{post.title}</h3>
                  <p className="text-sm text-gray-600">{post.category || p.category}</p>
                  {post.excerpt && <p className="line-clamp-3 text-base text-gray-800">{post.excerpt}</p>}
                  <Link
                    href={`/artikel/${post.slug}`}
                    className="mt-2 w-fit rounded-[3px] bg-brand px-5 py-2.5 text-sm font-medium text-white hover:opacity-90"
                  >
                    {p.readMore}
                  </Link>
                </div>
              </article>
            ))
          : p.items.map((item, i) => (
              <article key={item.slug} className="flex h-full flex-col overflow-hidden bg-transparent">
                <Image
                  src={fallbackImages[i]}
                  alt={item.title}
                  sizes="(min-width: 1140px) 560px, (min-width: 768px) 45vw, 90vw"
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="flex flex-1 flex-col gap-3 py-5">
                  <h3 className="text-2xl font-semibold text-[#0d0000]">
                    {item.emoji} {item.title}
                  </h3>
                  <p className="text-sm text-gray-600">{p.category}</p>
                  <p className="text-base text-gray-800">
                    {item.emoji} {item.title} {item.excerpt}
                  </p>
                  <Link
                    href={`/artikel/${item.slug}`}
                    className="mt-2 w-fit rounded-[3px] bg-brand px-5 py-2.5 text-sm font-medium text-white hover:opacity-90"
                  >
                    {p.readMore}
                  </Link>
                </div>
              </article>
            ))}
      </Carousel>
    </section>
  );
}
