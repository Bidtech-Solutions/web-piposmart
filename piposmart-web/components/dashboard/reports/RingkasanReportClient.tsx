"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Lock,
  Receipt,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { useFirstLoad } from "@/lib/dashboard/use-first-load";
import PageHeader from "@/components/dashboard/PageHeader";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { SlidingSegmentedControl } from "@/components/dashboard/DashboardMotion";
import {
  dashFetch,
  extractList,
  formatDateID,
  formatNumber,
  formatRp,
  getTodayYmd,
  getTwoYearsAgoYmd,
  pickNumber,
} from "@/lib/dashboard/client";
import { canAccess } from "@/lib/dashboard/permissions";

// Padanan "Ringkasan Hari Ini" dan "Grafik Perkembangan Bisnis" pada menu
// Laporan di app mobile (summary_grid_section.dart & finance_donut_chart.dart).

const CARD_CLS =
  "rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

const CHART_MODES = [
  { id: "today", label: "Hari Ini" },
  { id: "month", label: "Per Bulan" },
] as const;

type Row = Record<string, unknown>;

// Sama dengan formatTrendLabel di mobile.
function trendLabel(trend: number): string {
  if (!Number.isFinite(trend)) return "—";
  if (trend === 0) return "Tetap";
  if (Math.abs(trend) >= 1000) return trend > 0 ? "Naik tajam" : "Turun tajam";
  return `${trend > 0 ? "+" : ""}${trend.toFixed(1)}%`;
}

