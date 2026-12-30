"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  Info,
  Lock,
  Receipt,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";

import AnalyticsAreaChart from "@/components/dashboard/charts/AnalyticsAreaChart";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import ExportMenuButton from "@/components/dashboard/charts/ExportMenuButton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import {
  MotionAccordion,
  MotionCard,
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import LaundryWatermark, {
  CardWatermark,
  type WatermarkVariant,
} from "@/components/dashboard/LaundryWatermark";
import {
  dashFetch,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/dashboard/client";
import { canAny, canReadAnyReport } from "@/lib/dashboard/permissions";
import { CHART_COLORS, formatShortDate } from "@/lib/dashboard/report-utils";

type SeriesFilter = "semua" | "penjualan" | "pendapatan" | "pengeluaran";

type TodaySummary = {
  totalOmset: number;
  omsetTrend: number;
  totalIncome: number;
  incomeTrend: number;
  totalExpense: number;
  expenseTrend: number;
  profitLoss: number;
  profitLossTrend: number;
  totalTransaksi: number;
  transaksiTrend: number;
  pesananDiambil: number;
  pesananTrend: number;
};

function parseTodaySummary(raw: Record<string, unknown> | null): TodaySummary {
  const bag = ((raw?.summary ?? raw ?? {}) as Record<string, unknown>);
  const totalOmset = pickNumber(bag, ["total_omset", "omset", "penjualan"]);
  const totalIncome = pickNumber(bag, ["total_income", "pendapatan", "income"]);
  const totalExpense = pickNumber(bag, ["total_expense", "pengeluaran", "expense"]);
  const profitLoss =
    bag.profit_loss !== undefined
      ? pickNumber(bag, ["profit_loss"])
      : totalIncome - totalExpense;
  return {
    totalOmset,
    omsetTrend: pickNumber(bag, ["omset_trend"]),
    totalIncome,
    incomeTrend: pickNumber(bag, ["income_trend"]),
    totalExpense,
    expenseTrend: pickNumber(bag, ["expense_trend"]),
    profitLoss,
    profitLossTrend: pickNumber(bag, ["profit_loss_trend"]),
    totalTransaksi: pickNumber(bag, ["total_transaksi", "jumlah_transaksi"]),
    transaksiTrend: pickNumber(bag, ["transaksi_trend"]),
    pesananDiambil: pickNumber(bag, ["pesanan_diambil", "pesanan_selesai"]),
    pesananTrend: pickNumber(bag, ["pesanan_trend"]),
  };
}

function parseRingkasan(raw: Record<string, unknown> | null) {
  const keu = ((raw?.keuangan ?? raw?.finance ?? raw ?? {}) as Record<string, unknown>);
  const trx = ((raw?.transaksi ?? {}) as Record<string, unknown>);

  const penjualan = pickNumber(keu, ["penjualan", "omset", "total_omset"]);
  const lunasLangsung = pickNumber(keu, ["lunas_langsung"]);
  const pelunasan = pickNumber(keu, ["pelunasan"]);
  const dp = pickNumber(keu, ["dp"]);
  const topUpDeposit = pickNumber(keu, ["top_up_deposit"]);
  const pendapatanTransaksi =
    keu.pendapatan_transaksi !== undefined
      ? pickNumber(keu, ["pendapatan_transaksi"])
      : lunasLangsung + pelunasan + dp;
  const pendapatanKotor = pickNumber(keu, ["pendapatan_kotor", "pendapatan", "income"]);
  const pengeluaran = pickNumber(keu, ["pengeluaran", "expense"]);
  const pembatalan = pickNumber(keu, ["pembatalan"]);
  const totalPengeluaran = pickNumber(keu, ["total_pengeluaran"]) || pengeluaran + pembatalan;
  const pendapatanBersih =
    keu.pendapatan_bersih !== undefined
      ? pickNumber(keu, ["pendapatan_bersih"])
      : pendapatanKotor - totalPengeluaran;

  const rawChart = Array.isArray(raw?.chart) ? (raw.chart as Record<string, unknown>[]) : [];
  const chart = rawChart.map((row, idx) => ({
    label: formatShortDate(pickString(row, ["date", "tanggal", "label"], `#${idx + 1}`)),
    penjualan: pickNumber(row, ["omset", "penjualan", "total_omset"]),
    pendapatan: pickNumber(row, ["income", "pendapatan"]),
    pengeluaran: pickNumber(row, ["expense", "pengeluaran"]),
  }));

  return {
    chart,
    keuangan: {
      penjualan,
      lunasLangsung,
      pelunasan,
      dp,
      topUpDeposit,
      pendapatanTransaksi,
      pendapatanKotor,
      piutangBelumLunas: pickNumber(keu, ["piutang_belum_lunas"]),
      piutangTagihan: pickNumber(keu, ["piutang_tagihan"]),
      piutangDeposit: pickNumber(keu, ["piutang_deposit"]),
      akanDidapat: pickNumber(keu, ["akan_didapat"]),
      pengeluaran,
      pembatalan,
      totalPengeluaran,
      pendapatanBersih,
    },
    transaksi: {
      reguler: pickNumber(trx, ["reguler"]),
      lunasDibatalkan: pickNumber(trx, ["lunas_dibatalkan"]),
      tidakLunas: pickNumber(trx, ["tidak_lunas"]),
      dp: pickNumber(trx, ["dp"]),
      depositSatuan: pickNumber(trx, ["deposit_satuan"]),
      depositNominal: pickNumber(trx, ["deposit_nominal"]),
      topUpDeposit: pickNumber(trx, ["top_up_deposit"]),
      total: pickNumber(trx, ["total", "total_transaksi"]),
      konsumenBaru: pickNumber(trx, ["konsumen_baru"]),
      konsumenLama: pickNumber(trx, ["konsumen_lama"]),
    },
  };
}

function TrendBadge({ value, invertGood = false }: { value: number; invertGood?: boolean }) {
  if (!Number.isFinite(value) || value === 0) return null;
  const positive = value > 0;
  const good = invertGood ? !positive : positive;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
        good ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-brand"
      }`}
    >
      {positive ? `+${value.toFixed(1)}%` : `${value.toFixed(1)}%`}
    </span>
  );
}

function InfoTooltip({ text }: { text: string }) {
  return (
    <span className="group/tip relative inline-flex items-center" tabIndex={0}>
      <Info className="h-3.5 w-3.5 cursor-help text-slate-400 transition group-hover/tip:text-brand group-focus/tip:text-brand" />
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-0 z-30 mb-1.5 w-56 translate-y-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-normal leading-snug text-white opacity-0 shadow-lg transition duration-150 group-hover/tip:translate-y-0 group-hover/tip:opacity-100 group-focus/tip:translate-y-0 group-focus/tip:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

const PERIOD_CHIPS = [
  { id: "today", label: "Hari Ini" },
  { id: "7d", label: "7 Hari" },
  { id: "month", label: "Bulan Ini" },
  { id: "custom", label: "Tanggal" },
] as const;

const SERIES_CHIPS = [
  { id: "semua", label: "Semua" },
  { id: "penjualan", label: "Penjualan" },
  { id: "pendapatan", label: "Masuk" },
  { id: "pengeluaran", label: "Biaya" },
] as const;

const DETAIL_TABS = [
  { id: "keuangan", label: "Rincian Keuangan" },
  { id: "transaksi", label: "Rincian Transaksi" },
] as const;

export default function DashboardOverviewClient() {
  const { user, activeOutlet } = useDashboard();
  const initialRange = rangeFromPreset("7d");
  const [preset, setPreset] = useState<DatePreset>("7d");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);

  const [seriesMode, setSeriesMode] = useState<SeriesFilter>("semua");
  const [detailTab, setDetailTab] = useState<"keuangan" | "transaksi">("keuangan");
  const [showInfo, setShowInfo] = useState(false);

  const canReport = canReadAnyReport(user);
  const canSummary = canAny(user, "laporan", [
    "read_daily_summary",
    "read_home_summary",
    "read_omset",
    "read_pendapatan",
    "read_pengeluaran",
    "read_profit_loss",
    "read_transaction",
  ]);

  const [loadingToday, setLoadingToday] = useState(canSummary);
  const [loadingRingkasan, setLoadingRingkasan] = useState(canReport);
  const [error, setError] = useState("");
  const [todayRaw, setTodayRaw] = useState<Record<string, unknown> | null>(null);
  const [ringkasanRaw, setRingkasanRaw] = useState<Record<string, unknown> | null>(null);

  // Blok 1: Ringkasan Hari Ini (dari Menu Laporan mobile -> /finance/dashboard/summary)
  useEffect(() => {
    if (!canSummary) return;
    let alive = true;
    const today = rangeFromPreset("today");
    const qs = `start_date=${encodeURIComponent(today.startDate)}&end_date=${encodeURIComponent(today.endDate)}`;
    dashFetch<Record<string, unknown>>(`finance/dashboard/summary?${qs}`)
      .then((res) => {
        if (alive) setTodayRaw(res);
      })
      .catch(() => {
        if (alive) setTodayRaw(null);
      })
      .finally(() => {
        if (alive) setLoadingToday(false);
      });
    return () => {
      alive = false;
    };
  }, [canSummary]);

  // Blok 2: Ringkasan Penjualan (dari RingkasanScreen mobile -> /finance/ringkasan)
  useEffect(() => {
    if (!canReport) return;
    let alive = true;
    const qs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;

    async function loadRingkasan() {
      setLoadingRingkasan(true);
      setError("");
      try {
        const res = await dashFetch<Record<string, unknown>>(`finance/ringkasan?${qs}`);
        if (alive) setRingkasanRaw(res);
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : "Gagal memuat data penjualan.");
      } finally {
        if (alive) setLoadingRingkasan(false);
      }
    }

    void loadRingkasan();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, canReport]);

  const today = useMemo(() => parseTodaySummary(todayRaw), [todayRaw]);
  const ringkasan = useMemo(() => parseRingkasan(ringkasanRaw), [ringkasanRaw]);

  const avgOrderToday =
    today.totalTransaksi > 0 ? today.totalOmset / today.totalTransaksi : 0;

  const activeSeries = useMemo(() => {
    const all = [
      { key: "penjualan", label: "Penjualan", color: CHART_COLORS.penjualan },
      { key: "pendapatan", label: "Uang Masuk", color: CHART_COLORS.pendapatan },
      { key: "pengeluaran", label: "Biaya", color: CHART_COLORS.pengeluaran },
    ];
    if (seriesMode === "semua") return all;
    return all.filter((s) => s.key === seriesMode);
  }, [seriesMode]);

  const todayDateLabel = useMemo(
    () =>
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    [],
  );

  const totalKonsumen = ringkasan.transaksi.konsumenBaru + ringkasan.transaksi.konsumenLama;
  const pctLama = totalKonsumen > 0 ? Math.round((ringkasan.transaksi.konsumenLama / totalKonsumen) * 100) : 0;
  const pctBaru = totalKonsumen > 0 ? 100 - pctLama : 0;

  const ringkasanExportPayload = useMemo(
    () => ({
      filename: `piposmart-ringkasan-penjualan-${startDate}_${endDate}`,
      title: "Ringkasan Penjualan",
      outletName: activeOutlet?.name,
      periodLabel: `${startDate} s/d ${endDate}`,
      summary: [
        { label: "Penjualan", value: formatRp(ringkasan.keuangan.penjualan) },
        { label: "Pengeluaran", value: formatRp(ringkasan.keuangan.totalPengeluaran) },
        { label: "Pendapatan Bersih", value: formatRp(ringkasan.keuangan.pendapatanBersih) },
        { label: "Pendapatan Kotor", value: formatRp(ringkasan.keuangan.pendapatanKotor) },
      ],
      headers: ["Kelompok", "Keterangan", "Nilai"],
      rows: [
        ["Pendapatan", "TR Lunas Langsung", formatRp(ringkasan.keuangan.lunasLangsung)],
        ["Pendapatan", "TR Pengambilan/Pelunasan", formatRp(ringkasan.keuangan.pelunasan)],
        ["Pendapatan", "TR DP (Down Payment)", formatRp(ringkasan.keuangan.dp)],
        ["Pendapatan", "TR Top Up Deposit", formatRp(ringkasan.keuangan.topUpDeposit)],
        ["Pendapatan", "Pendapatan Transaksi", formatRp(ringkasan.keuangan.pendapatanTransaksi)],
        ["Pendapatan", "Total Pendapatan Kotor", formatRp(ringkasan.keuangan.pendapatanKotor)],
        ["Piutang Penjualan", "TR Belum Lunas", formatRp(ringkasan.keuangan.piutangBelumLunas)],
        ["Piutang Penjualan", "TR Tagihan (Piutang)", formatRp(ringkasan.keuangan.piutangTagihan)],
        ["Piutang Penjualan", "TR Deposit", formatRp(ringkasan.keuangan.piutangDeposit)],
        ["Piutang Penjualan", "Pendapatan yang akan didapat", formatRp(ringkasan.keuangan.akanDidapat)],
        ["Pengeluaran", "Pengeluaran", formatRp(ringkasan.keuangan.pengeluaran)],
        ["Pengeluaran", "Pembatalan Transaksi", formatRp(ringkasan.keuangan.pembatalan)],
        ["Pengeluaran", "Total Pengeluaran", formatRp(ringkasan.keuangan.totalPengeluaran)],
        ["Pengeluaran", "Pendapatan Bersih", formatRp(ringkasan.keuangan.pendapatanBersih)],
        ["Info Transaksi", "TR Reguler", `${formatNumber(ringkasan.transaksi.reguler)} Transaksi`],
        ["Info Transaksi", "TR Lunas Dibatalkan", `${formatNumber(ringkasan.transaksi.lunasDibatalkan)} Transaksi`],
        ["Info Transaksi", "TR Tidak Lunas", `${formatNumber(ringkasan.transaksi.tidakLunas)} Transaksi`],
        ["Info Transaksi", "TR DP (Down Payment)", `${formatNumber(ringkasan.transaksi.dp)} Transaksi`],
        ["Info Transaksi", "TR Deposit Satuan", `${formatNumber(ringkasan.transaksi.depositSatuan)} Transaksi`],
        ["Info Transaksi", "TR Deposit Nominal", `${formatNumber(ringkasan.transaksi.depositNominal)} Transaksi`],
        ["Info Transaksi", "Total Transaksi", `${formatNumber(ringkasan.transaksi.total)} Transaksi`],
        ["Deposit", "Total Top Up Deposit", `${formatNumber(ringkasan.transaksi.topUpDeposit)} Transaksi`],
        ["Konsumen", "TR Konsumen Baru", `${formatNumber(ringkasan.transaksi.konsumenBaru)} Konsumen`],
        ["Konsumen", "TR Konsumen Lama", `${formatNumber(ringkasan.transaksi.konsumenLama)} Konsumen`],
      ],
    }),
    [activeOutlet?.name, endDate, ringkasan, startDate],
  );

  if (!canReport && !canSummary) {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-xl font-extrabold tracking-tight text-slate-900">Dashboard</h1>
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-6 text-sm text-amber-900">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <div className="font-bold">Akses Laporan Terbatas</div>
              <p className="mt-1 text-xs text-amber-800">
                Akun <strong>{user.roleName || "Pegawai"}</strong> belum memiliki izin melihat ringkasan keuangan. Silakan gunakan menu yang tersedia di samping.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bersih — Judul + Tanggal Hari Ini */}
      <MotionSection className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">Dashboard</h1>
        <span className="text-xs font-semibold text-slate-500">{todayDateLabel}</span>
      </MotionSection>

      {/* BLOK 1: RINGKASAN HARI INI (Dengan Watermark SVG GPT + Kartu Monokrom Hover) */}
      {loadingToday ? (
        <AnalyticsSkeleton cards={4} withChart={false} withTable={false} />
      ) : (
        <section aria-label="Ringkasan Hari Ini" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Kartu Utama: Untung Bersih Hari Ini + Watermark Laundry GPT SVG */}
          <MotionCard index={0} className="lg:col-span-5">
            <div className="dash-card-interactive dash-hero-tint flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5">
              <LaundryWatermark className="dash-watermark pointer-events-none absolute -bottom-4 -right-4 h-36 w-36 select-none text-brand opacity-[0.07]" />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">Untung Bersih Hari Ini</span>
                  <TrendBadge value={today.profitLossTrend} />
                </div>
                <div className="mt-2 font-heading text-3xl font-extrabold tracking-tight tabular-nums text-slate-900">
                  {formatRp(today.profitLoss)}
                </div>
              </div>

              <div className="relative z-10 mt-5 grid grid-cols-2 gap-4 border-t border-slate-200/70 pt-4">
                <div>
                  <div className="text-xs text-slate-500">Uang Masuk</div>
                  <div className="mt-1 font-heading text-base font-bold tabular-nums text-emerald-600">
                    {formatRp(today.totalIncome)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Biaya Keluar</div>
                  <div className="mt-1 font-heading text-base font-bold tabular-nums text-brand">
                    {formatRp(today.totalExpense)}
                  </div>
                </div>
              </div>
            </div>
          </MotionCard>

          {/* 4 Kartu Angka Cepat Hari Ini — Monokrom + Ikon Hover Pop + Watermark SVG GPT */}
          <div className="grid grid-cols-2 gap-3.5 lg:col-span-7">
            {[
              {
                label: "Penjualan Hari Ini",
                value: formatRp(today.totalOmset),
                trend: today.omsetTrend,
                icon: <TrendingUp className="h-4 w-4" strokeWidth={1.9} />,
                watermark: "sales" as WatermarkVariant,
              },
              {
                label: "Rata-rata Nota",
                value: formatRp(avgOrderToday),
                trend: 0,
                icon: <Wallet className="h-4 w-4" strokeWidth={1.9} />,
                watermark: "wallet" as WatermarkVariant,
              },
              {
                label: "Total Transaksi",
                value: formatNumber(today.totalTransaksi),
                trend: today.transaksiTrend,
                icon: <Receipt className="h-4 w-4" strokeWidth={1.9} />,
                watermark: "receipt" as WatermarkVariant,
              },
              {
                label: "Selesai Diambil",
                value: formatNumber(today.pesananDiambil),
                trend: today.pesananTrend,
                icon: <CheckCircle2 className="h-4 w-4" strokeWidth={1.9} />,
                watermark: "done" as WatermarkVariant,
              },
            ].map((card, i) => (
              <MotionCard key={card.label} index={i + 1}>
                <div className="dash-card-interactive h-full rounded-2xl border border-slate-200/80 bg-white p-4.5">
                  <CardWatermark
                    variant={card.watermark}
                    className="dash-watermark pointer-events-none absolute -bottom-3 -right-3 h-24 w-24 select-none text-slate-900 opacity-[0.045]"
                  />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="dash-card-icon flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                        {card.icon}
                      </span>
                      <TrendBadge value={card.trend} />
                    </div>
                    <div className="mt-3 text-xs text-slate-500">{card.label}</div>
                    <div className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-slate-900">
                      {card.value}
                    </div>
                  </div>
                </div>
              </MotionCard>
            ))}
          </div>
        </section>
      )}

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* BLOK 2: RINGKASAN PENJUALAN (Sliding Pill + Chart + Export Dropdown) */}
      <MotionSection delay={0.18}>
        <section className="rounded-2xl border border-slate-200/80 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <h2 className="font-heading text-base font-bold text-slate-900">Ringkasan Penjualan</h2>
              <button
                type="button"
                onClick={() => setShowInfo((v) => !v)}
                aria-label="Penjelasan angka ringkasan"
                className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-slate-400 transition hover:border-brand/40 hover:text-brand active:scale-95"
              >
                <Info className="h-3 w-3" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SlidingSegmentedControl
                layoutId="dash-period-pill"
                variant="brand"
                options={PERIOD_CHIPS}
                value={preset === "30d" ? "month" : preset}
                onChange={(next) => {
                  if (next === "custom") {
                    setPreset("custom");
                  } else {
                    const r = rangeFromPreset(next);
                    setPreset(next);
                    setStartDate(r.startDate);
                    setEndDate(r.endDate);
                  }
                }}
              />

              {preset === "custom" && (
                <div className="flex items-center gap-1.5 text-xs">
                  <input
                    type="date"
                    aria-label="Tanggal mulai"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-brand focus:bg-white"
                  />
                  <span className="text-slate-400">–</span>
                  <input
                    type="date"
                    aria-label="Tanggal selesai"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-brand focus:bg-white"
                  />
                </div>
              )}

              <ExportMenuButton payload={ringkasanExportPayload} disabled={loadingRingkasan} />
            </div>
          </div>

          {/* Info singkat dengan Accordion animasi */}
          <MotionAccordion open={showInfo}>
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-3 text-xs text-slate-600">
              <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <div><strong className="text-slate-900">Penjualan:</strong> total nilai semua nota pada periode terpilih.</div>
                <div><strong className="text-slate-900">Pengeluaran:</strong> biaya operasional dan pembatalan tercatat.</div>
                <div><strong className="text-slate-900">Pendapatan Bersih:</strong> pendapatan kotor dikurangi total pengeluaran.</div>
                <div><strong className="text-slate-900">Pendapatan Kotor:</strong> pembayaran transaksi ditambah top up deposit.</div>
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

          {loadingRingkasan ? (
            <div className="p-5">
              <div className="h-60 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : (
            <>
              {/* 4 Card Ringkasan Penjualan (selaras dengan RingkasanMetricGridWidget mobile) */}
              <div className="grid grid-cols-2 gap-3 border-b border-slate-100 p-5 lg:grid-cols-4">
                {[
                  {
                    label: "Penjualan",
                    value: formatRp(ringkasan.keuangan.penjualan),
                    valueCls: "text-slate-900",
                    icon: <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.9} />,
                    watermark: "sales" as WatermarkVariant,
                  },
                  {
                    label: "Pengeluaran",
                    value: formatRp(ringkasan.keuangan.totalPengeluaran),
                    valueCls: "text-brand",
                    icon: <TrendingDown className="h-3.5 w-3.5" strokeWidth={1.9} />,
                    watermark: "receipt" as WatermarkVariant,
                  },
                  {
                    label: "Pendapatan Bersih",
                    value: formatRp(ringkasan.keuangan.pendapatanBersih),
                    valueCls:
                      ringkasan.keuangan.pendapatanBersih >= 0 ? "text-emerald-600" : "text-brand",
                    icon: <CircleDollarSign className="h-3.5 w-3.5" strokeWidth={1.9} />,
                    watermark: "done" as WatermarkVariant,
                  },
                  {
                    label: "Pendapatan Kotor",
                    value: formatRp(ringkasan.keuangan.pendapatanKotor),
                    valueCls: "text-blue-600",
                    icon: <Wallet className="h-3.5 w-3.5" strokeWidth={1.9} />,
                    watermark: "wallet" as WatermarkVariant,
                  },
                ].map((item, idx) => (
                  <MotionCard key={item.label} index={idx}>
                    <div className="dash-card-interactive h-full rounded-xl border border-slate-200/80 bg-slate-50/55 p-3.5 hover:bg-white">
                      <CardWatermark
                        variant={item.watermark}
                        className="dash-watermark pointer-events-none absolute -bottom-2.5 -right-2.5 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                      />
                      <div className="relative z-10">
                        <div className="flex items-center gap-2">
                          <span className="dash-card-icon flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-2xs">
                            {item.icon}
                          </span>
                          <span className="truncate text-xs font-medium text-slate-500">
                            {item.label}
                          </span>
                        </div>
                        <div
                          className={`mt-2.5 font-heading text-lg font-extrabold tracking-tight tabular-nums ${item.valueCls}`}
                        >
                          {item.value}
                        </div>
                      </div>
                    </div>
                  </MotionCard>
                ))}
              </div>

              {/* 1 Grafik Utama */}
              <div className="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS.penjualan }} />
                      Penjualan
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS.pendapatan }} />
                      Uang Masuk
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS.pengeluaran }} />
                      Biaya
                    </span>
                  </div>

                  <SlidingSegmentedControl
                    layoutId="dash-series-pill"
                    variant="white"
                    options={SERIES_CHIPS}
                    value={seriesMode}
                    onChange={setSeriesMode}
                  />
                </div>

                <AnalyticsAreaChart
                  data={ringkasan.chart}
                  xKey="label"
                  series={activeSeries}
                  height={240}
                  emptyText="Belum ada data penjualan pada periode ini."
                />
              </div>
            </>
          )}
        </section>
      </MotionSection>

      {/* BLOK 3: KARTU TERPISAH — RINCIAN KEUANGAN & TRANSAKSI (2 KOLOM LEGA) */}
      {!loadingRingkasan && (
        <MotionSection delay={0.24}>
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
              <SlidingSegmentedControl
                layoutId="dash-detail-tab"
                variant="white"
                options={DETAIL_TABS}
                value={detailTab}
                onChange={setDetailTab}
              />

              <Link
                href="/dashboard/laporan/penjualan"
                className="group inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <span>Lihat laporan lengkap</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="p-5">
              <AnimatePresence mode="wait">
                {detailTab === "keuangan" ? (
                  <motion.div
                    key="keuangan"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2"
                  >
                    {/* Kolom Kiri: Pendapatan */}
                    <div className="flex flex-col justify-between rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="font-heading text-sm font-bold text-slate-900">Pendapatan</span>
                          <span className="text-[11px] text-slate-400">Semua uang masuk</span>
                        </div>
                        <div className="divide-y divide-slate-200/60">
                          {[
                            ["TR Lunas Langsung", ringkasan.keuangan.lunasLangsung],
                            ["TR Pengambilan/Pelunasan", ringkasan.keuangan.pelunasan],
                            ["TR DP (Down Payment)", ringkasan.keuangan.dp],
                            ["TR Top Up Deposit", ringkasan.keuangan.topUpDeposit],
                            ["Pendapatan Transaksi", ringkasan.keuangan.pendapatanTransaksi],
                          ].map(([lbl, val]) => (
                            <div
                              key={String(lbl)}
                              className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5"
                            >
                              <span className="text-slate-500">{lbl}</span>
                              <span className="font-semibold tabular-nums text-slate-900">{formatRp(val)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="mt-3 flex justify-between gap-3 border-t border-slate-200/80 px-2 pt-3 text-sm font-bold text-blue-600">
                        <span>Total Pendapatan Kotor</span>
                        <span className="tabular-nums">{formatRp(ringkasan.keuangan.pendapatanKotor)}</span>
                      </div>
                    </div>

                    {/* Kolom Kanan: Piutang Penjualan + Pengeluaran & Hasil Bersih */}
                    <div className="space-y-4">
                      <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                        <div className="mb-2 font-heading text-sm font-bold text-slate-900">Piutang Penjualan</div>
                        <div className="divide-y divide-slate-200/60">
                          {[
                            ["TR Belum Lunas", ringkasan.keuangan.piutangBelumLunas],
                            ["TR Tagihan (Piutang)", ringkasan.keuangan.piutangTagihan],
                          ].map(([lbl, val]) => (
                            <div
                              key={String(lbl)}
                              className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2"
                            >
                              <span className="text-slate-500">{lbl}</span>
                              <span className="font-semibold tabular-nums text-slate-900">{formatRp(val)}</span>
                            </div>
                          ))}
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="inline-flex items-center gap-1.5 text-slate-500">
                              <span>TR Deposit</span>
                              <InfoTooltip text="Dibayar dengan saldo deposit; uangnya sudah dihitung saat top up." />
                            </span>
                            <span className="font-semibold tabular-nums text-slate-900">
                              {formatRp(ringkasan.keuangan.piutangDeposit)}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2.5 flex justify-between gap-3 border-t border-slate-200/80 px-2 pt-2.5 font-bold text-amber-600">
                          <span>Pendapatan yang akan didapat</span>
                          <span className="tabular-nums">{formatRp(ringkasan.keuangan.akanDidapat)}</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                        <div className="mb-2 font-heading text-sm font-bold text-slate-900">
                          Pengeluaran &amp; Hasil Bersih
                        </div>
                        <div className="divide-y divide-slate-200/60">
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="text-slate-500">Pengeluaran</span>
                            <span className="font-semibold tabular-nums text-slate-900">
                              {formatRp(ringkasan.keuangan.pengeluaran)}
                            </span>
                          </div>
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="inline-flex items-center gap-1.5 text-slate-500">
                              <span>Pembatalan Transaksi</span>
                              <InfoTooltip text="Uang yang sudah dibayar pada transaksi yang dibatalkan." />
                            </span>
                            <span className="font-semibold tabular-nums text-slate-900">
                              {formatRp(ringkasan.keuangan.pembatalan)}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2.5 space-y-1.5 border-t border-slate-200/80 px-2 pt-2.5 font-bold">
                          <div className="flex justify-between gap-3 text-brand">
                            <span>Total Pengeluaran</span>
                            <span className="tabular-nums">{formatRp(ringkasan.keuangan.totalPengeluaran)}</span>
                          </div>
                          <div
                            className={`flex justify-between gap-3 text-sm ${
                              ringkasan.keuangan.pendapatanBersih >= 0 ? "text-emerald-600" : "text-brand"
                            }`}
                          >
                            <span>Pendapatan Bersih</span>
                            <span className="tabular-nums">{formatRp(ringkasan.keuangan.pendapatanBersih)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="transaksi"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2"
                  >
                    {/* Kolom Kiri: Info Transaksi */}
                    <div className="flex flex-col justify-between rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                      <div>
                        <div className="mb-2 font-heading text-sm font-bold text-slate-900">Info Transaksi</div>
                        <div className="divide-y divide-slate-200/60">
                          {[
                            ["TR Reguler", ringkasan.transaksi.reguler],
                            ["TR Lunas Dibatalkan", ringkasan.transaksi.lunasDibatalkan],
                            ["TR Tidak Lunas", ringkasan.transaksi.tidakLunas],
                            ["TR DP (Down Payment)", ringkasan.transaksi.dp],
                            ["TR Deposit Satuan", ringkasan.transaksi.depositSatuan],
                            ["TR Deposit Nominal", ringkasan.transaksi.depositNominal],
                          ].map(([lbl, val]) => (
                            <div
                              key={String(lbl)}
                              className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2"
                            >
                              <span className="text-slate-500">{lbl}</span>
                              <span className="font-semibold tabular-nums text-slate-900">
                                {formatNumber(val)} Transaksi
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="mt-3 flex justify-between gap-3 border-t border-slate-200/80 px-2 pt-3 text-sm font-bold text-blue-600">
                        <span>Total Transaksi</span>
                        <span className="tabular-nums">{formatNumber(ringkasan.transaksi.total)} Transaksi</span>
                      </div>
                    </div>

                    {/* Kolom Kanan: Deposit + Konsumen */}
                    <div className="space-y-4">
                      <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                        <div className="mb-2 font-heading text-sm font-bold text-slate-900">Deposit</div>
                        <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2 font-bold">
                          <span className="text-slate-600">Total Top Up Deposit</span>
                          <span className="tabular-nums text-slate-900">
                            {formatNumber(ringkasan.transaksi.topUpDeposit)} Transaksi
                          </span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                        <div className="mb-2 font-heading text-sm font-bold text-slate-900">Konsumen</div>
                        <div className="divide-y divide-slate-200/60">
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="text-slate-500">TR Konsumen Baru</span>
                            <span className="font-semibold tabular-nums text-emerald-600">
                              {formatNumber(ringkasan.transaksi.konsumenBaru)} Konsumen
                            </span>
                          </div>
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="text-slate-500">TR Konsumen Lama</span>
                            <span className="font-semibold tabular-nums text-blue-600">
                              {formatNumber(ringkasan.transaksi.konsumenLama)} Konsumen
                            </span>
                          </div>
                        </div>
                        <div className="mt-3 px-2">
                          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pctBaru}%` }}
                              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                              className="h-full bg-emerald-500"
                            />
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pctLama}%` }}
                              transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                              className="h-full bg-blue-600"
                            />
                          </div>
                          <div className="mt-2 text-slate-500">
                            {totalKonsumen > 0
                              ? `${pctLama}% transaksi berasal dari pelanggan langganan.`
                              : "Belum ada data konsumen pada periode ini."}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>
        </MotionSection>
      )}
    </div>
  );
}
