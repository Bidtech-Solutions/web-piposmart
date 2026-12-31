"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

import CustomerAvatar from "@/components/dashboard/CustomerAvatar";
import {
  dashFetch,
  extractList,
  formatDateID,
  formatDateTimeID,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
} from "@/lib/dashboard/client";

type Row = Record<string, unknown>;

/** Rincian yang dibuka dari laporan keuangan, sama dengan layar detail di app mobile. */
export type FinanceDetailTarget = {
  title: string;
  startDate: string;
  endDate: string;
} & (
  | { kind: "income"; metodeNama?: string; sumber?: "transaksi" | "deposit" }
  | { kind: "expense"; kategoriId: string }
);

const PAGE_SIZE = 20;

function detailPath(target: FinanceDetailTarget, page: number): string {
  const qs = new URLSearchParams({ start_date: target.startDate, end_date: target.endDate });
  if (target.kind === "expense") {
    qs.set("kategori_id", target.kategoriId);
    return `finance/report-profit-loss/detail-expense?${qs}`;
  }
  if (target.metodeNama) qs.set("metode_nama", target.metodeNama);
  if (target.sumber) qs.set("sumber", target.sumber);
  qs.set("page", String(page));
  qs.set("limit", String(PAGE_SIZE));
  return `finance/report-income/detail?${qs}`;
}

