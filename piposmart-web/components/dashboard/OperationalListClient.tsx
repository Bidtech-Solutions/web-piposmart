"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";

import { dashFetch, extractList, formatDateID, formatNumber, formatRp } from "@/lib/dashboard/client";

export type OperationalColumn = {
  label: string;
  keys: string[];
  format?: "text" | "rupiah" | "number" | "date" | "status";
  align?: "left" | "right";
};

export type OperationalTab = {
  id: string;
  label: string;
  endpoint: string;
  columns: OperationalColumn[];
  emptyText?: string;
};

function readCell(row: Record<string, unknown>, col: OperationalColumn): string {
  for (const k of col.keys) {
    const val = row[k];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      if (col.format === "rupiah") return formatRp(val);
      if (col.format === "number") return formatNumber(val);
      if (col.format === "date") return formatDateID(String(val));
      if (col.format === "status") {
        if (val === 1 || val === true || String(val).toLowerCase() === "active") return "Aktif";
        if (val === 0 || val === false || String(val).toLowerCase() === "inactive") return "Nonaktif";
      }
      return String(val);
    }
  }
  return "—";
}

export default function OperationalListClient({
  title,
  description,
  tabs,
}: {
  title: string;
  description: string;
  tabs: OperationalTab[];
}) {
  const [activeTabId, setActiveTabId] = useState(tabs[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);

  const currentTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  useEffect(() => {
    if (!currentTab) return;
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await dashFetch<unknown>(currentTab.endpoint);
        if (alive) setRows(extractList(res));
      } catch (err) {
        if (alive) {
          setRows([]);
          setError(err instanceof Error ? err.message : "Gagal memuat data.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [currentTab, nonce]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }, [rows, search]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="border-l-[3.5px] border-brand pl-3 font-heading text-xl font-bold text-slate-900">
              {title}
            </h1>
            <span className="rounded-full bg-[#fdecec] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-brand">
              {filteredRows.length} data
            </span>
          </div>
          <p className="mt-1 pl-4 text-xs text-slate-500">{description}</p>
        </div>

        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Muat Ulang
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        {tabs.length > 1 ? (
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTabId(t.id);
                  setSearch("");
                }}
                className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  t.id === currentTab?.id
                    ? "bg-brand text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-brand/40"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-500">Mode tampilan baca (sinkron real-time dengan aplikasi mobile)</span>
        )}

        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari data..."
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
          <div className="p-12 text-center text-sm text-slate-500">Memuat {currentTab?.label}...</div>
        ) : filteredRows.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            {currentTab?.emptyText || "Belum ada data untuk ditampilkan."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  {currentTab.columns.map((col) => (
                    <th key={col.label} className={`px-4 py-3 ${col.align === "right" ? "text-right" : ""}`}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((row, idx) => (
                  <tr key={idx} className="transition hover:bg-slate-50/70">
                    {currentTab.columns.map((col) => {
                      const text = readCell(row, col);
                      return (
                        <td
                          key={col.label}
                          className={`px-4 py-3 text-xs ${col.align === "right" ? "text-right font-semibold tabular-nums text-slate-900" : "text-slate-700"}`}
                        >
                          {col.format === "status" ? (
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                text === "Aktif" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {text}
                            </span>
                          ) : (
                            text
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
