"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";

import AnalyticsBarChart from "@/components/dashboard/charts/AnalyticsBarChart";
import AnalyticsDonutChart from "@/components/dashboard/charts/AnalyticsDonutChart";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import ExportMenuButton from "@/components/dashboard/charts/ExportMenuButton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import {
  MotionCard,
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import DateRangeBar from "@/components/dashboard/DateRangeBar";
import {
  CardWatermark,
  type WatermarkVariant,
} from "@/components/dashboard/LaundryWatermark";
import {
  dashFetch,
  extractList,
  formatRp,
  pickNumber,
  pickString,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/dashboard/client";
import { CHART_COLORS, formatShortDate } from "@/lib/dashboard/report-utils";

type PlTab = "metode" | "kategori" | "harian";

const PL_TABS = [
  { id: "metode", label: "Metode Pembayaran" },
  { id: "kategori", label: "Kategori Pengeluaran" },
  { id: "harian", label: "Rincian Harian" },
] as const;

export default function ProfitLossReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  const initialRange = rangeFromPreset("30d");
  const [preset, setPreset] = useState<DatePreset>("month");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [tab, setTab] = useState<PlTab>("metode");
  const [nonce, setNonce] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [plRaw, setPlRaw] = useState<Record<string, unknown> | null>(null);
  const [metodeFallback, setMetodeFallback] = useState<unknown>(null);
  const [expenseFallback, setExpenseFallback] = useState<unknown>(null);

  useEffect(() => {
    let alive = true;
    const qs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [pl, metode, exp] = await Promise.all([
          dashFetch<Record<string, unknown>>(`finance/report-profit-loss?${qs}`),
          dashFetch<unknown>(`finance/report-profit-loss/detail-metode?${qs}`).catch(() => null),
          dashFetch<unknown>(`finance/report-profit-loss/detail-expense?${qs}`).catch(() => null),
        ]);
        if (!alive) return;
        setPlRaw(pl);
        setMetodeFallback(metode);
        setExpenseFallback(exp);
      } catch (err) {
        if (alive) {
          setPlRaw(null);
          setError(err instanceof Error ? err.message : "Gagal memuat laporan laba & rugi.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, nonce]);

  const parsed = useMemo(() => {
    const sum = ((plRaw?.summary ?? plRaw ?? {}) as Record<string, unknown>);
    const totalPendapatan = pickNumber(sum, ["total_pendapatan", "pendapatan", "income"]);
    const totalPengeluaran = pickNumber(sum, ["total_pengeluaran", "pengeluaran", "expense"]);
    const labaBersih =
      sum.laba_bersih !== undefined
        ? pickNumber(sum, ["laba_bersih", "net_profit"])
        : totalPendapatan - totalPengeluaran;
    const marginPct =
      totalPendapatan > 0 ? Number(((labaBersih / totalPendapatan) * 100).toFixed(1)) : 0;

    const metodeRawList = Array.isArray(plRaw?.metode_pembayaran)
      ? (plRaw.metode_pembayaran as Record<string, unknown>[])
      : [];
    const metodeList = metodeRawList.map((m, idx) => ({
      nama: pickString(m, ["nama", "metode_nama", "metode"], `Metode ${idx + 1}`),
      nominal: pickNumber(m, ["nominal", "total", "total_masuk"]),
    }));

    const katRawList = Array.isArray(plRaw?.kategori_pengeluaran)
      ? (plRaw.kategori_pengeluaran as Record<string, unknown>[])
      : extractList<Record<string, unknown>>(expenseFallback);
    const kategoriList = katRawList.map((k, idx) => ({
      nama: pickString(k, ["nama", "kategori", "category_name"], `Kategori ${idx + 1}`),
      total: pickNumber(k, ["total", "total_biaya", "nominal"]),
    }));

    const harianRaw = Array.isArray(plRaw?.harian)
      ? (plRaw.harian as Record<string, unknown>[])
      : extractList<Record<string, unknown>>(metodeFallback);
    const harianList = harianRaw.map((h, idx) => {
      const pemasukan = pickNumber(h, ["pemasukan", "pendapatan", "income"]);
      const pengeluaran = pickNumber(h, ["pengeluaran", "total_biaya", "expense"]);
      const laba =
        h.laba_rugi !== undefined ? pickNumber(h, ["laba_rugi", "laba_bersih"]) : pemasukan - pengeluaran;
      return {
        tanggal: pickString(h, ["tanggal", "date", "label"], `P${idx + 1}`),
        shortDate: formatShortDate(pickString(h, ["tanggal", "date", "label"], `P${idx + 1}`)),
        pemasukan,
        pengeluaran,
        laba,
      };
    });

    return {
      totalPendapatan,
      totalPengeluaran,
      labaBersih,
      marginPct,
      metodeList,
      kategoriList,
      harianList,
    };
  }, [plRaw, metodeFallback, expenseFallback]);

  const exportPayload = useMemo(() => {
    const summary = [
      { label: "Laba Bersih", value: formatRp(parsed.labaBersih) },
      { label: "Total Pendapatan", value: formatRp(parsed.totalPendapatan) },
      { label: "Total Pengeluaran", value: formatRp(parsed.totalPengeluaran) },
      { label: "Margin Laba", value: `${parsed.marginPct.toFixed(1)}%` },
    ];
    if (tab === "harian" && parsed.harianList.length > 0) {
      return {
        filename: `piposmart-laba-rugi-harian-${startDate}_${endDate}`,
        title: "Laporan Laba & Rugi — Rincian Harian",
        outletName: activeOutlet?.name,
        periodLabel: `${startDate} s/d ${endDate}`,
        summary,
        headers: ["Tanggal", "Pemasukan", "Pengeluaran", "Laba / Rugi"],
        rows: parsed.harianList.map((h) => [
          h.tanggal,
          formatRp(h.pemasukan),
          formatRp(h.pengeluaran),
          formatRp(h.laba),
        ]),
      };
    }
    const rows: (string | number)[][] = [
      ...parsed.metodeList.map((m) => ["Metode Pembayaran", m.nama, formatRp(m.nominal)]),
      ...parsed.kategoriList.map((k) => ["Kategori Pengeluaran", k.nama, formatRp(k.total)]),
    ];
    return {
      filename: `piposmart-laba-rugi-${startDate}_${endDate}`,
      title: "Laporan Laba & Rugi",
      outletName: activeOutlet?.name,
      periodLabel: `${startDate} s/d ${endDate}`,
      summary,
      headers: ["Kelompok", "Keterangan", "Nominal"],
      rows,
    };
  }, [activeOutlet?.name, endDate, parsed, startDate, tab]);

  const totalMetode = parsed.metodeList.reduce((a, b) => a + b.nominal, 0);
  const totalKat = parsed.kategoriList.reduce((a, b) => a + b.total, 0);

  const topCards: { label: string; value: string; valueCls: string; watermark: WatermarkVariant }[] = [
    {
      label: "Laba Bersih",
      value: formatRp(parsed.labaBersih),
      valueCls: parsed.labaBersih >= 0 ? "text-emerald-600" : "text-brand",
      watermark: "done",
    },
    {
      label: "Total Pendapatan",
      value: formatRp(parsed.totalPendapatan),
      valueCls: "text-slate-900",
      watermark: "wallet",
    },
    {
      label: "Total Pengeluaran",
      value: formatRp(parsed.totalPengeluaran),
      valueCls: "text-brand",
      watermark: "receipt",
    },
    {
      label: "Margin Laba",
      value: `${parsed.marginPct.toFixed(1)}%`,
      valueCls: "text-blue-600",
      watermark: "sales",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Laporan Laba &amp; Rugi
          </h1>
          {reportSwitcher}
        </div>
        <div className="flex items-center gap-2">
          <ExportMenuButton payload={exportPayload} disabled={loading} />
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            aria-label="Muat ulang"
            className="flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-brand/40 hover:text-brand active:scale-95"
          >
            <RefreshCw className={`h-3.5 w-3.5 transition-transform duration-300 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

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

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={4} withChart withTable />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {topCards.map((card, idx) => (
              <MotionCard key={card.label} index={idx}>
                <div className="dash-card-interactive h-full rounded-2xl border border-slate-200/80 bg-white p-4.5">
                  <CardWatermark
                    variant={card.watermark}
                    className="dash-watermark pointer-events-none absolute -bottom-3 -right-3 h-22 w-22 select-none text-slate-900 opacity-[0.045]"
                  />
                  <div className="relative z-10">
                    <div className="text-xs text-slate-500">{card.label}</div>
                    <div className={`mt-2 font-heading text-xl font-extrabold tracking-tight tabular-nums ${card.valueCls}`}>
                      {card.value}
                    </div>
                  </div>
                </div>
              </MotionCard>
            ))}
          </section>

          <MotionSection delay={0.08}>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
                <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">
                  Pemasukan vs Pengeluaran Harian
                </h2>
                <AnalyticsBarChart
                  data={
                    parsed.harianList.length > 0
                      ? parsed.harianList.map((h) => ({
                          label: h.shortDate,
                          pemasukan: h.pemasukan,
                          pengeluaran: h.pengeluaran,
                        }))
                      : [
                          { label: "Masuk", pemasukan: parsed.totalPendapatan, pengeluaran: 0 },
                          { label: "Keluar", pemasukan: 0, pengeluaran: parsed.totalPengeluaran },
                        ]
                  }
                  xKey="label"
                  height={230}
                  series={[
                    { key: "pemasukan", label: "Uang Masuk", color: CHART_COLORS.pendapatan },
                    { key: "pengeluaran", label: "Biaya Keluar", color: CHART_COLORS.pengeluaran },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5">
                <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Porsi Untung &amp; Biaya</h2>
                <AnalyticsDonutChart
                  centerLabel="Hasil"
                  slices={[
                    { name: "Laba Bersih", value: Math.max(0, parsed.labaBersih), color: CHART_COLORS.pendapatan },
                    { name: "Total Biaya", value: parsed.totalPengeluaran, color: CHART_COLORS.pengeluaran },
                  ]}
                />
              </div>
            </div>
          </MotionSection>

          <MotionSection delay={0.14}>
            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                <SlidingSegmentedControl
                  layoutId="profit-loss-tab"
                  variant="white"
                  options={PL_TABS}
                  value={tab}
                  onChange={setTab}
                />
                <span className="text-xs text-slate-400">
                  Periode {startDate} s/d {endDate}
                </span>
              </div>

              <div className="p-5">
                <AnimatePresence mode="wait">
                  {tab === "metode" && (
                    <motion.div
                      key="metode"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {parsed.metodeList.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          Belum ada rincian metode pembayaran pada periode ini.
                        </div>
                      ) : (
                        <div
                          className={`grid gap-3.5 ${
                            parsed.metodeList.length <= 3
                              ? "grid-cols-1 sm:grid-cols-3"
                              : "grid-cols-2 lg:grid-cols-4"
                          }`}
                        >
                          {parsed.metodeList.map((m, idx) => {
                            const pct = totalMetode > 0 ? ((m.nominal / totalMetode) * 100).toFixed(1) : "0.0";
                            return (
                              <div
                                key={`${m.nama}-${idx}`}
                                className="dash-card-interactive rounded-xl border border-slate-200/75 bg-slate-50/45 p-4 hover:bg-white"
                              >
                                <div className="text-xs font-medium text-slate-500">{m.nama}</div>
                                <div className="mt-1.5 font-heading text-lg font-extrabold tabular-nums text-slate-900">
                                  {formatRp(m.nominal)}
                                </div>
                                <div className="mt-1 text-[11px] font-semibold text-emerald-600">
                                  {pct}% dari uang masuk
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {tab === "kategori" && (
                    <motion.div
                      key="kategori"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-2 text-xs"
                    >
                      {parsed.kategoriList.length === 0 ? (
                        <div className="py-8 text-center text-slate-400">
                          Belum ada rincian kategori pengeluaran pada periode ini.
                        </div>
                      ) : (
                        parsed.kategoriList.map((k, idx) => {
                          const pct = totalKat > 0 ? Math.round((k.total / totalKat) * 100) : 0;
                          return (
                            <div
                              key={`${k.nama}-${idx}`}
                              className="dash-row-hover rounded-xl border border-slate-200/75 bg-slate-50/45 px-4 py-3"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <span className="font-semibold text-slate-800">{k.nama}</span>
                                <span className="font-bold tabular-nums text-brand">
                                  {formatRp(k.total)}{" "}
                                  <span className="ml-1 text-[11px] font-medium text-slate-400">({pct}%)</span>
                                </span>
                              </div>
                              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                                <div className="h-full rounded-full bg-brand/80" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </motion.div>
                  )}

                  {tab === "harian" && (
                    <motion.div
                      key="harian"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {parsed.harianList.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          Belum ada rincian harian pada periode ini.
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-500">
                              <tr>
                                <th className="px-4 py-3 font-semibold">Tanggal</th>
                                <th className="px-4 py-3 text-right font-semibold">Pemasukan</th>
                                <th className="px-4 py-3 text-right font-semibold">Pengeluaran</th>
                                <th className="px-4 py-3 text-right font-semibold">Laba / Rugi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 tabular-nums">
                              {parsed.harianList.map((h, idx) => (
                                <tr key={`${h.tanggal}-${idx}`} className="dash-row-hover">
                                  <td className="px-4 py-3 font-medium text-slate-800">{h.tanggal}</td>
                                  <td className="px-4 py-3 text-right text-slate-700">{formatRp(h.pemasukan)}</td>
                                  <td className="px-4 py-3 text-right text-brand">{formatRp(h.pengeluaran)}</td>
                                  <td
                                    className={`px-4 py-3 text-right font-bold ${
                                      h.laba >= 0 ? "text-emerald-600" : "text-brand"
                                    }`}
                                  >
                                    {formatRp(h.laba)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>
          </MotionSection>
        </>
      )}
    </div>
  );
}