function IncomeCard({ row }: { row: Row }) {
  const type = pickString(row, ["payment_type"], "Pembayaran");
  const trxId = pickString(row, ["transaction_id"], "");
  const isDeposit = pickString(row, ["source_type"], "").startsWith("DEPOSIT") || !trxId;
  const paidAt = pickString(row, ["tanggal_pembayaran"], "");
  const balance = pickNumber(row, ["balance_after"]);
  const isKg = pickString(row, ["deposit_type"], "").toUpperCase() === "KG";
  const badgeCls =
    type === "DP"
      ? "bg-violet-50 text-violet-600"
      : type === "Pelunasan"
        ? "bg-blue-50 text-blue-600"
        : "bg-emerald-50 text-emerald-600";
  const cells = [
    ["Nominal bayar", formatRp(pickNumber(row, ["nominal_bayar"]))],
    ["Dibayar", paidAt ? formatDateTimeID(paidAt) : "—"],
    isDeposit
      ? ["Saldo", isKg ? `${balance.toLocaleString("id-ID")} Kg` : formatRp(balance)]
      : ["Nota", formatRp(pickNumber(row, ["total_akhir"]))],
  ];

  return (
    <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-mono text-[11px] font-bold text-slate-800">{isDeposit ? type : trxId}</span>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase ${badgeCls}`}>{type}</span>
      </div>
      <div className="flex items-center gap-2.5">
        <CustomerAvatar gender={pickString(row, ["pelanggan_gender"], "")} className="h-9 w-9" />
        <div className="min-w-0">
          <div className="truncate font-heading text-sm font-extrabold text-slate-900">
            {pickString(row, ["pelanggan_nama"], "Tanpa Nama")}
          </div>
          <div className="truncate text-[11px] font-medium text-slate-500">{pickString(row, ["metode_nama"], "—")}</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 p-2.5">
        {cells.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <div className="text-[10.5px] font-medium text-slate-500">{label}</div>
            <div className="mt-0.5 text-[11.5px] font-extrabold tabular-nums text-slate-900">{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ExpenseCard({ row, fallback }: { row: Row; fallback: string }) {
  const tanggal = pickString(row, ["tanggal"], "");
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
      <div className="min-w-0">
        <div className="font-heading text-sm font-bold text-slate-900">
          {pickString(row, ["judul"], "") || pickString(row, ["keterangan"], "") || fallback}
        </div>
        <div className="mt-0.5 text-[11px] font-medium text-slate-500">
          {[tanggal ? formatDateTimeID(tanggal) : "", pickString(row, ["user_update_nama"], "")].filter(Boolean).join(" · ") || "—"}
        </div>
      </div>
      <span className="shrink-0 font-extrabold tabular-nums text-brand">{formatRp(pickNumber(row, ["total"]))}</span>
    </div>
  );
}

function Panel({ target, onClose }: { target: FinanceDetailTarget; onClose: () => void }) {
  const isIncome = target.kind === "income";
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [totalNominal, setTotalNominal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await dashFetch<Row>(detailPath(target, page));
        if (!alive) return;
        const body = (target.kind === "expense" ? (res?.detail_pengeluaran ?? {}) : res) as Row;
        const list = extractList<Row>(body);
        const header = (body?.header ?? {}) as Row;
        setRows((prev) => (page > 1 ? [...prev, ...list] : list));
        setTotal(pickNumber(header, ["total_transaksi"]) || pickNumber(body, ["total"]));
        setTotalNominal(pickNumber(header, ["total_nominal"]));
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : "Rincian tidak dapat dimuat.");
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [target, page]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const periode =
    target.startDate === target.endDate
      ? formatDateID(target.startDate)
      : `${formatDateID(target.startDate)} - ${formatDateID(target.endDate)}`;
  const q = search.trim().toLowerCase();
  const visible = rows.filter(
    (r) =>
      !q ||
      ["pelanggan_nama", "pelanggan_kode", "transaction_id", "metode_nama", "judul", "keterangan"].some((k) =>
        pickString(r, [k], "").toLowerCase().includes(q),
      ),
  );
  // Rentang lebih dari satu hari dikelompokkan per tanggal seperti di mobile.
  const dayOf = (r: Row) => pickString(r, ["tanggal_pembayaran", "tanggal"], "").slice(0, 10);
  const showDays = target.startDate !== target.endDate;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Rincian ${target.title}`}>
      <motion.button
        type="button"
        aria-label="Tutup rincian"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 cursor-pointer bg-slate-900/40 backdrop-blur-[1px]"
      />
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate font-heading text-base font-extrabold text-slate-900">{target.title}</h3>
            <p className="text-xs font-medium text-slate-500">
              {isIncome ? "Detail uang masuk" : "Detail pengeluaran"} · {periode}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="dash-scroll flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
          {total > 0 && (
            <div className="rounded-2xl bg-gradient-to-br from-[#D91E3C] to-[#A3162D] p-4 text-white">
              <div className="text-[11px] font-semibold text-white/80">{isIncome ? "Total Pendapatan" : "Total Pengeluaran"}</div>
              <div className="font-heading text-2xl font-extrabold tabular-nums">{formatRp(totalNominal)}</div>
              <div className="mt-1 text-[11px] font-semibold text-white/80">
                {formatNumber(total)} {isIncome ? "transaksi" : "catatan"} · {periode}
              </div>
            </div>
          )}
          {rows.length > 0 && (
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isIncome ? "Cari pelanggan atau kode transaksi..." : "Cari pengeluaran..."}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 outline-none focus:border-brand focus:bg-white"
            />
          )}
          {error && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 font-medium text-amber-800">{error}</div>}
          {!loading && !error && visible.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center font-medium text-slate-500">
              {rows.length > 0 ? "Tidak ada yang cocok dengan pencarian." : "Belum ada rincian pada periode ini."}
            </div>
          )}
          {visible.map((r, idx) => {
            const day = dayOf(r);
            return (
              <div key={`${pickString(r, ["id"], "row")}-${idx}`} className="space-y-2.5">
                {showDays && day && (idx === 0 || day !== dayOf(visible[idx - 1])) && (
                  <div className="pt-1 text-[11px] font-bold text-slate-500">{formatDateID(day)}</div>
                )}
                {isIncome ? <IncomeCard row={r} /> : <ExpenseCard row={r} fallback={target.title} />}
              </div>
            );
          })}
          {loading && <div className="py-6 text-center font-medium text-slate-500">Memuat rincian...</div>}
          {isIncome && !loading && !error && rows.length < total && (
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              className="w-full cursor-pointer rounded-xl border border-slate-200 py-2 font-bold text-slate-700 transition hover:border-brand/40 hover:text-brand"
            >
              Muat lebih banyak
            </button>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50/60 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-brand px-4 py-1.5 text-xs font-bold text-white transition hover:opacity-90"
          >
            Tutup
          </button>
        </div>
      </motion.aside>
    </div>
  );
}

export default function FinanceDetailDrawer({
  target,
  onClose,
}: {
  target: FinanceDetailTarget | null;
  onClose: () => void;
}) {
  return <AnimatePresence>{target && <Panel key={JSON.stringify(target)} target={target} onClose={onClose} />}</AnimatePresence>;
}
