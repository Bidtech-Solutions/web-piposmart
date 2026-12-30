"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";

import DateRangeBar from "@/components/dashboard/DateRangeBar";
import {
  dashFetch,
  extractList,
  formatDateTimeID,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/dashboard/client";

const STATUS_TABS = [
  { key: "", label: "Semua" },
  { key: "antrian", label: "Antrian" },
  { key: "proses", label: "Proses" },
  { key: "siap_ambil", label: "Siap Ambil" },
  { key: "selesai", label: "Selesai" },
] as const;

export default function TransactionsClient() {
  const initialRange = rangeFromPreset("30d");
  const [preset, setPreset] = useState<DatePreset>("30d");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [statusTab, setStatusTab] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [counts, setCounts] = useState<Record<string, unknown> | null>(null);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const sp = new URLSearchParams({ start_date: startDate, end_date: endDate, page: "1", limit: "50" });
        if (statusTab) sp.set("status", statusTab);
        if (search) sp.set("search", search);

        const endpoint = search ? `status/search?q=${encodeURIComponent(search)}&${sp.toString()}` : `status/orders?${sp.toString()}`;
        const [cnt, listRes] = await Promise.all([
          dashFetch<Record<string, unknown>>("status/counts").catch(() => null),
          dashFetch<unknown>(endpoint),
        ]);
        if (!alive) return;
        setCounts(cnt);
        setRows(extractList(listRes));
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : "Gagal memuat daftar transaksi.");
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, statusTab, search]);

  return (
    <div className="space-y-4">
      <DateRangeBar
        preset={preset}
        startDate={startDate}
        endDate={endDate}
        onChange={({ preset: p, startDate: s, endDate: e }) => {
          setPreset(p);
          setStartDate(s);
          setEndDate(e);
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((t) => {
            const countVal = t.key ? pickNumber(counts, [t.key]) : undefined;
            const active = statusTab === t.key;
            return (
              <button
                key={t.key || "all"}
                type="button"
                onClick={() => setStatusTab(t.key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active ? "bg-brand text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-brand/40"
                }`}
              >
                <span>{t.label}</span>
                {countVal !== undefined && countVal > 0 && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
                    {formatNumber(countVal)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari no. nota atau nama pelanggan..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-brand focus:bg-white"
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Memuat pesanan...</div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">Belum ada pesanan pada filter ini.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Nota</th>
                  <th className="px-4 py-3">Pelanggan</th>
                  <th className="px-4 py-3">Status Pengerjaan</th>
                  <th className="px-4 py-3">Pembayaran</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row, idx) => {
                  const id = pickString(row, ["trx_id", "invoice_no", "kode_nota", "id"], `#${idx + 1}`);
                  const customer = pickString(row, ["pelanggan_nama", "customer_name", "pl_nama", "nama_pelanggan"], "Pelanggan Umum");
                  const status = pickString(row, ["status_pesanan", "trx_status", "status"], "—");
                  const payStatus = pickString(row, ["status_pembayaran", "payment_status", "trx_status_bayar"], "—");
                  const total = pickNumber(row, ["trx_total", "total_harga", "total", "grand_total"]);
                  const date = pickString(row, ["trx_tgl_masuk", "created_at", "tanggal"]);
                  return (
                    <tr key={`${id}-${idx}`} className="dash-row-hover">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">{id}</td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-800">{customer}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-blue-700">
                          {status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            payStatus.toLowerCase().includes("lunas") || payStatus.toLowerCase() === "paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {payStatus.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">{formatRp(total)}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{formatDateTimeID(date)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
