"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  ArrowUpDown,
  BarChart3,
  History,
  Info,
  PieChart,
  Receipt,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Minus,
  X,
} from "lucide-react";

import AnalyticsBarChart from "@/components/dashboard/charts/AnalyticsBarChart";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import ExportMenuButton from "@/components/dashboard/charts/ExportMenuButton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import {
  MotionAccordion,
  MotionCard,
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import { CardWatermark, type WatermarkVariant } from "@/components/dashboard/LaundryWatermark";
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

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

type MonthlyPoint = {
  periode: string;
  shortLabel: string;
  fullLabel: string;
  omset: number;
  orders: number;
  growthNominal: number;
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

function formatSignedPct(v: number): string {
  if (v > 0) return `+${v.toFixed(1)}%`;
  if (v < 0) return `${v.toFixed(1)}%`;
  return "0.0%";
}

function formatSignedRp(v: number): string {
  if (v > 0) return `+${formatRp(v)}`;
  if (v < 0) return `-${formatRp(Math.abs(v))}`;
  return formatRp(0);
}

export default function AnalisaOmsetClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  const [months, setMonths] = useState<MonthOption>("12");
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [showInfo, setShowInfo] = useState(false);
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
          setSelectedIdx(0);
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

  // Selaras AnalisaOmsetItem.fromJson & trim bulan kosong sebelum transaksi pertama (analisa_omset_screen.dart)
  const items: MonthlyPoint[] = useMemo(() => {
    const list = extractList<Record<string, unknown>>(raw).map((row, idx) => {
      const periode = pickString(row, ["periode", "period", "month_key"], "");
      const fullLabel = pickString(row, ["label", "bulan", "month"], periode || `Bln ${idx + 1}`);
      const shortLabel = formatShortMonth(periode, fullLabel);
      return {
        periode: periode || fullLabel,
        shortLabel,
        fullLabel,
        omset: pickNumber(row, ["total_omset", "omset", "nilai"]),
        orders: pickNumber(row, ["total_transaksi", "jumlah_order", "total_order", "transaksi"]),
        growthNominal: pickNumber(row, ["growth_nominal", "pertumbuhan_nominal"]),
        growthPct: pickNumber(row, ["growth_persen", "pertumbuhan_persen", "growth_percent", "growth"]),
      };
    });

    // Pastikan urutan terbaru di indeks 0 (selaras GetOmsetGrowth backend & mobile)
    const sorted = [...list].sort((a, b) => b.periode.localeCompare(a.periode));

    // Buang bulan kosong sebelum transaksi pertama outlet
    let lastActive = -1;
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].orders > 0 || sorted[i].omset > 0) lastActive = i;
    }
    return lastActive >= 0 ? sorted.slice(0, lastActive + 1) : sorted;
  }, [raw]);

  const activeIndex = selectedIdx >= 0 && selectedIdx < items.length ? selectedIdx : 0;
  const selected = items[activeIndex] ?? null;
  const isLatest = activeIndex === 0;
  const showGrowth = items.length > 1 && activeIndex !== items.length - 1;

  const { totalOmsetAll, avgOmset, maxOmset } = useMemo(() => {
    const total = items.reduce((acc, it) => acc + it.omset, 0);
    const activeCount = items.filter((it) => it.omset > 0).length;
    const avg = activeCount > 0 ? total / activeCount : 0;
    const max = items.reduce((m, it) => (it.omset > m ? it.omset : m), 0);
    return { totalOmsetAll: total, avgOmset: avg, maxOmset: max };
  }, [items]);

  const perTransaksi =
    selected && selected.orders > 0 ? selected.omset / selected.orders : 0;
  const kontribusiPct =
    selected && totalOmsetAll > 0 ? Math.round((selected.omset / totalOmsetAll) * 100) : 0;

  // Grafik kronologis kiri (terlama) -> kanan (terbaru)
  const chartData = useMemo(
    () =>
      [...items].reverse().map((it) => ({
        label: it.shortLabel,
        omset: it.omset,
      })),
    [items],
  );

  const exportPayload = useMemo(
    () => ({
      filename: `piposmart-analisa-omset-${months}bulan`,
      title: `Analisa Omset (${months} Bulan Terakhir)`,
      outletName: activeOutlet?.name,
      periodLabel: `${months} Bulan Terakhir`,
      tableTitle: "Riwayat Pertumbuhan Omset Bulanan",
      tableSubtitle: "Total omset, jumlah transaksi, dan pertumbuhan per bulan dibanding bulan sebelumnya.",
      summary: [
        {
          label: selected ? `Omset ${selected.fullLabel}` : "Omset Bulan Terpilih",
          value: formatRp(selected?.omset ?? 0),
        },
        {
          label: "Per Transaksi",
          value: formatRp(perTransaksi),
        },
        {
          label: "Rata-rata Omset/Bulan",
          value: formatRp(avgOmset),
        },
        {
          label: "Kontribusi",
          value: `${kontribusiPct}%`,
        },
      ],
      leftAlignedColumns: [0],
      headers: ["Bulan", "Total Omset", "Total Transaksi", "Pertumbuhan (Rp)", "Pertumbuhan (%)"],
      rows: items.map((it, idx) => {
        const hasPrev = idx !== items.length - 1;
        return [
          it.fullLabel,
          formatRp(it.omset),
          `${formatNumber(it.orders)} Transaksi`,
          hasPrev ? formatSignedRp(it.growthNominal) : "—",
          hasPrev ? formatSignedPct(it.growthPct) : "—",
        ];
      }),
    }),
    [activeOutlet?.name, avgOmset, items, kontribusiPct, months, perTransaksi, selected],
  );

  const detailMetrics = [
    {
      key: "per-trx",
      label: "Per transaksi",
      value: formatRp(perTransaksi),
      icon: <Receipt className="h-4.5 w-4.5" strokeWidth={2.1} />,
      iconWrap: "bg-rose-50 text-brand",
    },
    {
      key: "kontribusi",
      label: "Kontribusi",
      value: `${kontribusiPct}%`,
      icon: <PieChart className="h-4.5 w-4.5" strokeWidth={2.1} />,
      iconWrap: "bg-sky-50 text-sky-600",
    },
    {
      key: "rata-rata",
      label: "Rata-rata omset/bulan",
      value: formatRp(avgOmset),
      icon: <BarChart3 className="h-4.5 w-4.5" strokeWidth={2.1} />,
      iconWrap: "bg-violet-50 text-violet-600",
    },
    {
      key: "vs-lalu",
      label: "Vs bulan lalu",
      value: !selected || !showGrowth ? "—" : formatSignedRp(selected.growthNominal),
      valueCls:
        !selected || !showGrowth
          ? "text-slate-900"
          : selected.growthNominal > 0
            ? "text-emerald-600"
            : selected.growthNominal < 0
              ? "text-brand"
              : "text-slate-900",
      icon: <ArrowUpDown className="h-4.5 w-4.5" strokeWidth={2.1} />,
      iconWrap: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Clean */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
              Analisa Omset
            </h1>
            <button
              type="button"
              onClick={() => setShowInfo((v) => !v)}
              aria-label="Penjelasan detail analisa omset"
              title="Penjelasan detail analisa omset"
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </div>
          {reportSwitcher}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selected && (
            <span className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 shadow-2xs">
              <CalendarDays className="h-3.5 w-3.5 text-brand" />
              {selected.fullLabel}
            </span>
          )}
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
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
          >
            <RefreshCw className={`h-4 w-4 transition-transform duration-300 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Penjelasan Detail (selaras info_dialog mobile) */}
      <MotionAccordion open={showInfo}>
        <div className={`flex items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 text-xs font-medium text-slate-600 ${CARD_SHADOW_CLS}`}>
          <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div><strong className="font-bold text-slate-900">Per transaksi:</strong> rata-rata nilai omset per nota di bulan terpilih.</div>
            <div><strong className="font-bold text-slate-900">Kontribusi:</strong> porsi omset bulan terpilih terhadap total omset periode.</div>
            <div><strong className="font-bold text-slate-900">Rata-rata/bulan:</strong> rata-rata omset dari bulan yang memiliki transaksi.</div>
            <div><strong className="font-bold text-slate-900">Vs bulan lalu:</strong> selisih nominal omset dibanding bulan sebelumnya.</div>
          </div>
          <button
            type="button"
            onClick={() => setShowInfo(false)}
            aria-label="Tutup"
            className="cursor-pointer text-slate-400 transition hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </MotionAccordion>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={4} withChart withTable />
      ) : items.length === 0 ? (
        <div className={`rounded-2xl border border-slate-200/80 bg-white p-12 text-center text-sm font-semibold text-slate-500 ${CARD_SHADOW_CLS}`}>
          Belum ada data omset bulanan pada periode ini.
        </div>
      ) : (
        <>
          {/* BLOK 1: HERO CARD MERAH (RAMPING & PADAT lg:col-span-4) + 4 KARTU DETAIL BERIKON */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Hero Card Bulan Terpilih */}
            {selected && (
              <MotionCard index={0} className="lg:col-span-4">
                <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#D91E3C] to-[#A3162D] p-4 text-white shadow-[0_12px_28px_-10px_rgba(201,28,57,0.45)]">
                  <BarChart3
                    className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 text-white/12"
                    strokeWidth={1.6}
                  />

                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/18">
                        <BarChart3 className="h-3.5 w-3.5 text-white" />
                      </span>
                      Total Omset
                    </span>
                    {isLatest && (
                      <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                        Terbaru
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 flex flex-1 flex-col justify-center py-2">
                    <div className="font-heading text-3xl font-extrabold tracking-tight tabular-nums text-white">
                      {formatRp(selected.omset)}
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-white/80">
                      {formatNumber(selected.orders)} transaksi tercatat
                    </div>
                  </div>

                  {showGrowth ? (
                    <div className="relative z-10 grid grid-cols-2 gap-3 border-t border-white/20 pt-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/16">
                          {selected.growthPct < 0 ? (
                          <TrendingDown className="h-3.5 w-3.5 text-white" />
                        ) : selected.growthPct > 0 ? (
                          <TrendingUp className="h-3.5 w-3.5 text-white" />
                        ) : (
                          <Minus className="h-3.5 w-3.5 text-white" />
                        )}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11px] text-white/75">Pertumbuhan (%)</div>
                          <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                            {formatSignedPct(selected.growthPct)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/16">
                          <ArrowUpDown className="h-3.5 w-3.5 text-white" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11px] text-white/75">Pertumbuhan (Rp)</div>
                          <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                            {formatSignedRp(selected.growthNominal)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="relative z-10 border-t border-white/20 pt-2.5 text-[11.5px] font-semibold text-white/80">
                      Bulan awal pencatatan omset ({months} bulan).
                    </div>
                  )}
                </div>
              </MotionCard>
            )}

            {/* 4 Card Detail Bulan Terpilih Berikon (persis _MetricGrid mobile) */}
            <div className="grid grid-cols-2 gap-3.5 lg:col-span-8">
              {detailMetrics.map((m, idx) => {
                const wmMap: WatermarkVariant[] = ["sales", "wallet", "receipt", "profit"];
                return (
                  <MotionCard key={m.key} index={idx + 1}>
                    <div className={`dash-card-interactive relative flex h-full min-h-[88px] items-center gap-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 ${CARD_SHADOW_CLS}`}>
                      <CardWatermark
                        variant={wmMap[idx % wmMap.length]}
                        className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                      />
                      <span className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${m.iconWrap}`}>
                        {m.icon}
                      </span>
                      <div className="relative z-10 min-w-0">
                        <div className="text-xs font-bold text-slate-500">{m.label}</div>
                        <div
                          className={`mt-0.5 font-heading text-lg font-extrabold tracking-tight tabular-nums ${
                            m.valueCls || "text-slate-900"
                          }`}
                        >
                          {m.value}
                        </div>
                      </div>
                    </div>
                  </MotionCard>
                );
              })}
            </div>
          </section>

          {/* BLOK 2: GRAFIK OMSET + RIWAYAT PERTUMBUHAN (KLIK PILIH BULAN + PROGRESS BAR) */}
          <MotionSection delay={0.1}>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Card Grafik Omset */}
              <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-7 ${CARD_SHADOW_CLS}`}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <BarChart3 className="h-4.5 w-4.5" strokeWidth={2.1} />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Grafik Omset
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Tren omset {items.length} bulan terakhir (kiri ke kanan)
                    </p>
                  </div>
                </div>
                <AnalyticsBarChart
                  data={chartData}
                  xKey="label"
                  height={270}
                  series={[{ key: "omset", label: "Total Omset", color: CHART_COLORS.penjualan }]}
                />
              </div>

              {/* Card Riwayat Pertumbuhan (persis _HistoryTile mobile) */}
              <div className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5 ${CARD_SHADOW_CLS}`}>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <History className="h-4.5 w-4.5" strokeWidth={2.1} />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-extrabold text-slate-900">
                        Riwayat Pertumbuhan
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        Klik bulan untuk lihat detailnya
                      </p>
                    </div>
                  </div>
                </div>

                <div className="dash-scroll max-h-72 space-y-2 overflow-y-auto pr-1 text-xs">
                  {items.map((it, idx) => {
                    const isSelected = idx === activeIndex;
                    const hasGrowth = idx !== items.length - 1;
                    const barPct = maxOmset > 0 ? Math.max(4, Math.round((it.omset / maxOmset) * 100)) : 0;
                    return (
                      <button
                        key={`${it.periode}-${idx}`}
                        type="button"
                        onClick={() => setSelectedIdx(idx)}
                        className={`w-full cursor-pointer rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-brand/45 bg-[#fef0f0]/80 shadow-2xs"
                            : "border-slate-200/75 bg-slate-50/45 hover:border-slate-300 hover:bg-white"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`truncate font-heading text-xs font-extrabold ${
                                  isSelected ? "text-brand" : "text-slate-900"
                                }`}
                              >
                                {it.fullLabel}
                              </span>
                              {idx === 0 && (
                                <span className="rounded-full bg-brand/10 px-1.5 py-0.5 text-[10px] font-bold text-brand">
                                  Terbaru
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                              {formatNumber(it.orders)} transaksi
                            </div>
                          </div>

                          <div className="shrink-0 text-right tabular-nums">
                            <div className="font-heading text-xs font-extrabold text-slate-900">
                              {formatRp(it.omset)}
                            </div>
                            {hasGrowth && (
                              <div
                                className={`mt-0.5 text-[11px] font-bold ${
                                  it.growthPct > 0
                                    ? "text-emerald-600"
                                    : it.growthPct < 0
                                      ? "text-brand"
                                      : "text-slate-400"
                                }`}
                              >
                                {formatSignedPct(it.growthPct)} ({formatSignedRp(it.growthNominal)})
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isSelected ? "bg-brand" : "bg-blue-500/80"
                            }`}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </MotionSection>
        </>
      )}
    </div>
  );
}
