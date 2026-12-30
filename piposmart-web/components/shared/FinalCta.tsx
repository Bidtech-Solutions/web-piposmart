import Image from "next/image";
import Link from "next/link";

import banner from "@/assets/images/misc/image-footer.webp";
import type { copy } from "@/lib/copy";
import { routes } from "@/lib/nav";
import { site } from "@/lib/site";

export default function FinalCta({ t }: { t: (typeof copy) }) {
  const c = t.home.finalCta;
  return (
    // Pita merah (menyambung ke footer) dimulai tepat di tengah kotak, seperti situs asli.
    <section className="mt-14 bg-[linear-gradient(to_bottom,transparent_50%,var(--brand)_50%)] py-2.5 md:mt-56">
      <div className="mx-auto w-[min(var(--container-site),calc(100%-2rem))]">
        <div className="relative flex flex-col justify-center rounded-[23px] border-[2.4px] border-[#704b7e] bg-[linear-gradient(135deg,#b23650_0%,#704b7e_100%)] px-6 py-10 text-center text-white md:h-[264px] md:px-[65px] md:text-left">
          <div className="md:max-w-[520px]">
            <h2 className="text-[29px] font-semibold leading-tight">{c.title}</h2>
            <p className="mt-3 text-[15px]">{c.body}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link href={routes.tryFree} className="rounded-[3px] bg-white px-6 py-3 text-[15px] font-medium text-[#b23650] hover:bg-gray-100">
                {c.trial}
              </Link>
              <a
                href={site.playStore}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-[3px] bg-[#df3a35] px-6 py-3 text-[15px] font-medium text-white hover:opacity-90"
              >
                {c.subscribe}
              </a>
            </div>
            <div className="mt-5 flex justify-center gap-6 text-xs md:justify-start">
              <Link href={routes.articles} className="hover:underline">
                ✓ {c.promo}
              </Link>
              <Link href={routes.articles} className="hover:underline">
                {c.articles}
              </Link>
            </div>
          </div>

          {/* Gambar HP keluar dari kotak ke atas dan ke bawah (efek timbul 3D) di layar lebar; di mobile mengalir di bawah teks. */}
          <Image
            src={banner}
            alt=""
            sizes="400px"
            className="mx-auto mt-8 h-auto w-[300px] drop-shadow-[0_24px_28px_rgba(0,0,0,0.35)] md:absolute md:-bottom-24 md:right-[50px] md:mx-0 md:mt-0 md:h-[500px] md:w-auto"
          />
        </div>
      </div>
    </section>
  );
}
