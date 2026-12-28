import type { Dictionary } from "@/i18n";
import { compareMatrix } from "@/lib/pricing";
import { CheckIcon, CrossIcon } from "./marks";

// Selaras dengan gradasi kartu paket: Basic (oranye-merah), Business (kuning-oranye), Pro (merah-ungu).
const colHead = [
  "bg-[linear-gradient(155deg,#ff7a18_0%,#e51418_100%)] text-white",
  "bg-[linear-gradient(155deg,#f5b400_0%,#e8590c_100%)] text-white",
  "bg-[linear-gradient(155deg,#e5142b_0%,#7c1fa2_100%)] text-white",
];
const colCell = ["bg-[#fff7f3]", "bg-[#fffaf0]", "bg-[#fdf6ff]"];

export default function CompareTable({ t }: { t: Dictionary }) {
  const p = t.pricingPage;
  const c = p.compare;
  return (
    <section className="page-sec compare-sec" id="perbandingan-paket" data-reveal>
      <h2>{c.title}</h2>
      <p className="sub">{c.subtitle}</p>
      <div className="mt-8 overflow-hidden rounded-[26px] border border-[#ffe1e4] bg-white shadow-[0_20px_48px_rgba(190,20,32,0.08)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-[14px] sm:text-[15px]">
            <thead>
              <tr>
                <th scope="col" className="border-b border-gray-100 bg-[#fafbfc] px-5 py-4 text-[12px] font-extrabold uppercase tracking-wider text-gray-800">
                  {c.feature}
                </th>
                {p.plans.map((plan, i) => (
                  <th
                    key={plan.name}
                    scope="col"
                    className={`${colHead[i] ?? colHead[0]} w-[108px] px-3 py-4 text-center text-[13px] font-extrabold uppercase tracking-wide sm:w-[19%] sm:text-[14px]`}
                  >
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {c.rows.map((label, r) => (
                <tr key={label} className="border-t border-gray-100 transition hover:bg-gray-50/50">
                  <th scope="row" className="px-4 py-3.5 font-semibold text-gray-800 sm:px-5">
                    {label}
                  </th>
                  {compareMatrix[r].map((ok, col) => (
                    <td key={col} className={`${colCell[col] ?? colCell[0]} border-l border-white/80 px-3 py-3.5 text-center`}>
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
                          ok ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-400"
                        }`}
                        role="img"
                        aria-label={ok ? c.included : c.excluded}
                      >
                        {ok ? <CheckIcon className="h-4 w-4" /> : <CrossIcon className="h-3.5 w-3.5" />}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
