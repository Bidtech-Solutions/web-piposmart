import { ArrowRight, Clock3, FileX2, SearchCheck } from "lucide-react";

import { formatDateTimeID, formatRp } from "@/lib/dashboard/client";

/** Pemberitahuan pembayaran yang belum selesai: apa yang terjadi + langkah berikutnya. */
export default function PaymentNotice({
  title,
  orderId,
  amount,
  status,
  manual,
  rejectReason,
  expiresAt,
  onOpen,
}: {
  title: string;
  orderId: string;
  amount: number;
  status: string;
  manual: boolean;
  rejectReason?: string;
  expiresAt?: string;
  onOpen: () => void;
}) {
  const s = status.toUpperCase();
  const view =
    s === "REJECTED"
      ? {
          icon: FileX2,
          heading: "Bukti transfer ditolak",
          note: rejectReason
            ? `Alasan: ${rejectReason.replace(/[.\s]+$/, "")}. Unggah ulang bukti yang benar.`
            : "Unggah ulang bukti transfer yang jelas supaya bisa diperiksa lagi.",
          action: "Unggah ulang bukti",
          box: "border-rose-200 bg-rose-50",
          tile: "bg-[#d01014]",
          button: "bg-[#d01014] text-white hover:bg-[#9f0000]",
        }
      : s === "WAITING_REVIEW"
        ? {
            icon: SearchCheck,
            heading: "Bukti transfer sedang diperiksa",
            note: "Anda tidak perlu membayar lagi. Tunggu sampai pemeriksaan selesai.",
            action: "Lihat detail",
            box: "border-amber-200 bg-amber-50",
            tile: "bg-[#b45309]",
            button: "border border-amber-300 bg-white text-slate-800 hover:bg-amber-100",
          }
        : {
            icon: Clock3,
            heading: "Menunggu pembayaran",
            note: `${manual ? "Transfer lalu unggah buktinya" : "Selesaikan pembayaran"}${
              expiresAt ? ` sebelum ${formatDateTimeID(expiresAt)}` : ""
            }.`,
            action: "Bayar sekarang",
            box: "border-sky-200 bg-sky-50",
            tile: "bg-[#0369a1]",
            button: "bg-[#0369a1] text-white hover:bg-[#075985]",
          };
  const Icon = view.icon;

  return (
    <article
      className={`flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:gap-5 sm:px-5 ${view.box}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white ${view.tile}`}>
          <Icon className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <h3 className="font-heading text-[15px] leading-5 font-extrabold text-slate-900">{view.heading}</h3>
          <p className="mt-0.5 text-[13px] leading-5 font-medium text-slate-600">{view.note}</p>
        </div>
      </div>

      <div className="min-w-0 sm:text-right">
        <div className="font-heading text-lg leading-6 font-extrabold tabular-nums text-slate-900">
          {formatRp(amount)}
        </div>
        <div className="text-xs font-semibold text-slate-600">{title}</div>
        <div className="truncate text-[11px] font-medium text-slate-500">{orderId}</div>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-extrabold transition active:scale-[0.98] sm:w-[178px] ${view.button}`}
      >
        {view.action}
        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.6} />
      </button>
    </article>
  );
}
