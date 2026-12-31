"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Info,
  PieChart,
  RefreshCw,
  RotateCcw,
  TrendingUp,
  Wallet,
} from "lucide-react";

import AnalyticsAreaChart from "@/components/dashboard/charts/AnalyticsAreaChart";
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
  extractList,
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

const BULAN_SHORT = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"];

type IncomeBreakdownItem = {
  nama: string;
  nominal: number;
  info: boolean;
};

type DailyIncomeItem = {
  tanggal: string;
  totalHarian: number;
  breakdown: IncomeBreakdownItem[];
};

type MethodOption = { id: string; nama: string };

function parseDayCalendar(ymd: string): { month: string; day: string; weekdayYear: string } {
  const clean = ymd.split("T")[0];
  const parts = clean.split("-").map(Number);
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    const weekday = dt.toLocaleDateString("id-ID", { weekday: "long" });
    return {
      month: BULAN_SHORT[parts[1] - 1] ?? "",
      day: String(parts[2]).padStart(2, "0"),
      weekdayYear: `${weekday}, ${parts[0]}`,
    };
  }
  return { month: "", day: "—", weekdayYear: ymd };
}

function parseDailyIncomeList(raw: unknown): DailyIncomeItem[] {
  const list = extractList<Record<string, unknown>>(raw);
  return list.map((row) => {
    const rawBr = Array.isArray(row.breakdown) ? (row.breakdown as Record<string, unknown>[]) : [];
    return {
      tanggal: pickString(row, ["tanggal", "date"], "").split("T")[0],
      totalHarian: pickNumber(row, ["total_harian", "total"]),
      breakdown: rawBr.map((b) => ({
        nama: pickString(b, ["nama", "metode_nama", "metode"], "Lainnya"),
        nominal: pickNumber(b, ["nominal", "total"]),
        info: Boolean(b.info),
      })),
    };
  });
}

