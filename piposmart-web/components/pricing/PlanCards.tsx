import type { copy } from "@/lib/copy";
import { formatRupiah, plans } from "@/lib/pricing";
import { whatsappLink } from "@/lib/site";
import { CheckIcon } from "./marks";

// Warna kepala kartu tiap paket: Basic (oranye-merah), Business (kuning-oranye), Pro (merah-ungu).
const headerBg = [
  "bg-[linear-gradient(155deg,#ff7a18_0%,#e51418_100%)]",
  "bg-[linear-gradient(155deg,#f5b400_0%,#e8590c_100%)]",
  "bg-[linear-gradient(155deg,#e5142b_0%,#7c1fa2_100%)]",
];

export default function PlanCards({ t }: { t: (typeof copy) }) {
  const p = t.pricingPage;
  return (
    <section id="paket" className="mx-auto max-w-site scroll-mt-[calc(var(--nav-h)+1rem)] px-4 py-16">
      <div className="grid items-stretch gap-8 md:grid-cols-3">
        {plans.map((plan, i) => {
          const copy = p.plans[i];
          return (
            <article
              key={plan.id}
              className="flex flex-col rounded-[20px] border-2 border-brand bg-white p-3 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(229,20,24,0.18)] motion-reduce:transform-none motion-reduce:transition-none"
            >
              <h2 className={`${headerBg[i]} rounded-[14px] px-4 py-4 text-center text-[32px] font-semibold text-white`}>{copy.name}</h2>

              <div className="px-4 pt-7 text-center">
                <p className="text-[17px] font-bold text-[#1e2a5a] line-through">{formatRupiah(plan.originalPrice)}</p>
                <p className="mt-1 text-[38px] font-bold leading-tight text-gray-900">{formatRupiah(plan.price)}</p>
                <p className="text-base text-gray-700">{p.perYear}</p>
              </div>

              <ul className="mt-6 grid flex-1 content-start gap-4 px-4 pb-8 text-base leading-snug text-gray-800 lg:text-[17px]">
                {copy.features.map((feature, fi) => {
                  const lead = i > 0 && fi === 0;
                  return (
                    <li key={feature} className="flex gap-3">
                      {lead ? <span className="w-5 shrink-0" aria-hidden="true" /> : <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />}
                      <span>{feature}</span>
                    </li>
                  );
                })}
              </ul>

              <a
                href={whatsappLink(t.home.hero.demoMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="mx-1 mb-1 rounded-[10px] bg-[#e4141a] px-6 py-3.5 text-center text-base font-semibold sm:text-[17px] font-semibold text-white transition-colors duration-300 hover:bg-brand-dark"
              >
                {p.subscribe}
              </a>
            </article>
          );
        })}
      </div>
    </section>
  );
}
