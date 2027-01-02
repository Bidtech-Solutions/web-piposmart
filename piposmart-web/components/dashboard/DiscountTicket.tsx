export type DiscountState = "aktif" | "belum-mulai" | "nonaktif" | "kedaluwarsa";

const STATE_LABEL: Record<DiscountState, string> = {
  aktif: "Aktif",
  "belum-mulai": "Belum mulai",
  nonaktif: "Nonaktif",
  kedaluwarsa: "Kedaluwarsa",
};

const STATE_CLS: Record<DiscountState, string> = {
  aktif: "bg-emerald-50 text-emerald-700",
  "belum-mulai": "bg-amber-50 text-amber-800",
  nonaktif: "bg-slate-100 text-slate-600",
  kedaluwarsa: "bg-slate-100 text-slate-600",
};

/** Tiket diskon seperti di aplikasi mobile (diskon_ticket.dart). Bentuknya diatur di globals.css. */
export default function DiscountTicket({
  value,
  name,
  description,
  schedule,
  state,
}: {
  value: string;
  name: string;
  description: string;
  schedule: string;
  state: DiscountState;
}) {
  return (
    <article className="discount-ticket h-full" data-state={state}>
      <div className="discount-ticket-body flex h-full min-h-[132px]">
        <div className="discount-ticket-stub flex w-12 shrink-0 items-center justify-center" aria-hidden="true">
          <span className="rotate-180 text-[11px] font-extrabold tracking-[0.2em] text-white [writing-mode:vertical-rl]">
            DISKON
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 py-4 pr-6 pl-4">
          <div>
            <div className="discount-ticket-value font-heading text-[28px] leading-8 font-extrabold tabular-nums">
              {value}
            </div>
            <p className="mt-0.5 text-xs font-medium text-slate-600">{description}</p>
            <p className="text-xs font-medium text-slate-600">{schedule}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="line-clamp-2 min-w-0 text-[13px] leading-[18px] font-bold text-slate-900">{name}</h3>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATE_CLS[state]}`}>
              {STATE_LABEL[state]}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
