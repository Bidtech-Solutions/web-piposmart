import Image from "next/image";
import Link from "next/link";

import consultant from "@/assets/images/misc/kak-bila-41.webp";
import paper from "@/assets/images/misc/paper.webp";
import printer from "@/assets/images/misc/perangkat-1.webp";
import pos from "@/assets/images/misc/perangkat.webp";
import type { copy } from "@/lib/copy";
import type { Device } from "@/lib/api";
import { routes } from "@/lib/nav";
import { devicePrices, formatRupiah } from "@/lib/pricing";
import { whatsappLink } from "@/lib/site";
import { Chevron } from "./marks";

// Urutan fallback harus sama dengan pricingPage.devices.items dan devicePrices.
const fallbackImages = [pos, printer, paper, paper, paper];

export default function DeviceList({ t, devices }: { t: (typeof copy); devices?: Device[] }) {
  const d = t.pricingPage.devices;
  const hasDynamic = Boolean(devices && devices.length > 0);

  return (
    <>
      <section className="mx-auto max-w-site px-4 pt-16">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div className="text-center md:text-left">
            <h2 className="text-gradient-brand mx-auto max-w-[560px] text-[32px] font-bold leading-tight sm:text-[46px] md:mx-0">
              {d.title}
            </h2>
            <p className="mx-auto mt-5 max-w-[500px] text-base text-gray-800 sm:text-lg md:mx-0 lg:text-xl">
              {d.body}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center sm:gap-4 md:justify-start">
              <Link
                href={routes.tryFree}
                className="inline-flex items-center justify-center gap-2 rounded-[6px] border border-brand px-7 py-3.5 text-base font-medium text-brand transition-colors duration-300 hover:bg-brand hover:text-white"
              >
                {d.trial}
                <Chevron dir="right" className="h-4 w-4" />
              </Link>
              <a
                href={whatsappLink(d.consultMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#b23650] px-7 py-3.5 text-base font-medium text-white transition-opacity duration-300 hover:opacity-85"
              >
                {d.consult}
                <Chevron dir="right" className="h-4 w-4" />
              </a>
            </div>
          </div>
          <Image src={consultant} alt="" sizes="(min-width: 768px) 440px, 80vw" className="mx-auto h-auto w-full max-w-[440px]" />
        </div>
      </section>

      <section className="mx-auto max-w-site px-4 py-16">
        <h2 className="text-gradient-brand mx-auto w-fit text-center text-[30px] font-bold sm:text-[42px] md:mx-0 md:text-left">
          {d.listTitle}
        </h2>
        <ul className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5 lg:grid-cols-5">
          {hasDynamic
            ? devices!.map((dev) => (
                <li
                  key={dev.id}
                  className="group flex items-center gap-4 rounded-[20px] border-2 border-brand bg-white p-3 transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(229,20,24,0.16)] motion-reduce:transform-none motion-reduce:transition-none lg:flex-col lg:p-5 lg:text-center"
                >
                  <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-[14px] bg-gray-50 lg:h-40 lg:w-full lg:bg-transparent">
                    {dev.image_url ? (
                      <Image
                        src={dev.image_url}
                        alt={dev.name}
                        fill
                        unoptimized
                        sizes="(min-width: 1024px) 200px, 96px"
                        className="object-contain p-1.5 transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 lg:p-0"
                      />
                    ) : (
                      <span className="text-xs text-gray-400">Piposmart</span>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col lg:w-full lg:items-center">
                    <h3 className="line-clamp-2 text-base font-bold leading-tight text-gray-900 lg:mt-4 lg:flex lg:min-h-[2.6rem] lg:items-center lg:text-[17px]">
                      {dev.name}
                    </h3>
                    <p className="mt-1 text-[15px] font-semibold text-brand lg:mt-1.5">
                      {formatRupiah(dev.price)},00
                    </p>
                    <a
                      href={whatsappLink(d.buyMessage.replace("{device}", dev.name))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 w-full rounded-full bg-[#25d366] px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors duration-300 hover:bg-[#1ebe5a] lg:mt-5 lg:px-6 lg:py-2"
                    >
                      {d.buy}
                    </a>
                  </div>
                </li>
              ))
            : d.items.map((name, i) => (
                <li
                  key={name}
                  className="group flex items-center gap-4 rounded-[20px] border-2 border-brand bg-white p-3 transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(229,20,24,0.16)] motion-reduce:transform-none motion-reduce:transition-none lg:flex-col lg:p-5 lg:text-center"
                >
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[14px] bg-gray-50 lg:h-40 lg:w-full lg:bg-transparent">
                    <Image
                      src={fallbackImages[i]}
                      alt={name}
                      sizes="(min-width: 1024px) 200px, 96px"
                      className="h-full w-full object-contain p-1.5 transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 lg:p-0"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col lg:w-full lg:items-center">
                    <h3 className="line-clamp-2 text-base font-bold leading-tight text-gray-900 lg:mt-4 lg:flex lg:min-h-[2.6rem] lg:items-center lg:text-[17px]">
                      {name}
                    </h3>
                    <p className="mt-1 text-[15px] font-semibold text-brand lg:mt-1.5">
                      {formatRupiah(devicePrices[i])},00
                    </p>
                    <a
                      href={whatsappLink(d.buyMessage.replace("{device}", name))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 w-full rounded-full bg-[#25d366] px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors duration-300 hover:bg-[#1ebe5a] lg:mt-5 lg:px-6 lg:py-2"
                    >
                      {d.buy}
                    </a>
                  </div>
                </li>
              ))}
        </ul>
      </section>
    </>
  );
}