function MetodeFilterPopover({
  value,
  options,
  onChange,
}: {
  value: string;
  options: MethodOption[];
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const activeLabel = value
    ? options.find((o) => o.nama === value || o.id === value)?.nama ?? value
    : "Semua Metode";

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border h-9 px-3 text-xs font-semibold transition ${
          open || value
            ? "border-brand/45 bg-white text-slate-900 shadow-2xs ring-2 ring-brand/10"
            : "border-slate-200/90 bg-white text-slate-700 shadow-2xs hover:border-slate-300"
        }`}
      >
        <span className="font-medium text-slate-400">Metode:</span>
        <span className="max-w-[140px] truncate">{activeLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180 text-brand" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-full z-40 mt-1.5 max-h-60 w-52 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
          >
            <button
              type="button"
              role="option"
              aria-selected={!value}
              onClick={() => {
                setOpen(false);
                onChange("");
              }}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs ${
                !value
                  ? "bg-[#fef0f0] font-bold text-brand"
                  : "font-semibold text-slate-700 hover:bg-rose-50/60"
              }`}
            >
              <span>Semua Metode</span>
              {!value && <Check className="h-3.5 w-3.5 text-brand" />}
            </button>
            {options.map((opt) => {
              const active = value === opt.nama;
              return (
                <button
                  key={`${opt.id}-${opt.nama}`}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setOpen(false);
                    onChange(opt.nama);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs ${
                    active
                      ? "bg-[#fef0f0] font-bold text-brand"
                      : "font-semibold text-slate-700 hover:bg-rose-50/60"
                  }`}
                >
                  <span className="truncate">{opt.nama}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function IncomeReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  // Default Hari Ini selaras laporan_pendapatan_screen.dart mobile
  const initialRange = rangeFromPreset("today");
  const [preset, setPreset] = useState<DatePreset>("today");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [metodeFilter, setMetodeFilter] = useState("");
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});
  const [detail, setDetail] = useState<FinanceDetailTarget | null>(null);
  const closeDetail = useCallback(() => setDetail(null), []);
  const [nonce, setNonce] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportRaw, setReportRaw] = useState<Record<string, unknown> | null>(null);
  const [methodsRaw, setMethodsRaw] = useState<unknown>(null);

  useEffect(() => {
    let alive = true;
    const baseQs = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
      page: "1",
      limit: "90",
    });
    if (metodeFilter) baseQs.set("metode_pembayaran_id", metodeFilter);
    const methodsQs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [rep, methods] = await Promise.all([
          dashFetch<Record<string, unknown>>(`finance/report-income?${baseQs.toString()}`),
          dashFetch<unknown>(`finance/report-income/methods?${methodsQs}`).catch(() => null),
        ]);
        if (!alive) return;
        setReportRaw(rep);
        setMethodsRaw(methods);
        const list = parseDailyIncomeList(rep?.list ?? rep);
        // Buka otomatis hari pertama supaya langsung terlihat rincian metodenya
        if (list.length > 0) {
          setExpandedDates({ [list[0].tanggal]: true });
        } else {
          setExpandedDates({});
        }
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Gagal memuat laporan pendapatan.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, metodeFilter, nonce]);

  const methodOptions: MethodOption[] = useMemo(() => {
    const list = extractList<Record<string, unknown>>(methodsRaw);
    const seen = new Set<string>();
    const out: MethodOption[] = [];
    for (const m of list) {
      const nama = pickString(m, ["nama", "metode_nama", "metode"], "");
      const id = pickString(m, ["id", "mp_id"], nama);
      if (nama && !seen.has(nama)) {
        seen.add(nama);
        out.push({ id, nama });
      }
    }
    return out;
  }, [methodsRaw]);

  const parsed = useMemo(() => {
    const hdr = ((reportRaw?.header ?? reportRaw ?? {}) as Record<string, unknown>);
    const dailyList = parseDailyIncomeList(reportRaw?.list ?? reportRaw);
    const totalIncome = pickNumber(hdr, ["total_income", "total_pendapatan"]);
    const totalDays = pickNumber(reportRaw, ["total"]) || dailyList.length;

    // Agregasi per metode pembayaran (kecuali info: true pemakaian deposit)
    const methodTotals = new Map<string, number>();
    for (const day of dailyList) {
      for (const b of day.breakdown) {
        if (b.info) continue;
        methodTotals.set(b.nama, (methodTotals.get(b.nama) ?? 0) + b.nominal);
      }
    }
    const methodBreakdown = Array.from(methodTotals.entries())
      .map(([nama, nominal], idx) => ({
        nama,
        nominal,
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
      }))
      .sort((a, b) => b.nominal - a.nominal);

    const donutSlices: DonutSlice[] = methodBreakdown
      .filter((m) => m.nominal > 0)
      .map((m) => ({
        name: m.nama,
        value: m.nominal,
        color: m.color,
      }));

    // Grafik kronologis kiri (terlama) -> kanan (terbaru)
    const chartRows = [...dailyList].reverse().map((d) => ({
      label: formatShortDate(d.tanggal),
      pendapatan: d.totalHarian,
    }));

    return {
      totalIncome,
      totalDays,
      avgDaily: totalDays > 0 ? totalIncome / totalDays : 0,
      dailyList,
      methodBreakdown,
      topMethod: methodBreakdown[0] ?? null,
      donutSlices,
      chartRows,
    };
  }, [reportRaw]);

  const todayYmd = rangeFromPreset("today").startDate;
  const periodRangeLabel = useMemo(
    () => (startDate === endDate ? formatDateID(startDate) : `${formatDateID(startDate)} - ${formatDateID(endDate)}`),
    [startDate, endDate],
  );

  // Susun Export PDF & Excel 100% sesuai laporan_pendapatan_screen.dart mobile
  const buildMobileIncomeExportPayload = useCallback(
    (allDays: DailyIncomeItem[], totalIncomeVal: number, totalDaysVal: number): ExportReportPayload => {
      const filterText = metodeFilter || "Semua Metode";
      const rows: (string | number)[][] = [];
      for (const report of allDays) {
        const dateText = report.tanggal ? formatDateID(report.tanggal) : "—";
        if (report.breakdown.length === 0) {
          rows.push([dateText, "-", formatRp(0), formatRp(report.totalHarian)]);
        } else {
          report.breakdown.forEach((b, idx) => {
            rows.push([
              dateText,
              b.info ? `${b.nama} (info, tidak dihitung)` : b.nama,
              formatRp(b.nominal),
              formatRp(idx === 0 ? report.totalHarian : b.nominal),
            ]);
          });
        }
      }

      return {
        filename: `piposmart-laporan-pendapatan-${startDate}_${endDate}`,
        title: "Laporan Pendapatan",
        outletName: activeOutlet?.name,
        periodLabel: periodRangeLabel,
        filterLabel: filterText,
        summary: [
          { label: "Total Pendapatan", value: formatRp(totalIncomeVal) },
          { label: "Hari Dengan Data", value: `${formatNumber(totalDaysVal)} hari` },
          {
            label: "Rata-rata Harian",
            value: formatRp(totalDaysVal > 0 ? totalIncomeVal / totalDaysVal : 0),
          },
        ],
        tableTitle: "Detail Uang Masuk",
        tableSubtitle: "Breakdown harian dan metode pembayaran yang tampil di aplikasi.",
        leftAlignedColumns: [1],
        headers: ["Tanggal", "Metode Pembayaran", "Nominal Metode", "Total Harian"],
        rows,
      };
    },
    [activeOutlet?.name, endDate, metodeFilter, periodRangeLabel, startDate],
  );

  const baseExportPayload = useMemo(
    () => buildMobileIncomeExportPayload(parsed.dailyList, parsed.totalIncome, parsed.totalDays),
    [buildMobileIncomeExportPayload, parsed.dailyList, parsed.totalDays, parsed.totalIncome],
  );

  const prepareIncomeExportPayload = useCallback(async (): Promise<ExportReportPayload> => {
    const allDays: DailyIncomeItem[] = [];
    let totalInc = parsed.totalIncome;
    let totalDaysVal = parsed.totalDays;
    for (let page = 1; page <= 20; page++) {
      const qs = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        page: String(page),
        limit: "100",
      });
      if (metodeFilter) qs.set("metode_pembayaran_id", metodeFilter);
      const res = await dashFetch<Record<string, unknown>>(`finance/report-income?${qs.toString()}`).catch(
        () => null,
      );
      if (!res) break;
      if (page === 1) {
        const hdr = (res.header ?? res) as Record<string, unknown>;
        totalInc = pickNumber(hdr, ["total_income", "total_pendapatan"]);
        totalDaysVal = pickNumber(res, ["total"]) || totalDaysVal;
      }
      const chunk = parseDailyIncomeList(res.list ?? res);
      allDays.push(...chunk);
      if (chunk.length === 0 || !res.has_more) break;
    }
    return buildMobileIncomeExportPayload(
      allDays.length > 0 ? allDays : parsed.dailyList,
      totalInc,
      totalDaysVal || allDays.length,
    );
  }, [
    buildMobileIncomeExportPayload,
    endDate,
    metodeFilter,
    parsed.dailyList,
    parsed.totalDays,
    parsed.totalIncome,
    startDate,
  ]);

  const hasActiveFilter = Boolean(metodeFilter || preset !== "today");

  function resetFilters() {
    const r = rangeFromPreset("today");
    setPreset("today");
    setStartDate(r.startDate);
    setEndDate(r.endDate);
    setMetodeFilter("");
  }

  return (
    <div className="space-y-6">
      {/* Header Clean */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Laporan Pendapatan
          </h1>
          {reportSwitcher}
        </div>

        <div className="flex items-center gap-2">
          <ExportMenuButton
            payload={baseExportPayload}
            preparePayload={prepareIncomeExportPayload}
            disabled={loading}
          />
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

      {/* Bar Filter Simpel */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <SlidingSegmentedControl
              layoutId="income-period-pill"
              variant="brand"
              options={PERIOD_PRESETS}
              value={preset === "7d" || preset === "30d" ? "week" : preset}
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
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200/85 bg-white h-9 px-3 text-xs font-bold text-slate-700 ${CARD_SHADOW_CLS}`}
            >
              <CalendarDays className="h-3.5 w-3.5 text-brand" />
              <span>{periodRangeLabel}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <MetodeFilterPopover
              value={metodeFilter}
              options={methodOptions}
              onChange={setMetodeFilter}
            />
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white h-9 px-2.5 text-xs font-semibold text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-[0.98]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {preset === "custom" && (
          <div className={`inline-flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white min-h-9 px-3.5 py-1 text-xs ${CARD_SHADOW_CLS}`}>
            <span className="font-bold text-slate-600">Rentang Tanggal:</span>
            <input
              type="date"
              aria-label="Tanggal mulai"
              min={getTwoYearsAgoYmd()}
              max={getTodayYmd()}
              value={startDate}
              onChange={(e) => {
                const clamped = clampDateRangeMax2Years(e.target.value, endDate, "start");
                setStartDate(clamped.startDate);
                setEndDate(clamped.endDate);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-brand focus:bg-white"
            />
            <span className="font-semibold text-slate-400">s/d</span>
            <input
              type="date"
              aria-label="Tanggal selesai"
              min={getTwoYearsAgoYmd()}
              max={getTodayYmd()}
              value={endDate}
              onChange={(e) => {
                const clamped = clampDateRangeMax2Years(startDate, e.target.value, "end");
                setStartDate(clamped.startDate);
                setEndDate(clamped.endDate);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-brand focus:bg-white"
            />
            <span className="text-[11px] font-medium text-slate-400">· Maks. 2 tahun</span>
          </div>
        )}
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
          {/* BLOK 1: HERO CARD MERAH TOTAL PENDAPATAN (RAMPING lg:col-span-4, WATERMARK TENGAH KANAN) */}
          <section className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
            <MotionCard index={0} className="lg:col-span-4">
              <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#D91E3C] to-[#A3162D] p-4 text-white shadow-[0_10px_24px_-10px_rgba(201,28,57,0.42)]">
                <Wallet
                  className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 text-white/14"
                  strokeWidth={1.4}
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/18">
                        <Wallet className="h-3.5 w-3.5 text-white" />
                      </span>
                      Total Pendapatan
                    </span>
                    <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                      {formatNumber(parsed.methodBreakdown.length)} Metode
                    </span>
                  </div>
                  <div className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight tabular-nums text-white">
                    {formatRp(parsed.totalIncome)}
                  </div>
                </div>

                <div className="relative z-10 mt-3 grid grid-cols-2 gap-3 border-t border-white/20 pt-2.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/16">
                      <CalendarDays className="h-3.5 w-3.5 text-white" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-white/75">Hari Tercatat</div>
                      <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                        {formatNumber(parsed.totalDays)} hari
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/16">
                      <TrendingUp className="h-3.5 w-3.5 text-white" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-white/75">Rata-rata / hari</div>
                      <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                        {formatRp(parsed.avgDaily)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </MotionCard>

            <div className="grid grid-cols-2 gap-3.5 lg:col-span-8">
              <MotionCard index={1} className="col-span-2">
                <div className={`dash-card-interactive relative flex h-full min-h-[78px] items-center justify-between gap-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 ${CARD_SHADOW_CLS}`}>
                  <CardWatermark
                    variant="wallet"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-18 w-18 select-none text-slate-900 opacity-[0.045]"
                  />
                  <div className="relative z-10 flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <CreditCard className="h-5 w-5" strokeWidth={2.1} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-500">Metode Terbesar</div>
                      <div className="mt-0.5 truncate font-heading text-lg font-extrabold tracking-tight text-slate-900">
                        {parsed.topMethod?.nama || "Belum ada data"}
                      </div>
                    </div>
                  </div>
                  <div className="relative z-10 shrink-0 text-right">
                    <div className="font-heading text-lg font-extrabold tabular-nums text-emerald-600">
                      {formatRp(parsed.topMethod?.nominal ?? 0)}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {parsed.totalIncome > 0 && parsed.topMethod
                        ? `${Math.round((parsed.topMethod.nominal / parsed.totalIncome) * 100)}% dari total`
                        : "Belum ada transaksi"}
                    </div>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={2}>
                <div className={`dash-card-interactive relative flex h-full min-h-[78px] items-center gap-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 ${CARD_SHADOW_CLS}`}>
                  <CardWatermark
                    variant="layers"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.045]"
                  />
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Wallet className="h-4.5 w-4.5" strokeWidth={2.1} />
                  </span>
                  <div className="relative z-10 min-w-0">
                    <div className="text-xs font-bold text-slate-500">Metode Aktif</div>
                    <div className="mt-0.5 truncate font-heading text-lg font-extrabold tabular-nums text-slate-900">
                      {formatNumber(parsed.methodBreakdown.length)} metode
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">Uang masuk tercatat</div>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={3}>
                <div className={`dash-card-interactive relative flex h-full min-h-[78px] items-center gap-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 ${CARD_SHADOW_CLS}`}>
                  <CardWatermark
                    variant="sales"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.045]"
                  />
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <PieChart className="h-4.5 w-4.5" strokeWidth={2.1} />
                  </span>
                  <div className="relative z-10 min-w-0">
                    <div className="text-xs font-bold text-slate-500">Mode Laporan</div>
                    <div className="mt-0.5 truncate font-heading text-base font-extrabold text-slate-900">
                      {metodeFilter || "Semua Metode"}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">Filter aktif</div>
                  </div>
                </div>
              </MotionCard>
            </div>
          </section>

          {/* BLOK 2: TREN PENDAPATAN + KOMPOSISI METODE BAYAR */}
          <MotionSection delay={0.08}>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-7 ${CARD_SHADOW_CLS}`}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <TrendingUp className="h-4.5 w-4.5" strokeWidth={2.1} />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Tren Pendapatan
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Uang masuk harian pada periode terpilih
                    </p>
                  </div>
                </div>
                <AnalyticsAreaChart
                  data={parsed.chartRows}
                  xKey="label"
                  height={250}
                  series={[{ key: "pendapatan", label: "Pendapatan", color: CHART_COLORS.pendapatan }]}
                  emptyText="Belum ada data pendapatan pada periode ini."
                />
              </div>

              <div className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5 ${CARD_SHADOW_CLS}`}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <PieChart className="h-4.5 w-4.5" strokeWidth={2.1} />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Komposisi Metode Bayar
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Klik metode untuk filter laporan
                    </p>
                  </div>
                </div>

                {parsed.methodBreakdown.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center py-10 text-xs font-medium text-slate-400">
                    Belum ada komposisi metode pembayaran.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <AnalyticsDonutChart
                      slices={parsed.donutSlices}
                      centerLabel="Total"
                      height={190}
                      showLegend={false}
                    />
                    <div className="dash-scroll max-h-52 space-y-1 overflow-y-auto pr-1 text-xs">
                      {parsed.methodBreakdown.map((m) => {
                        const pct =
                          parsed.totalIncome > 0
                            ? Math.round((m.nominal / parsed.totalIncome) * 100)
                            : 0;
                        const active = metodeFilter === m.nama;
                        return (
                          <button
                            key={m.nama}
                            type="button"
                            onClick={() => setMetodeFilter((prev) => (prev === m.nama ? "" : m.nama))}
                            className={`w-full cursor-pointer rounded-xl px-2.5 py-2 text-left transition ${
                              active ? "bg-[#fef0f0]" : "hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: m.color }}
                                />
                                <span className="truncate font-semibold text-slate-800">{m.nama}</span>
                              </span>
                              <span className="shrink-0 text-right tabular-nums">
                                <span className="font-extrabold text-slate-900">{formatRp(m.nominal)}</span>
                                <span className="ml-2 inline-block w-9 text-right text-[11px] font-semibold text-slate-500">
                                  {pct}%
                                </span>
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, Math.max(0, pct))}%`,
                                  backgroundColor: m.color,
                                }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </MotionSection>

          {/* BLOK 3: DETAIL UANG MASUK — KARTU HARIAN ALA KOTAK TANGGAL MOBILE (PendapatanDayTile) */}
          <MotionSection delay={0.14} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-base font-extrabold text-slate-900">
                Detail Uang Masuk
              </h2>
              <span className="text-xs font-medium text-slate-500">
                Klik tanggal untuk melihat rincian per metode
              </span>
            </div>

            {parsed.dailyList.length === 0 ? (
              <div className={`rounded-2xl border border-slate-200/80 bg-white p-12 text-center ${CARD_SHADOW_CLS}`}>
                <div className="font-heading text-sm font-extrabold text-slate-800">
                  Belum ada data pendapatan
                </div>
                <div className="mt-1 text-xs font-medium text-slate-500">
                  Coba ubah periode atau filter
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {parsed.dailyList.map((day) => {
                  const isToday = day.tanggal === todayYmd;
                  const cal = parseDayCalendar(day.tanggal);
                  const isOpen = Boolean(expandedDates[day.tanggal]);
                  return (
                    <div
                      key={day.tanggal}
                      className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white ${CARD_SHADOW_CLS}`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDates((prev) => ({ ...prev, [day.tanggal]: !prev[day.tanggal] }))
                        }
                        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50/70"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div
                            className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-xl py-2 ${
                              isToday ? "bg-brand text-white" : "bg-slate-100 text-slate-900"
                            }`}
                          >
                            <span
                              className={`text-[10px] font-extrabold tracking-wider ${
                                isToday ? "text-white/90" : "text-slate-500"
                              }`}
                            >
                              {cal.month}
                            </span>
                            <span className="font-heading text-xl font-black leading-tight tabular-nums">
                              {cal.day}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-heading text-sm font-extrabold text-slate-900">
                              {cal.weekdayYear}
                            </div>
                            <div className="mt-0.5 text-xs font-medium text-slate-500">
                              {isToday
                                ? `Hari ini · ${day.breakdown.length} metode`
                                : `${day.breakdown.length} metode`}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-heading text-base font-extrabold tabular-nums text-brand sm:text-lg">
                            {formatRp(day.totalHarian)}
                          </span>
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-200 ${
                                isOpen ? "rotate-180 text-brand" : ""
                              }`}
                            />
                          </span>
                        </div>
                      </button>

                      {isOpen && (
                        <div className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/45 px-4 py-2 text-xs">
                          {day.breakdown.length === 0 ? (
                            <div className="py-3 text-center text-slate-400">
                              Tidak ada rincian metode pembayaran.
                            </div>
                          ) : (
                            day.breakdown.map((b, idx) => (
                              <button
                                key={`${day.tanggal}-${b.nama}-${idx}`}
                                type="button"
                                onClick={() =>
                                  setDetail({
                                    kind: "income",
                                    title: b.nama,
                                    startDate: day.tanggal,
                                    endDate: day.tanggal,
                                    metodeNama: b.nama,
                                  })
                                }
                                className="dash-row-hover flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left"
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  {b.info ? (
                                    <span className="flex h-10 w-13 shrink-0 items-center justify-center rounded-xl border border-amber-200/80 bg-amber-50 text-amber-600">
                                      <Info className="h-4 w-4" />
                                    </span>
                                  ) : (
                                    <PaymentMethodLogo name={b.nama} size="md" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="truncate font-bold text-slate-800">{b.nama}</div>
                                    {b.info && (
                                      <div className="text-[11px] font-medium text-amber-700">
                                        Info saja, tidak dihitung ke total uang masuk
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-2 tabular-nums">
                                  <span
                                    className={`font-extrabold ${
                                      b.info ? "text-slate-500" : "text-slate-900"
                                    }`}
                                  >
                                    {formatRp(b.nominal)}
                                  </span>
                                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </MotionSection>
        </>
      )}

      <FinanceDetailDrawer target={detail} onClose={closeDetail} />
    </div>
  );
}
