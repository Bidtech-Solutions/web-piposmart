"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  CalendarDays,
  ChevronRight,
  CreditCard,
  Info,
  PieChart,
  Receipt,
  RefreshCw,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import AnalyticsBarChart from "@/components/dashboard/charts/AnalyticsBarChart";
import AnalyticsDonutChart, { type DonutSlice } from "@/components/dashboard/charts/AnalyticsDonutChart";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import ExportMenuButton from "@/components/dashboard/charts/ExportMenuButton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import {
  MotionCard,
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import { CardWatermark } from "@/components/dashboard/LaundryWatermark";
import PaymentMethodLogo from "@/components/dashboard/PaymentMethodLogo";
import {
  clampDateRangeMax2Years,
  dashFetch,
  formatDateID,
  formatNumber,
  formatRp,
  getTodayYmd,
  getTwoYearsAgoYmd,
  pickNumber,
  pickString,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/dashboard/client";
import FinanceDetailDrawer, { type FinanceDetailTarget } from "@/components/dashboard/reports/FinanceDetailDrawer";
import type { ExportReportPayload } from "@/lib/dashboard/report-export";
import { CHART_COLORS, DONUT_PALETTE, formatShortDate } from "@/lib/dashboard/report-utils";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

const PERIOD_PRESETS = [
  { id: "today", label: "Hari Ini" },
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "year", label: "Tahun Ini" },
  { id: "custom", label: "Rentang Tanggal" },
] as const;

type PlTab = "harian" | "metode" | "kategori";

const PL_TABS = [
  { id: "harian", label: "Ringkasan Harian" },
  { id: "metode", label: "Metode Pembayaran" },
  { id: "kategori", label: "Kategori Pengeluaran" },
] as const;

