"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";

import AnalyticsBarChart from "@/components/dashboard/charts/AnalyticsBarChart";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import ExportMenuButton from "@/components/dashboard/charts/ExportMenuButton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import {
  MotionCard,
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import {
  CardWatermark,
  type WatermarkVariant,
} from "@/components/dashboard/LaundryWatermark";
import {
  dashFetch,
  extractList,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
} from "@/lib/dashboard/client";
import { CHART_COLORS } from "@/lib/dashboard/report-utils";

type MonthOption = "6" | "12";

const MONTH_OPTIONS = [
  { id: "6", label: "6 Bulan" },
  { id: "12", label: "12 Bulan" },
] as const;

const BULAN_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

type MonthlyPoint = {
  periode: string;
  label: string;
  fullLabel: string;
  omset: number;
  orders: number;
  growthPct: number;
};

function formatShortMonth(periode: string, fallback: string): string {
  const parts = periode.split("-");
  if (parts.length === 2) {
    const m = Number(parts[1]);
    if (m >= 1 && m <= 12) return BULAN_SHORT[m - 1];
  }
  return fallback;
}

export default function AnalisaOmsetClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  const [months, setMonths] = useState<MonthOption>("12");
  const [selectedIdx, setSelectedIdx] = useState<number>(-1);
  const [nonce, setNonce] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [raw, setRaw] = useState<unknown>(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await dashFetch<unknown>(`finance/omset-growth?months=${months}`);
        if (alive) {
          setRaw(res);
          setSelectedIdx(-1);
        }
      } catch (err) {
        if (alive) {
          setRaw(null);
          setError(err instanceof Error ? err.message : "Gagal memuat analisa omset.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [months, nonce]);

  const items: MonthlyPoint[] = useMemo(() => {
    const list = extractList<Record<string, unknown>>(raw);
    return list.map((row, idx) => {
      const periode = pickString(row, ["periode", "period", "month_key"], "");
      const fullLabel = pickString(row, ["bulan", "month", "label"], periode || `Bln ${idx + 1}`);
      const short = pickString(row, ["label"], formatShortMonth(periode, fullLabel));
      return {
        periode: periode || fullLabel,
        label: short,
        fullLabel,
        omset: pickNumber(row, ["total_omset", "omset", "nilai"]),
        orders: pickNumber(row, ["jumlah_order", "total_order", "transaksi"]),
        growthPct: pickNumber(row, ["pertumbuhan_persen", "growth_percent", "growth"]),
      };
    });
  }, [raw]);

  const activeIndex = selectedIdx >= 0 && selectedIdx < items.length ? selectedIdx : items.length - 1;
  const activeItem = items[activeIndex] ?? null;
  const prevItem = activeIndex > 0 ? items[activeIndex - 1] : null;

  const avgOmset = useMemo(() => {
    if (items.length === 0) return 0;
    return items.reduce((acc, it) => acc + it.omset, 0) / items.length;
  }, [items]);

  const highestItem = useMemo(() => {
    if (items.length === 0) return null;
    return items.reduce((best, cur) => (cur.omset > best.omset ? cur : best), items[0]);
  }, [items]);

  const exportPayload = useMemo(
    () => ({
      filename: `piposmart-analisa-omset-${months}bulan`,
      title: `Analisa Omset (${months} Bulan Terakhir)`,
      outletName: activeOutlet?.name,
      periodLabel: `${months} Bulan Terakhir`,
      summary: [
        {
          label: activeItem ? `Omset ${activeItem.fullLabel}` : "Omset Bulan Ini",
          value: formatRp(activeItem?.omset ?? 0),
        },
        {
          label: prevItem ? `Bulan Sebelumnya (${prevItem.fullLabel})` : "Bulan Sebelumnya",
          value: formatRp(prevItem?.omset ?? 0),
        },
        { label: "Rata-rata / Bulan", value: formatRp(avgOmset) },
        {
          label: highestItem ? `Tertinggi (${highestItem.fullLabel})` : "Bulan Tertinggi",
          value: formatRp(highestItem?.omset ?? 0),
        },
      ],
      headers: ["Bulan", "Total Omset", "Jumlah Order", "Pertumbuhan (%)"],
      rows: [...items].reverse().map((it) => [
        it.fullLabel,
        formatRp(it.omset),
        formatNumber(it.orders),
        `${it.growthPct > 0 ? "+" : ""}${it.growthPct.toFixed(1)}%`,
      ]),
    }),
    [activeItem, activeOutlet?.name, avgOmset, highestItem, items, months, prevItem],
  );

  const cards: {
    label: string;
    value: string;
    badge?: number;
    valueCls?: string;
    watermark: WatermarkVariant;
  }[] = [
    {
      label: activeItem ? `Omset ${activeItem.fullLabel}` : "Omset Bulan Ini",
      value: formatRp(activeItem?.omset ?? 0),
      badge: activeItem?.growthPct,
      valueCls: "text-slate-900",
      watermark: "sales",
    },
    {
      label: prevItem ? `Sebelumnya (${prevItem.label})` : "Bulan Sebelumnya",
      value: formatRp(prevItem?.omset ?? 0),
      valueCls: "text-slate-900",
      watermark: "wallet",
    },
    {
      label: "Rata-rata / Bulan",
      value: formatRp(avgOmset),
      valueCls: "text-slate-900",
      watermark: "receipt",
    },
    {
      label: highestItem ? `Tertinggi (${highestItem.label})` : "Bulan Tertinggi",
      value: formatRp(highestItem?.omset ?? 0),
      valueCls: "text-blue-600",
      watermark: "done",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Analisa Omset Bulanan
          </h1>
          {reportSwitcher}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidingSegmentedControl
            layoutId="analisa-months-pill"
            variant="brand"
            options={MONTH_OPTIONS}
            value={months}
            onChange={setMonths}
          />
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
            {cards.map((card, idx) => (
              <MotionCard key={card.label} index={idx}>
                <div className="dash-card-interactive h-full rounded-2xl border border-slate-200/80 bg-white p-4.5">
                  <CardWatermark
                    variant={card.watermark}
                    className="dash-watermark pointer-events-none absolute -bottom-3 -right-3 h-22 w-22 select-none text-slate-900 opacity-[0.045]"
                  />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-slate-500">{card.label}</span>
                      {card.badge !== undefined && card.badge !== 0 && (
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                            card.badge > 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-brand"
                          }`}
                        >
                          {card.badge > 0 ? `+${card.badge.toFixed(1)}%` : `${card.badge.toFixed(1)}%`}
                        </span>
                      )}
                    </div>
                    <div className={`mt-2 font-heading text-xl font-extrabold tracking-tight tabular-nums ${card.valueCls}`}>
                      {card.value}
                    </div>
                  </div>
                </div>
              </MotionCard>
            ))}
          </section>

          <MotionSection delay={0.08}>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
                <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">
                  Tren Omset {months} Bulan Terakhir
                </h2>
                <AnalyticsBarChart
                  data={items.map((it) => ({ label: it.label, omset: it.omset }))}
                  xKey="label"
                  height={260}
                  series={[{ key: "omset", label: "Penjualan", color: CHART_COLORS.penjualan }]}
                />
              </div>

              <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-heading text-sm font-bold text-slate-900">Riwayat Bulanan</h2>
                  <span className="text-[11px] text-slate-400">Klik bulan untuk sorot</span>
                </div>
                {items.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
                    Belum ada data omset bulanan.
                  </div>
                ) : (
                  <div className="max-h-68 space-y-1.5 overflow-y-auto pr-1 text-xs">
                    {[...items]
                      .map((it, origIdx) => ({ it, origIdx }))
                      .reverse()
                      .map(({ it, origIdx }) => {
                        const isSelected = origIdx === activeIndex;
                        return (
                          <button
                            key={`${it.periode}-${origIdx}`}
                            type="button"
                            onClick={() => setSelectedIdx(origIdx)}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                              isSelected
                                ? "border-brand/40 bg-[#fef0f0] text-slate-900"
                                : "border-slate-100 bg-slate-50/45 text-slate-700 hover:border-slate-200 hover:bg-rose-50/40"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className={`truncate font-bold ${isSelected ? "text-brand" : "text-slate-900"}`}>
                                {it.fullLabel}
                              </div>
                              {it.orders > 0 && (
                                <div className="text-[11px] text-slate-400">
                                  {formatNumber(it.orders)} transaksi
                                </div>
                              )}
                            </div>
                            <div className="shrink-0 text-right tabular-nums">
                              <div className="font-bold text-slate-900">{formatRp(it.omset)}</div>
                              {it.growthPct !== 0 && (
                                <div
                                  className={`text-[11px] font-semibold ${
                                    it.growthPct > 0 ? "text-emerald-600" : "text-brand"
                                  }`}
                                >
                                  {it.growthPct > 0 ? `+${it.growthPct.toFixed(1)}%` : `${it.growthPct.toFixed(1)}%`}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          </MotionSection>
        </>
      )}
    </div>
  );
}
