"use client";

import { useEffect, useMemo, useState } from "react";
import { ClipboardList, RefreshCw, Search, Tag, TrendingDown } from "lucide-react";

import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import {
  MotionCard,
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import PaymentMethodLogo from "@/components/dashboard/PaymentMethodLogo";
import {
  dashFetch,
  extractList,
  formatDateID,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
} from "@/lib/dashboard/client";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

type ExpenseRow = {
  id: string;
  judul: string;
  keterangan: string;
  kategoriId: string;
  kategoriNama: string;
  metodeBayar: string;
  kuantitas: number;
  satuan: string;
  total: number;
  tanggal: string;
  userUpdateNama: string;
};

type CategoryRow = {
  id: string;
  nama: string;
  status: number;
};

export default function ExpensesOperationalClient() {
  const [tab, setTab] = useState<"list" | "categories">("list");
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("");
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [expRes, catRes] = await Promise.all([
          dashFetch<unknown>("expenses?page=1&limit=150"),
          dashFetch<unknown>("expenses/categories").catch(() => null),
        ]);
        if (!alive) return;

        const mappedExp = extractList<Record<string, unknown>>(expRes).map((r, i) => ({
          id: pickString(r, ["id", "pg_id"], `exp-${i}`),
          judul: pickString(r, ["judul", "pg_judul"], ""),
          keterangan: pickString(r, ["keterangan", "exp_keterangan", "nama"], "—"),
          kategoriId: pickString(r, ["kategori_id", "pg_kategori"], ""),
          kategoriNama: pickString(r, ["kategori_nama", "category_name", "kexp_nama"], "Lainnya"),
          metodeBayar: pickString(r, ["metode_bayar", "pg_metode_bayar"], "—"),
          kuantitas: pickNumber(r, ["kuantitas", "pg_kuantitas"]),
          satuan: pickString(r, ["satuan", "pg_satuan"], ""),
          total: pickNumber(r, ["total", "exp_nominal", "nominal", "pg_total"]),
          tanggal: pickString(r, ["tanggal", "exp_tanggal", "pg_tanggal", "created_at"], ""),
          userUpdateNama: pickString(r, ["user_update_nama", "actor_name"], "—"),
        }));
        setExpenses(mappedExp);

        const mappedCat = extractList<Record<string, unknown>>(catRes).map((c, i) => ({
          id: pickString(c, ["id", "kexp_id"], `cat-${i}`),
          nama: pickString(c, ["nama", "kexp_nama", "name"], `Kategori ${i + 1}`),
          status:
            typeof c.status === "number"
              ? c.status
              : typeof c.kexp_status === "number"
                ? c.kexp_status
                : 1,
        }));
        setCategories(mappedCat);
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Gagal memuat catatan pengeluaran.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [nonce]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (selectedCat && e.kategoriNama !== selectedCat && e.kategoriId !== selectedCat) {
        return false;
      }
      if (!q) return true;
      return `${e.judul} ${e.keterangan} ${e.kategoriNama} ${e.userUpdateNama}`
        .toLowerCase()
        .includes(q);
    });
  }, [expenses, search, selectedCat]);

  const totalNominal = useMemo(
    () => filteredExpenses.reduce((acc, e) => acc + e.total, 0),
    [filteredExpenses],
  );

  const uniqueCatNames = useMemo(
    () => Array.from(new Set(expenses.map((e) => e.kategoriNama).filter(Boolean))),
    [expenses],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Catatan Pengeluaran
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Daftar biaya operasional outlet beserta metode bayar, kuantitas, pencatat, dan kategori.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          aria-label="Muat ulang"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <MotionCard index={0}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-brand">
              <TrendingDown className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Total Pengeluaran</div>
            <div className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-brand">
              {formatRp(totalNominal)}
            </div>
          </div>
        </MotionCard>
        <MotionCard index={1}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ClipboardList className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Jumlah Catatan</div>
            <div className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-slate-900">
              {formatNumber(filteredExpenses.length)} nota
            </div>
          </div>
        </MotionCard>
        <MotionCard index={2}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Tag className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Kategori Tersedia</div>
            <div className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-slate-900">
              {formatNumber(categories.length || uniqueCatNames.length)} kategori
            </div>
          </div>
        </MotionCard>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <SlidingSegmentedControl
          layoutId="exp-op-tab"
          variant="white"
          options={[
            { id: "list", label: "Daftar Pengeluaran" },
            { id: "categories", label: "Kategori Pengeluaran" },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === "list" && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter kategori"
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="cursor-pointer rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-brand"
            >
              <option value="">Semua Kategori</option>
              {uniqueCatNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <div className="relative min-w-[200px] sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari catatan..."
                className="w-full rounded-xl border border-slate-200/90 bg-white h-9 pl-8 pr-3 text-xs shadow-2xs outline-none focus:border-brand"
              />
            </div>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={0} withTable />
      ) : tab === "list" ? (
        <MotionSection>
          <section className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}>
            {filteredExpenses.length === 0 ? (
              <div className="p-10 text-center text-xs font-medium text-slate-500">
                Belum ada catatan pengeluaran pada filter ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-bold">Pengeluaran</th>
                      <th className="px-4 py-3 font-bold">Kategori</th>
                      <th className="px-4 py-3 font-bold">Metode</th>
                      <th className="px-4 py-3 font-bold">Qty</th>
                      <th className="px-4 py-3 font-bold">Nominal</th>
                      <th className="px-4 py-3 font-bold">Tanggal</th>
                      <th className="px-4 py-3 font-bold">Dicatat Oleh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {filteredExpenses.map((row) => (
                      <tr key={row.id} className="dash-row-hover">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{row.judul || row.keterangan}</div>
                          {row.judul && row.keterangan !== row.judul && (
                            <div className="max-w-[260px] truncate text-[11px] font-medium text-slate-500">
                              {row.keterangan}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-brand">
                            {row.kategoriNama}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-600">
                          <span className="inline-flex items-center gap-2">
                            <PaymentMethodLogo name={row.metodeBayar} size="sm" />
                            <span>{row.metodeBayar}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-600">
                          {row.kuantitas > 0 ? `${row.kuantitas} ${row.satuan}` : "—"}
                        </td>
                        <td className="px-4 py-3 font-extrabold text-brand">
                          {formatRp(row.total)}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-500">
                          {row.tanggal ? formatDateID(row.tanggal) : "—"}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-500">{row.userUpdateNama}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </MotionSection>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`dash-card-interactive flex items-center justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-brand">
                  <Tag className="h-4 w-4" />
                </span>
                <div className="font-heading text-sm font-extrabold text-slate-900">{cat.nama}</div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  cat.status === 1 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                }`}
              >
                {cat.status === 1 ? "Aktif" : "Nonaktif"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
