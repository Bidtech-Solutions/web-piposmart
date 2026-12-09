import SectionHeading from "@/components/ui/SectionHeading";
import type { Dictionary } from "@/i18n";
import { compareMatrix } from "@/lib/pricing";
import { CheckIcon, CrossIcon } from "./marks";

// Tint kolom paket (Basic, Business, Pro) seperti situs asli.
const colHead = ["bg-[#f6d2d4]", "bg-[#ecdcbf]", "bg-[#eca9bb]"];
const colCell = ["bg-[#fbe7e8]", "bg-[#f5ead6]", "bg-[#f6cbd7]"];

export default function CompareTable({ t }: { t: Dictionary }) {
  const p = t.pricingPage;
  const c = p.compare;
  return (
    <section className="mx-auto max-w-site px-4 py-16">
      <SectionHeading title={c.title} subtitle={c.subtitle} size="lg" />
      <div className="mt-8 overflow-x-auto rounded-[20px] bg-white shadow-sm">
        <table className="w-full min-w-[440px] border-collapse text-left text-[15px] lg:text-base">
          <thead>
            <tr>
              <th scope="col" className="px-5 py-5 text-[14px] font-bold uppercase text-gray-900">{c.feature}</th>
              {p.plans.map((plan, i) => (
                <th key={plan.name} scope="col" className={`${colHead[i]} w-[72px] px-1 py-5 sm:w-[22%] sm:px-3 text-center text-[14px] font-bold uppercase text-gray-800`}>
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {c.rows.map((label, r) => (
              <tr key={label} className="border-t border-gray-100">
                <th scope="row" className="px-4 py-4 font-medium text-gray-900 sm:px-5">{label}</th>
                {compareMatrix[r].map((ok, col) => (
                  <td key={col} className={`${colCell[col]} px-3 py-4 text-center`}>
                    <span className="inline-flex" role="img" aria-label={ok ? c.included : c.excluded}>
                      {ok ? <CheckIcon className="h-5 w-5 text-[#4b3aa6]" /> : <CrossIcon className="h-5 w-5 text-brand" />}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