export default function ProfitLossReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  // Default Hari Ini selaras mobile laporan laba & rugi
  const initialRange = rangeFromPreset("today");
  const [preset, setPreset] = useState<DatePreset>("today");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [tab, setTab] = useState<PlTab>("harian");
  const [nonce, setNonce] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [plRaw, setPlRaw] = useState<Record<string, unknown> | null>(null);
  const [detail, setDetail] = useState<FinanceDetailTarget | null>(null);
  const closeDetail = useCallback(() => setDetail(null), []);

  useEffect(() => {
    let alive = true;
    const qs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const pl = await dashFetch<Record<string, unknown>>(`finance/report-profit-loss?${qs}`);
        if (!alive) return;
        setPlRaw(pl);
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
    // Prioritaskan key asli Go API (total_income, total_expense, laba_rugi, total_transaksi, total_omset)
    const totalPendapatan = pickNumber(sum, ["total_income", "total_pendapatan", "pendapatan", "income"]);
    const totalPengeluaran = pickNumber(sum, ["total_expense", "total_pengeluaran", "pengeluaran", "expense"]);
    const labaBersih =
      sum.laba_rugi !== undefined
        ? pickNumber(sum, ["laba_rugi"])
        : sum.laba_bersih !== undefined
          ? pickNumber(sum, ["laba_bersih", "net_profit"])
          : totalPendapatan - totalPengeluaran;
    const totalTransaksi = pickNumber(sum, ["total_transaksi", "total_order"]);
    const totalOmset = pickNumber(sum, ["total_omset", "omset"]);
    const totalTopUp = pickNumber(sum, ["total_deposit_topup"]);
    const marginPct =
      totalPendapatan > 0 ? Number(((labaBersih / totalPendapatan) * 100).toFixed(1)) : 0;

    const metodeRawList = Array.isArray(plRaw?.metode_pembayaran)
      ? (plRaw.metode_pembayaran as Record<string, unknown>[])
      : [];
    const metodeList = metodeRawList
      .map((m, idx) => ({
        nama: pickString(m, ["nama", "metode_nama", "metode"], `Metode ${idx + 1}`),
        nominal: pickNumber(m, ["nominal", "total", "total_masuk"]),
        // Pembayaran nota dan top up deposit dipisah, karena bisa memakai metode yang sama (mis. QRIS).
        sumber: pickString(m, ["sumber"], "transaksi") === "deposit" ? ("deposit" as const) : ("transaksi" as const),
      }))
      .sort((a, b) => b.nominal - a.nominal);

    // Go API menggunakan detail_pengeluaran; fallback kategori_pengeluaran / detail-expense
    const katRawList = Array.isArray(plRaw?.detail_pengeluaran)
      ? (plRaw.detail_pengeluaran as Record<string, unknown>[])
      : Array.isArray(plRaw?.kategori_pengeluaran)
        ? (plRaw.kategori_pengeluaran as Record<string, unknown>[])
        : [];
    const kategoriList = katRawList
      .map((k, idx) => ({
        id: pickString(k, ["id", "id_kategori", "kategori_id"], `kat-${idx}`),
        nama: pickString(k, ["nama", "nama_kategori", "kategori", "category_name"], `Kategori ${idx + 1}`),
        total: pickNumber(k, ["nominal", "total", "total_biaya", "total_nominal"]),
      }))
      .sort((a, b) => b.total - a.total);

    // Go API menggunakan detail_pendapatan ({ date, income, expense, laba_rugi }); fallback harian
    const harianRaw = Array.isArray(plRaw?.detail_pendapatan)
      ? (plRaw.detail_pendapatan as Record<string, unknown>[])
      : Array.isArray(plRaw?.harian)
        ? (plRaw.harian as Record<string, unknown>[])
        : [];
    const harianList = harianRaw.map((h, idx) => {
      const rawDate = pickString(h, ["date", "tanggal", "label"], `P${idx + 1}`).split("T")[0];
      const pemasukan = pickNumber(h, ["income", "pemasukan", "pendapatan"]);
      const pengeluaran = pickNumber(h, ["expense", "pengeluaran", "total_biaya"]);
      const laba =
        h.laba_rugi !== undefined
          ? pickNumber(h, ["laba_rugi"])
          : h.laba_bersih !== undefined
            ? pickNumber(h, ["laba_bersih"])
            : pemasukan - pengeluaran;
      return {
        tanggal: rawDate,
        shortDate: formatShortDate(rawDate),
        pemasukan,
        pengeluaran,
        laba,
      };
    });

    const chartChrono = [...harianList].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    const tableNewest = [...harianList].sort((a, b) => b.tanggal.localeCompare(a.tanggal));

    const totalMetode = metodeList.reduce((acc, m) => acc + m.nominal, 0);
    const totalKat = kategoriList.reduce((acc, k) => acc + k.total, 0);

    return {
      totalPendapatan,
      totalPengeluaran,
      labaBersih,
      totalTransaksi,
      totalOmset,
      totalTopUp,
      marginPct,
      metodeList,
      kategoriList,
      chartChrono,
      tableNewest,
      totalMetode,
      totalKat,
    };
  }, [plRaw]);

  const periodeLabel = useMemo(() => {
    if (startDate === endDate) return formatDateID(startDate);
    return `${formatDateID(startDate)} – ${formatDateID(endDate)}`;
  }, [startDate, endDate]);

  // Selaras laba_rugi_export_data.dart mobile
  const exportPayload: ExportReportPayload = useMemo(() => {
    const summary = [
      { label: "Pendapatan", value: formatRp(parsed.totalPendapatan) },
      { label: "Pengeluaran", value: formatRp(parsed.totalPengeluaran) },
      { label: "Total Transaksi", value: `${formatNumber(parsed.totalTransaksi)} transaksi` },
    ];
    const conclusion = {
      title: "Kesimpulan",
      label: "Laba atau Rugi Bersih",
      value: formatRp(parsed.labaBersih),
      marginLabel: "Margin Laba",
      marginValue: `${parsed.marginPct.toFixed(1)}%`,
    };

    if (tab === "metode") {
      return {
        filename: `piposmart-laba-rugi-metode-${startDate}_${endDate}`,
        title: "Laporan Laba & Rugi",
        outletName: activeOutlet?.name,
        periodLabel: periodeLabel,
        filterLabel: "Metode Pembayaran",
        tableTitle: "Metode Pembayaran",
        tableSubtitle: "Total penerimaan uang masuk berdasarkan metode pembayaran.",
        summary,
        conclusion,
        leftAlignedColumns: [0],
        headers: ["Metode", "Nominal"],
        rows: parsed.metodeList.map((m) => [m.nama, formatRp(m.nominal)]),
      };
    }

    if (tab === "kategori") {
      return {
        filename: `piposmart-laba-rugi-kategori-${startDate}_${endDate}`,
        title: "Laporan Laba & Rugi",
        outletName: activeOutlet?.name,
        periodLabel: periodeLabel,
        filterLabel: "Kategori Pengeluaran",
        tableTitle: "Kategori Pengeluaran",
        tableSubtitle: "Distribusi biaya operasional per kategori pengeluaran.",
        summary,
        conclusion,
        leftAlignedColumns: [0],
        headers: ["Kategori", "Nominal"],
        rows: parsed.kategoriList.map((k) => [k.nama, formatRp(k.total)]),
      };
    }

    return {
      filename: `piposmart-laba-rugi-harian-${startDate}_${endDate}`,
      title: "Laporan Laba & Rugi",
      outletName: activeOutlet?.name,
      periodLabel: periodeLabel,
      filterLabel: "Ringkasan Harian",
      tableTitle: "Ringkasan Laba Rugi Harian",
      tableSubtitle: "Rekap pendapatan, pengeluaran, dan laba rugi per tanggal.",
      summary,
      conclusion,
      leftAlignedColumns: [0],
      headers: ["Tanggal", "Pendapatan", "Pengeluaran", "Laba/Rugi"],
      rows: parsed.tableNewest.map((h) => [
        formatDateID(h.tanggal),
        formatRp(h.pemasukan),
        formatRp(h.pengeluaran),
        formatRp(h.laba),
      ]),
    };
  }, [activeOutlet?.name, endDate, parsed, periodeLabel, startDate, tab]);

  const hasilDonutSlices: DonutSlice[] = useMemo(() => {
    const out: DonutSlice[] = [];
    if (parsed.labaBersih > 0) {
      out.push({ name: "Laba Bersih", value: parsed.labaBersih, color: CHART_COLORS.pendapatan });
    }
    if (parsed.totalPengeluaran > 0) {
      out.push({ name: "Pengeluaran", value: parsed.totalPengeluaran, color: CHART_COLORS.pengeluaran });
    }
    return out;
  }, [parsed.labaBersih, parsed.totalPengeluaran]);

  const metodeDonutSlices: DonutSlice[] = useMemo(
    () =>
      parsed.metodeList
        .filter((m) => m.nominal > 0)
        .map((m, idx) => ({
          name: m.sumber === "deposit" ? `${m.nama} (Top Up)` : m.nama,
          value: m.nominal,
          color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
        })),
    [parsed.metodeList],
  );

  const kategoriDonutSlices: DonutSlice[] = useMemo(
    () =>
      parsed.kategoriList
        .filter((k) => k.total > 0)
        .map((k, idx) => ({
          name: k.nama,
          value: k.total,
          color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
        })),
    [parsed.kategoriList],
  );

  const handlePresetChange = (next: DatePreset) => {
    setPreset(next);
    if (next !== "custom") {
      const r = rangeFromPreset(next);
      setStartDate(r.startDate);
      setEndDate(r.endDate);
    }
  };

  const isLaba = parsed.labaBersih >= 0;

  const openDay = (tanggal: string) =>
    setDetail({ kind: "income", title: "Semua Metode", startDate: tanggal, endDate: tanggal });

  return (
    <div className="space-y-5">
      {/* Header Clean */}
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
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
          >
            <RefreshCw className={`h-3.5 w-3.5 transition-transform duration-300 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Bar Periode Simpel */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <SlidingSegmentedControl
            layoutId="pl-period-preset"
            variant="brand"
            options={PERIOD_PRESETS}
            value={preset}
            onChange={handlePresetChange}
          />
          {preset === "custom" && (
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white h-9 px-2.5 text-xs shadow-2xs">
              <input
                type="date"
                value={startDate}
                min={getTwoYearsAgoYmd()}
                max={getTodayYmd()}
                onChange={(e) => {
                  const clamped = clampDateRangeMax2Years(e.target.value, endDate, "start");
                  setStartDate(clamped.startDate);
                  setEndDate(clamped.endDate);
                }}
                aria-label="Tanggal mulai"
                className="bg-transparent font-semibold text-slate-800 outline-none"
              />
              <span className="text-slate-400">–</span>
              <input
                type="date"
                value={endDate}
                min={getTwoYearsAgoYmd()}
                max={getTodayYmd()}
                onChange={(e) => {
                  const clamped = clampDateRangeMax2Years(startDate, e.target.value, "end");
                  setStartDate(clamped.startDate);
                  setEndDate(clamped.endDate);
                }}
                aria-label="Tanggal akhir"
                className="bg-transparent font-semibold text-slate-800 outline-none"
              />
            </div>
          )}
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200/85 bg-white h-9 px-3 text-xs font-bold text-slate-700 ${CARD_SHADOW_CLS}`}
        >
          <CalendarDays className="h-3.5 w-3.5 text-brand" />
          <span>{periodeLabel}</span>
        </span>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={4} withChart withTable />
      ) : (
        <>
          {/* Hero Laba/Rugi Bersih (ramping lg:col-span-4) + 2-Row Companion Grid Proporsional */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <MotionCard index={0} className="lg:col-span-4">
              <div
                className={`relative h-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#be123c] via-[#d91c2b] to-[#b91c1c] p-4 text-white ${CARD_SHADOW_CLS}`}
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-black/10 blur-2xl" />
                <CardWatermark
                  variant="profit"
                  className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 select-none text-white opacity-[0.14]"
                />

                <div className="relative z-10 flex h-full flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-bold text-white/95">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                          <Scale className="h-3.5 w-3.5" />
                        </span>
                        <span>Laba atau Rugi Bersih</span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold backdrop-blur-xs ${
                          isLaba ? "bg-emerald-400/25 text-white" : "bg-black/25 text-white"
                        }`}
                      >
                        {isLaba ? "Laba" : "Rugi"}
                      </span>
                    </div>

                    <div className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight tabular-nums">
                      {formatRp(parsed.labaBersih)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <TrendingUp className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-white/75">Margin Laba</div>
                        <div className="font-heading text-xs font-extrabold tabular-nums">
                          {parsed.marginPct.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <Receipt className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-white/75">Total Transaksi</div>
                        <div className="font-heading text-xs font-extrabold tabular-nums">
                          {formatNumber(parsed.totalTransaksi)} nota
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </MotionCard>

            {/* Kanan: 2-row proporsional konsisten */}
            <div className="grid grid-cols-2 gap-3.5 lg:col-span-8">
              <MotionCard index={1} className="col-span-2">
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] items-center justify-between gap-4 overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="wallet"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-18 w-18 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <Wallet className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-500">Total Pendapatan</div>
                      <div className="mt-0.5 font-heading text-lg font-extrabold tracking-tight tabular-nums text-emerald-600">
                        {formatRp(parsed.totalPendapatan)}
                      </div>
                    </div>
                  </div>
                  <div className="relative z-10 shrink-0 text-right">
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                      {parsed.metodeList.length} metode bayar
                    </span>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={2}>
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="receipt"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <TrendingDown className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {parsed.kategoriList.length} kategori
                    </span>
                  </div>
                  <div className="relative z-10 mt-2.5">
                    <div className="text-xs font-semibold text-slate-500">Total Pengeluaran</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-brand">
                      {formatRp(parsed.totalPengeluaran)}
                    </div>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={3}>
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="sales"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <BarChart3 className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {parsed.tableNewest.length} hari
                    </span>
                  </div>
                  <div className="relative z-10 mt-3">
                    <div className="text-xs font-semibold text-slate-500">
                      {parsed.totalOmset > 0 ? "Total Penjualan (Omset)" : "Rasio Biaya"}
                    </div>
                    <div className="mt-1 font-heading text-lg font-extrabold tracking-tight tabular-nums text-slate-900">
                      {parsed.totalOmset > 0
                        ? formatRp(parsed.totalOmset)
                        : parsed.totalPendapatan > 0
                          ? `${((parsed.totalPengeluaran / parsed.totalPendapatan) * 100).toFixed(1)}%`
                          : "0.0%"}
                    </div>
                  </div>
                </div>
              </MotionCard>
            </div>
          </section>

          {/* Tab Switcher Mobile: Ringkasan Harian | Metode Pembayaran | Kategori Pengeluaran */}
          <MotionSection delay={0.08}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SlidingSegmentedControl
                layoutId="profit-loss-tab"
                variant="white"
                options={PL_TABS}
                value={tab}
                onChange={setTab}
              />
              <span className="text-xs font-semibold text-slate-400">
                Export mengikuti tab aktif
              </span>
            </div>
          </MotionSection>

          {/* Konten Tab dengan Card Terpisah Ber-Icon */}
          <AnimatePresence mode="wait">
            {tab === "harian" && (
              <motion.div
                key="harian"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div
                    className={`rounded-2xl border border-slate-200/85 bg-white p-5 lg:col-span-7 ${CARD_SHADOW_CLS}`}
                  >
                    <div className="mb-3 flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <BarChart3 className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="font-heading text-sm font-extrabold text-slate-900">
                          Pendapatan vs Pengeluaran Harian
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500">
                          Perbandingan arus kas masuk dan biaya keluar harian
                        </p>
                      </div>
                    </div>
                    <AnalyticsBarChart
                      data={
                        parsed.chartChrono.length > 0
                          ? parsed.chartChrono.map((h) => ({
                              label: h.shortDate,
                              pemasukan: h.pemasukan,
                              pengeluaran: h.pengeluaran,
                            }))
                          : [
                              { label: "Pendapatan", pemasukan: parsed.totalPendapatan, pengeluaran: 0 },
                              { label: "Pengeluaran", pemasukan: 0, pengeluaran: parsed.totalPengeluaran },
                            ]
                      }
                      xKey="label"
                      height={230}
                      series={[
                        { key: "pemasukan", label: "Pendapatan", color: CHART_COLORS.pendapatan },
                        { key: "pengeluaran", label: "Pengeluaran", color: CHART_COLORS.pengeluaran },
                      ]}
                    />
                  </div>

                  <div
                    className={`rounded-2xl border border-slate-200/85 bg-white p-5 lg:col-span-5 ${CARD_SHADOW_CLS}`}
                  >
                    <div className="mb-3 flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <PieChart className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="font-heading text-sm font-extrabold text-slate-900">
                          Porsi Laba &amp; Pengeluaran
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500">
                          Komposisi hasil bersih terhadap biaya
                        </p>
                      </div>
                    </div>

                    <AnalyticsDonutChart
                      centerLabel="Hasil"
                      showLegend={false}
                      slices={hasilDonutSlices}
                    />

                    <div className="mt-3 space-y-2 text-xs">
                      {[
                        {
                          label: isLaba ? "Laba Bersih" : "Rugi Bersih",
                          value: parsed.labaBersih,
                          color: isLaba ? CHART_COLORS.pendapatan : CHART_COLORS.pengeluaran,
                          pct: Math.max(0, parsed.marginPct),
                        },
                        {
                          label: "Total Pengeluaran",
                          value: parsed.totalPengeluaran,
                          color: CHART_COLORS.pengeluaran,
                          pct:
                            parsed.totalPendapatan > 0
                              ? Math.min(100, Number(((parsed.totalPengeluaran / parsed.totalPendapatan) * 100).toFixed(1)))
                              : 0,
                        },
                      ].map((row) => (
                        <div key={row.label} className="rounded-xl bg-slate-50/75 px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
                              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: row.color }} />
                              {row.label}
                            </span>
                            <span className="font-bold tabular-nums text-slate-900">
                              {formatRp(row.value)}{" "}
                              <span className="text-[11px] font-semibold text-slate-400">
                                ({row.pct.toFixed(1)}%)
                              </span>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tabel Ringkasan Harian */}
                <section
                  className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <CalendarDays className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="font-heading text-sm font-extrabold text-slate-900">
                          Ringkasan Laba Rugi Harian
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500">
                          {parsed.tableNewest.length} hari tercatat · klik tanggal untuk rincian uang masuk
                        </p>
                      </div>
                    </div>
                  </div>

                  {parsed.tableNewest.length === 0 ? (
                    <div className="py-10 text-center text-xs font-medium text-slate-400">
                      Belum ada rincian harian pada periode ini.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                          <tr>
                            <th className="px-5 py-3 font-bold">Tanggal</th>
                            <th className="px-5 py-3 font-bold">Pendapatan</th>
                            <th className="px-5 py-3 font-bold">Pengeluaran</th>
                            <th className="px-5 py-3 font-bold">Laba / Rugi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 tabular-nums">
                          {parsed.tableNewest.map((h, idx) => (
                            <tr
                              key={`${h.tanggal}-${idx}`}
                              onClick={() => openDay(h.tanggal)}
                              className="dash-row-hover cursor-pointer"
                            >
                              <td className="px-5 py-3">
                                <button type="button" className="cursor-pointer font-semibold text-slate-800">
                                  {formatDateID(h.tanggal)}
                                </button>
                              </td>
                              <td className="px-5 py-3 font-semibold text-emerald-600">
                                {formatRp(h.pemasukan)}
                              </td>
                              <td className="px-5 py-3 font-semibold text-brand">
                                {formatRp(h.pengeluaran)}
                              </td>
                              <td
                                className={`px-5 py-3 font-extrabold ${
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
                </section>
              </motion.div>
            )}

            {tab === "metode" && (
              <motion.div
                key="metode"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 gap-4 lg:grid-cols-12"
              >
                <div
                  className={`rounded-2xl border border-slate-200/85 bg-white p-5 lg:col-span-5 ${CARD_SHADOW_CLS}`}
                >
                  <div className="mb-3 flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <PieChart className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-extrabold text-slate-900">
                        Komposisi Metode Pembayaran
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        Proporsi uang masuk tiap metode bayar
                      </p>
                    </div>
                  </div>
                  <AnalyticsDonutChart
                    centerLabel="Masuk"
                    showLegend={false}
                    slices={metodeDonutSlices}
                  />
                </div>

                <div
                  className={`rounded-2xl border border-slate-200/85 bg-white p-5 lg:col-span-7 ${CARD_SHADOW_CLS}`}
                >
                  <div className="mb-4 flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <CreditCard className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-extrabold text-slate-900">
                        Rincian Metode Pembayaran
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        Total {formatRp(parsed.totalMetode)} · klik metode untuk rincian
                      </p>
                    </div>
                  </div>

                  {parsed.metodeList.length === 0 ? (
                    <div className="py-10 text-center text-xs font-medium text-slate-400">
                      Belum ada rincian metode pembayaran pada periode ini.
                    </div>
                  ) : (
                    <div className="space-y-4 text-xs">
                      {(
                        [
                          ["transaksi", "Pembayaran Transaksi"],
                          ["deposit", "Top Up Deposit"],
                        ] as const
                      ).map(([sumber, title]) => (
                        <div key={sumber} className="space-y-2.5">
                          <h3 className="font-bold text-slate-500">{title}</h3>
                          {!parsed.metodeList.some((m) => m.sumber === sumber) && (
                            <p className="font-medium text-slate-400">Belum ada pembayaran pada periode ini.</p>
                          )}
                          {parsed.metodeList.map((m, idx) => {
                            if (m.sumber !== sumber) return null;
                            const pct =
                              parsed.totalMetode > 0
                                ? Number(((m.nominal / parsed.totalMetode) * 100).toFixed(1))
                                : 0;
                            const color = DONUT_PALETTE[idx % DONUT_PALETTE.length];
                            return (
                              <button
                                key={`${m.nama}-${idx}`}
                                type="button"
                                onClick={() =>
                                  setDetail({ kind: "income", title: m.nama, startDate, endDate, metodeNama: m.nama, sumber })
                                }
                                className="dash-row-hover block w-full cursor-pointer rounded-xl border border-slate-200/75 bg-slate-50/45 px-4 py-3 text-left"
                              >
                                <span className="flex items-center justify-between gap-3">
                                  <span className="inline-flex items-center gap-2.5 font-bold text-slate-800">
                                    <PaymentMethodLogo name={m.nama} size="md" />
                                    <span>{m.nama}</span>
                                  </span>
                                  <span className="inline-flex items-center gap-1.5 font-extrabold tabular-nums text-slate-900">
                                    {formatRp(m.nominal)}
                                    <span className="text-[11px] font-semibold text-slate-400">({pct.toFixed(1)}%)</span>
                                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                                  </span>
                                </span>
                                <span className="mt-2 block h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75">
                                  <span
                                    className="block h-full rounded-full"
                                    style={{ width: `${Math.max(2, pct)}%`, backgroundColor: color }}
                                  />
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ))}
                      <p className="flex items-start gap-2 rounded-xl bg-rose-50/70 p-3 font-medium leading-relaxed text-slate-700">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>
                          Hanya pembayaran yang sudah diterima yang dihitung; piutang belum masuk. Pendapatan{" "}
                          {formatRp(parsed.totalPendapatan)} sudah termasuk top up deposit {formatRp(parsed.totalTopUp)};
                          pemakaian saldo deposit tidak dihitung lagi.
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {tab === "kategori" && (
              <motion.div
                key="kategori"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 gap-4 lg:grid-cols-12"
              >
                <div
                  className={`rounded-2xl border border-slate-200/85 bg-white p-5 lg:col-span-5 ${CARD_SHADOW_CLS}`}
                >
                  <div className="mb-3 flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <PieChart className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-extrabold text-slate-900">
                        Distribusi Pengeluaran
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        Proporsi biaya operasional per kategori
                      </p>
                    </div>
                  </div>
                  <AnalyticsDonutChart
                    centerLabel="Biaya"
                    showLegend={false}
                    slices={kategoriDonutSlices}
                  />
                </div>

                <div
                  className={`rounded-2xl border border-slate-200/85 bg-white p-5 lg:col-span-7 ${CARD_SHADOW_CLS}`}
                >
                  <div className="mb-4 flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <TrendingDown className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-extrabold text-slate-900">
                        Rincian Kategori Pengeluaran
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        Total {formatRp(parsed.totalKat)} dari {parsed.kategoriList.length} kategori · klik untuk rincian
                      </p>
                    </div>
                  </div>

                  {parsed.kategoriList.length === 0 ? (
                    <div className="py-10 text-center text-xs font-medium text-slate-400">
                      Belum ada rincian kategori pengeluaran pada periode ini.
                    </div>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      {parsed.kategoriList.map((k, idx) => {
                        const pct =
                          parsed.totalKat > 0
                            ? Number(((k.total / parsed.totalKat) * 100).toFixed(1))
                            : 0;
                        const color = DONUT_PALETTE[idx % DONUT_PALETTE.length];
                        return (
                          <button
                            key={`${k.id}-${idx}`}
                            type="button"
                            onClick={() => setDetail({ kind: "expense", title: k.nama, startDate, endDate, kategoriId: k.id })}
                            className="dash-row-hover rounded-xl border border-slate-200/75 bg-slate-50/45 px-4 py-3 block w-full cursor-pointer text-left"
                          >
                            <span className="flex items-center justify-between gap-3">
                              <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: color }}
                                />
                                {k.nama}
                              </span>
                              <span className="font-extrabold tabular-nums text-brand">
                                {formatRp(k.total)}{" "}
                                <span className="ml-1 text-[11px] font-semibold text-slate-400">
                                  ({pct.toFixed(1)}%)
                                </span>
                              </span>
                            </span>
                            <span className="mt-2 block h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75">
                              <span
                                className="block h-full rounded-full"
                                style={{ width: `${Math.max(2, pct)}%`, backgroundColor: color }}
                              />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
      <FinanceDetailDrawer target={detail} onClose={closeDetail} />
    </div>
  );
}