function TrendBadge({ trend, lowerIsBetter = false }: { trend: number; lowerIsBetter?: boolean }) {
  const good = lowerIsBetter ? trend < 0 : trend > 0;
  const cls =
    trend === 0 ? "bg-slate-100 text-slate-500" : good ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-brand";
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${cls}`}>{trendLabel(trend)}</span>
  );
}

function monthRange(month: string): { start: string; end: string } {
  const [y, m] = month.split("-").map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return { start: `${month}-01`, end: `${month}-${String(lastDay).padStart(2, "0")}` };
}

export default function RingkasanReportClient() {
  const { user } = useDashboard();
  // Hak akses mengikuti mobile: canReadDailyReportSummary & canReadFinanceOverview.
  const canSummary = canAccess(user, "laporan", "read_daily_summary");
  const canChart = ["read_omset", "read_pengeluaran", "read_pendapatan", "read_profit_loss"].every((a) =>
    canAccess(user, "laporan", a),
  );

  const today = getTodayYmd();
  const [mode, setMode] = useState<"today" | "month">("today");
  const [month, setMonth] = useState(today.slice(0, 7));
  const [nonce, setNonce] = useState(0);

  const [summary, setSummary] = useState<Row | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(canSummary);
  const [points, setPoints] = useState<Row[]>([]);
  const [loadingChart, setLoadingChart] = useState(canChart);
  const firstSummary = useFirstLoad(loadingSummary);
  const firstChart = useFirstLoad(loadingChart);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!canSummary) return;
    let alive = true;
    async function load() {
      setLoadingSummary(true);
      setError("");
      try {
        const res = await dashFetch<Row>(`finance/dashboard/summary?start_date=${today}&end_date=${today}`);
        if (alive) setSummary(res);
      } catch (err) {
        if (alive) {
          setSummary(null);
          setError(err instanceof Error ? err.message : "Gagal memuat ringkasan hari ini.");
        }
      } finally {
        if (alive) setLoadingSummary(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [canSummary, today, nonce]);

  useEffect(() => {
    if (!canChart) return;
    let alive = true;
    const range = mode === "today" ? { start: today, end: today } : monthRange(month);
    async function load() {
      setLoadingChart(true);
      try {
        const res = await dashFetch<unknown>(
          `finance/dashboard/chart?start_date=${range.start}&end_date=${range.end}`,
        );
        if (alive) setPoints(extractList<Row>(res));
      } catch (err) {
        if (alive) {
          setPoints([]);
          setError(err instanceof Error ? err.message : "Gagal memuat grafik perkembangan bisnis.");
        }
      } finally {
        if (alive) setLoadingChart(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [canChart, mode, month, today, nonce]);

  const omset = pickNumber(summary, ["total_omset"]);
  const income = pickNumber(summary, ["total_income"]);
  const expense = pickNumber(summary, ["total_expense"]);
  const net = pickNumber(summary, ["profit_loss"]);
  const orders = pickNumber(summary, ["total_transaksi"]);
  const netTrend = pickNumber(summary, ["profit_loss_trend"]);
  const incomeShare = income + expense > 0 ? (income / (income + expense)) * 100 : 50;

  const tiles = [
    {
      label: "Total Penjualan",
      value: formatRp(omset),
      trend: pickNumber(summary, ["omset_trend"]),
      icon: Wallet,
      iconCls: "bg-blue-50 text-blue-600",
      hoverCls: "group-hover:text-blue-600",
    },
    {
      label: "Rata-rata Order",
      value: formatRp(orders > 0 ? omset / orders : 0),
      trend: null,
      icon: BarChart3,
      iconCls: "bg-violet-50 text-violet-600",
      hoverCls: "group-hover:text-violet-600",
    },
    {
      label: "Total Transaksi",
      value: formatNumber(orders),
      trend: pickNumber(summary, ["transaksi_trend"]),
      icon: Receipt,
      iconCls: "bg-amber-50 text-amber-600",
      hoverCls: "group-hover:text-amber-600",
    },
    {
      label: "Pesanan Selesai",
      value: formatNumber(pickNumber(summary, ["pesanan_diambil"])),
      trend: pickNumber(summary, ["pesanan_trend"]),
      icon: CheckCircle2,
      iconCls: "bg-emerald-50 text-emerald-600",
      hoverCls: "group-hover:text-emerald-600",
    },
  ];

  const sum = (keys: string[]) => points.reduce((acc, p) => acc + pickNumber(p, keys), 0);
  const chartIncome = sum(["income", "pendapatan"]);
  const chartExpense = sum(["expense", "pengeluaran"]);
  const chartNet = chartIncome - chartExpense;
  const entries = [
    { name: "Pendapatan Bersih", value: chartNet, color: chartNet < 0 ? "#E31B23" : "#16A34A" },
    { name: "Pendapatan Kotor", value: chartIncome, color: "#F59E0B" },
    { name: "Penjualan", value: sum(["omset", "penjualan"]), color: "#3B82F6" },
    { name: "Pengeluaran", value: chartExpense, color: "#E31B23" },
  ];
  const absTotal = entries.reduce((acc, e) => acc + Math.abs(e.value), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ringkasan"
        subtitle="Kondisi usaha hari ini dan perkembangan bisnis outlet."
      >
        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          aria-label="Muat ulang"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
        >
          <RefreshCw className={`h-4 w-4 ${loadingSummary || loadingChart ? "animate-spin" : ""}`} />
        </button>
      </PageHeader>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {!canSummary && !canChart && (
        <div className={`${CARD_CLS} flex items-center gap-3 p-6 text-sm font-medium text-slate-600`}>
          <Lock className="h-5 w-5 shrink-0 text-amber-600" />
          Akun ini belum memiliki izin melihat ringkasan laporan.
        </div>
      )}

      {canSummary && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-sm font-extrabold text-slate-900">Ringkasan Hari Ini</h2>
            <span className="text-xs font-bold text-slate-500">{formatDateID(today)}</span>
          </div>

          {firstSummary ? (
            <AnalyticsSkeleton cards={4} withChart={false} withTable={false} />
          ) : (
            <>
              <div className={`${CARD_CLS} p-5`}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-slate-500">Pendapatan Bersih</span>
                  <span className="flex items-center gap-1.5">
                    <TrendBadge trend={netTrend} />
                    {netTrend < 0 ? (
                      <TrendingDown className="h-5 w-5 text-brand" />
                    ) : (
                      <TrendingUp className="h-5 w-5 text-emerald-600" />
                    )}
                  </span>
                </div>
                <div
                  className={`mt-1 font-heading text-3xl font-extrabold tabular-nums ${net < 0 ? "text-brand" : "text-emerald-600"}`}
                >
                  {formatRp(net)}
                </div>
                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-brand">
                  <div className="h-full bg-emerald-600" style={{ width: `${incomeShare}%` }} />
                </div>
                <div className="mt-3 flex flex-wrap justify-between gap-3 text-xs">
                  {[
                    { label: "Pendapatan Kotor", value: income, dot: "bg-emerald-600" },
                    { label: "Pengeluaran", value: expense, dot: "bg-brand" },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="flex items-center gap-1.5 font-semibold text-slate-500">
                        <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                        {item.label}
                      </div>
                      <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900">
                        {formatRp(item.value)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                {tiles.map(({ label, value, trend, icon: Icon, iconCls, hoverCls }) => (
                  <div
                    key={label}
                    className={`group relative overflow-hidden p-4 transition duration-150 hover:-translate-y-1 hover:border-brand hover:shadow-[0_20px_36px_-12px_rgba(15,23,42,0.45)] hover:ring-1 hover:ring-brand ${CARD_CLS}`}
                  >
                    <Icon
                      aria-hidden="true"
                      className={`pointer-events-none absolute -right-5 -bottom-5 h-24 w-24 text-slate-900 opacity-[0.07] transition duration-200 group-hover:opacity-40 ${hoverCls}`}
                    />
                    <div className="relative flex items-center justify-between gap-2">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconCls}`}>
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      {trend !== null && <TrendBadge trend={trend} />}
                    </div>
                    <div className="relative mt-3 text-xs font-bold text-slate-500">{label}</div>
                    <div className="relative mt-0.5 font-heading text-lg font-extrabold tabular-nums text-slate-900 sm:text-xl">
                      {value}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {canChart && (
        <section className={`${CARD_CLS} p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="font-heading text-sm font-extrabold text-slate-900">Grafik Perkembangan Bisnis</h2>
            <div className="flex flex-wrap items-center gap-2">
              <SlidingSegmentedControl
                layoutId="ringkasan-chart-mode"
                variant="brand"
                options={CHART_MODES}
                value={mode}
                onChange={setMode}
              />
              {mode === "month" && (
                <input
                  type="month"
                  aria-label="Pilih bulan"
                  value={month}
                  min={getTwoYearsAgoYmd().slice(0, 7)}
                  max={today.slice(0, 7)}
                  onChange={(e) => e.target.value && setMonth(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-brand"
                />
              )}
            </div>
          </div>

          {firstChart ? (
            <div className="flex h-56 items-center justify-center text-xs font-medium text-slate-500">
              Memuat grafik...
            </div>
          ) : absTotal === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center text-center">
              <div className="font-heading text-sm font-extrabold text-slate-800">Belum ada data</div>
              <div className="mt-1 text-xs font-medium text-slate-500">Belum ada aktivitas pada periode ini.</div>
            </div>
          ) : (
            <div
              className={`mt-4 flex flex-col items-center gap-6 transition-opacity duration-200 md:flex-row md:justify-center ${loadingChart ? "opacity-60" : ""}`}
            >
              <div className="relative h-52 w-52 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={entries.map((e) => ({ ...e, size: Math.abs(e.value) }))}
                      dataKey="size"
                      nameKey="name"
                      innerRadius={70}
                      outerRadius={96}
                      startAngle={90}
                      endAngle={-270}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {entries.map((e) => (
                        <Cell key={e.name} fill={e.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(_, name) => [formatRp(entries.find((e) => e.name === name)?.value), String(name)]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Bersih</span>
                  <span
                    className={`font-heading text-sm font-extrabold tabular-nums ${chartNet < 0 ? "text-brand" : "text-slate-900"}`}
                  >
                    {formatRp(chartNet)}
                  </span>
                </div>
              </div>

              <ul className="w-full max-w-md divide-y divide-slate-100 text-xs">
                {entries.map((e) => (
                  <li key={e.name} className="dash-row-hover flex items-center justify-between gap-3 rounded-lg px-2 py-2.5">
                    <span className="flex items-center gap-2 font-medium text-slate-700">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: e.color }} />
                      {e.name}
                    </span>
                    <span className="flex items-center gap-3 tabular-nums">
                      <span className="font-bold text-slate-900">{formatRp(e.value)}</span>
                      <span className="w-12 text-right text-[11px] font-medium text-slate-400">
                        {((Math.abs(e.value) / absTotal) * 100).toFixed(1)}%
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
