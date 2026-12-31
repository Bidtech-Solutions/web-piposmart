"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  ChevronRight,
  ImageOff,
  PieChart,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Tag,
  TrendingDown,
  TrendingUp,
  User,
  Wallet,
  X,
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
import { CardWatermark, type WatermarkVariant } from "@/components/dashboard/LaundryWatermark";
import {
  clampDateRangeMax2Years,
  dashFetch,
  extractList,
  formatDateID,
  formatDateTimeID,
  formatNumber,
  formatRp,
  getTodayYmd,
  getTwoYearsAgoYmd,
  pickNumber,
  pickString,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/dashboard/client";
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

type ExpenseCategoryItem = {
  id: string;
  name: string;
  total: number;
  color: string;
};

type ExpenseDetailItem = {
  id: string;
  nama: string;
  keterangan: string;
  jumlah: number;
  kategoriId: string;
  kategoriNama: string;
  tanggal: string;
  penginput: string;
  bukti: string[];
};

function parseExpenseDetailRow(row: Record<string, unknown>, idx: number): ExpenseDetailItem {
  const ket = pickString(row, ["keterangan", "pg_keterangan"], "");
  const nama = ket || pickString(row, ["nama", "pg_nama"], "Pengeluaran");
  const rawActor = pickString(row, ["user_update_nama", "lr_actor_name", "actor_name"], "System").trim();
  const penginput =
    !rawActor || rawActor.toLowerCase() === "system" ? "Sistem" : rawActor;

  const buktiRaw = row.bukti ?? row.pg_bukti;
  const bukti = Array.isArray(buktiRaw)
    ? buktiRaw.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : typeof buktiRaw === "string" && buktiRaw.trim()
      ? [buktiRaw.trim()]
      : [];

  return {
    id: pickString(row, ["id", "pg_id"], `exp-${idx}`),
    nama,
    keterangan: ket,
    jumlah: pickNumber(row, ["total", "jumlah", "pg_total"]),
    kategoriId: pickString(row, ["kategori_id", "id_kategori", "pg_kategori"], ""),
    kategoriNama: pickString(row, ["kategori_nama", "nama_kategori", "kp_nama"], "Umum"),
    tanggal: pickString(row, ["tanggal", "pg_tanggal", "created_at"], ""),
    penginput,
    bukti,
  };
}

export default function ExpenseReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  // Default Hari Ini selaras laporan_pengeluaran_screen.dart mobile
  const initialRange = rangeFromPreset("today");
  const [preset, setPreset] = useState<DatePreset>("today");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);

  const [selectedKategoriId, setSelectedKategoriId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [activeDetail, setActiveDetail] = useState<ExpenseDetailItem | null>(null);
  const [nonce, setNonce] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [analisaRaw, setAnalisaRaw] = useState<Record<string, unknown> | null>(null);
  const [categoriesRaw, setCategoriesRaw] = useState<unknown>(null);
  const [detailsRaw, setDetailsRaw] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    let alive = true;
    const baseQs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;
    const detailQs = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
      page: "1",
      limit: "100",
    });
    if (selectedKategoriId) detailQs.set("kategori_id", selectedKategoriId);

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [analisa, cat, detail] = await Promise.all([
          dashFetch<Record<string, unknown>>(`finance/report-expense?${baseQs}&limit=90`),
          dashFetch<unknown>(`finance/report-expense/category?${baseQs}`).catch(() => null),
          dashFetch<Record<string, unknown>>(`finance/report-expense/detail?${detailQs.toString()}`).catch(() => null),
        ]);
        if (!alive) return;
        setAnalisaRaw(analisa);
        setCategoriesRaw(cat);
        setDetailsRaw(detail);
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Gagal memuat laporan pengeluaran.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, selectedKategoriId, nonce]);

  useEffect(() => {
    if (!activeDetail) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveDetail(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeDetail]);

  const parsed = useMemo(() => {
    const sum = ((analisaRaw?.summary ?? {}) as Record<string, unknown>);
    const rawList = Array.isArray(analisaRaw?.list)
      ? (analisaRaw.list as Record<string, unknown>[])
      : extractList<Record<string, unknown>>(analisaRaw);

    const totalExpense = pickNumber(sum, ["total_expense", "total_pengeluaran"]);
    const totalTransaksi = pickNumber(sum, ["total_transaksi", "jumlah_transaksi"]);
    const kategoriTerbesar = pickString(sum, ["kategori_terbesar"], "—");
    const nominalKategoriTerbesar = pickNumber(sum, ["nominal_kategori_terbesar"]);
    const hariDenganData = pickNumber(analisaRaw, ["total"]) || rawList.length;

    // Grafik kronologis kiri (terlama) -> kanan (terbaru)
    const chartRows = [...rawList]
      .reverse()
      .map((r, idx) => ({
        label: formatShortDate(pickString(r, ["tanggal", "date"], `#${idx + 1}`)),
        total: pickNumber(r, ["total", "total_pengeluaran"]),
      }));

    // Kategori pengeluaran: membaca nama_kategori & total_nominal (persis ExpenseByCategory mobile)
    const catList: ExpenseCategoryItem[] = extractList<Record<string, unknown>>(categoriesRaw)
      .map((c, idx) => ({
        id: pickString(c, ["id_kategori", "kategori_id", "id"], `cat-${idx}`),
        name: pickString(c, ["nama_kategori", "kategori_nama", "kategori", "nama"], "Tanpa kategori"),
        total: pickNumber(c, ["total_nominal", "total_pengeluaran", "total"]),
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
      }))
      .filter((c) => c.total > 0);

    const donutSlices: DonutSlice[] = catList.map((c) => ({
      name: c.name,
      value: c.total,
      color: c.color,
    }));

    const detailRows = extractList<Record<string, unknown>>(detailsRaw).map(parseExpenseDetailRow);
    const totalDetailCount = pickNumber(detailsRaw, ["total"]) || detailRows.length;

    return {
      totalExpense,
      totalTransaksi,
      kategoriTerbesar,
      nominalKategoriTerbesar,
      hariDenganData,
      avgPerTrx: totalTransaksi > 0 ? totalExpense / totalTransaksi : 0,
      chartRows,
      categories: catList,
      donutSlices,
      detailRows,
      totalDetailCount,
    };
  }, [analisaRaw, categoriesRaw, detailsRaw]);

  const filteredDetails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return parsed.detailRows;
    return parsed.detailRows.filter(
      (d) =>
        d.nama.toLowerCase().includes(q) ||
        d.kategoriNama.toLowerCase().includes(q) ||
        d.penginput.toLowerCase().includes(q),
    );
  }, [parsed.detailRows, searchQuery]);

  const selectedKategoriName = useMemo(() => {
    if (!selectedKategoriId) return "";
    return parsed.categories.find((c) => c.id === selectedKategoriId)?.name ?? "";
  }, [parsed.categories, selectedKategoriId]);

  const periodRangeLabel = useMemo(
    () => (startDate === endDate ? formatDateID(startDate) : `${formatDateID(startDate)} - ${formatDateID(endDate)}`),
    [startDate, endDate],
  );

  // Susun dokumen Export Laporan Pengeluaran 100% sesuai laporan_pengeluaran_screen.dart mobile
  const buildMobileExpenseExportPayload = useCallback(
    (allDetails: ExpenseDetailItem[]): ExportReportPayload => ({
      filename: `piposmart-laporan-pengeluaran-${startDate}_${endDate}`,
      title: "Laporan Pengeluaran",
      outletName: activeOutlet?.name,
      periodLabel: periodRangeLabel,
      filterLabel: selectedKategoriName
        ? `Kategori: ${selectedKategoriName}`
        : preset === "custom"
          ? "Periode Kustom"
          : "Periode Default",
      summary: [
        { label: "Total Pengeluaran", value: formatRp(parsed.totalExpense) },
        { label: "Total Transaksi", value: `${formatNumber(parsed.totalTransaksi)} transaksi` },
        { label: "Hari Dengan Data", value: `${formatNumber(parsed.hariDenganData)} hari` },
      ],
      tableTitle: "Detail Pengeluaran Operasional",
      tableSubtitle: "Rincian seluruh transaksi pengeluaran operasional.",
      leftAlignedColumns: [1, 2],
      headers: ["Tanggal", "Nama Pengeluaran", "Kategori", "Diinput Oleh", "Nominal"],
      rows: allDetails.map((item) => [
        item.tanggal ? formatDateID(item.tanggal) : "—",
        item.nama,
        item.kategoriNama,
        item.penginput,
        formatRp(item.jumlah),
      ]),
    }),
    [
      activeOutlet?.name,
      endDate,
      parsed.hariDenganData,
      parsed.totalExpense,
      parsed.totalTransaksi,
      periodRangeLabel,
      preset,
      selectedKategoriName,
      startDate,
    ],
  );

  const baseExportPayload = useMemo(
    () => buildMobileExpenseExportPayload(parsed.detailRows),
    [buildMobileExpenseExportPayload, parsed.detailRows],
  );

  // Tarik semua halaman /finance/report-expense/detail saat export (persis fetchAllExpenseDetails mobile)
  const prepareExpenseExportPayload = useCallback(async (): Promise<ExportReportPayload> => {
    const allItems: ExpenseDetailItem[] = [];
    const maxPages = 50;
    for (let page = 1; page <= maxPages; page++) {
      const qs = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        page: String(page),
        limit: "100",
      });
      if (selectedKategoriId) qs.set("kategori_id", selectedKategoriId);

      const res = await dashFetch<Record<string, unknown>>(
        `finance/report-expense/detail?${qs.toString()}`,
      ).catch(() => null);
      if (!res) break;

      const list = extractList<Record<string, unknown>>(res);
      list.forEach((row, idx) => allItems.push(parseExpenseDetailRow(row, allItems.length + idx)));
      const total = Number(res.total ?? 0) || 0;
      if (list.length === 0 || list.length < 100 || (total > 0 && allItems.length >= total)) {
        break;
      }
    }
    return buildMobileExpenseExportPayload(allItems);
  }, [buildMobileExpenseExportPayload, endDate, selectedKategoriId, startDate]);

  const hasActiveFilter = Boolean(selectedKategoriId || preset !== "today" || searchQuery.trim());

  function resetFilters() {
    const r = rangeFromPreset("today");
    setPreset("today");
    setStartDate(r.startDate);
    setEndDate(r.endDate);
    setSelectedKategoriId("");
    setSearchQuery("");
  }

  const visibleCategories = showAllCategories ? parsed.categories : parsed.categories.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header Clean */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Laporan Pengeluaran
          </h1>
          {reportSwitcher}
        </div>

        <div className="flex items-center gap-2">
          <ExportMenuButton
            payload={baseExportPayload}
            preparePayload={prepareExpenseExportPayload}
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

      {/* Bar Filter Simpel (Default Hari Ini + Minggu Ini, Bulan Ini, Tahun Ini, Rentang Tanggal) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <SlidingSegmentedControl
              layoutId="expense-period-pill"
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
            {selectedKategoriName && (
              <button
                type="button"
                onClick={() => setSelectedKategoriId("")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-brand/30 bg-[#fef0f0] px-3 py-1 text-xs font-bold text-brand transition hover:bg-rose-100"
              >
                <span>Kategori: {selectedKategoriName}</span>
                <X className="h-3 w-3" />
              </button>
            )}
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
            <span className="font-bold text-slate-600">Rentang (maks. 2 tahun):</span>
            <input
              type="date"
              aria-label="Tanggal mulai"
              value={startDate}
              min={getTwoYearsAgoYmd()}
              max={getTodayYmd()}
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
              value={endDate}
              min={getTwoYearsAgoYmd()}
              max={getTodayYmd()}
              onChange={(e) => {
                const clamped = clampDateRangeMax2Years(startDate, e.target.value, "end");
                setStartDate(clamped.startDate);
                setEndDate(clamped.endDate);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-brand focus:bg-white"
            />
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
          {/* BLOK 1: HERO CARD MERAH TOTAL PENGELUARAN (RAMPING & PADAT lg:col-span-4) + 3 CARD METRIK BERIKON */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <MotionCard index={0} className="lg:col-span-4">
              <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#D91E3C] to-[#A3162D] p-4 text-white shadow-[0_12px_28px_-10px_rgba(201,28,57,0.45)]">
                <Receipt
                  className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 text-white/12"
                  strokeWidth={1.6}
                />
                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/18">
                        <ShoppingBag className="h-3.5 w-3.5 text-white" />
                      </span>
                      Total Pengeluaran
                    </span>
                    <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                      {formatNumber(parsed.totalTransaksi)} Transaksi
                    </span>
                  </div>
                </div>
                <div className="relative z-10 flex flex-1 items-center py-2 font-heading text-3xl font-extrabold tracking-tight tabular-nums text-white">
                  {formatRp(parsed.totalExpense)}
                </div>
                <div className="relative z-10 grid grid-cols-2 gap-3 border-t border-white/20 pt-2.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/16">
                      <Receipt className="h-3.5 w-3.5 text-white" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-white/75">Transaksi</div>
                      <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                        {formatNumber(parsed.totalTransaksi)} nota
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/16">
                      <TrendingUp className="h-3.5 w-3.5 text-white" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-white/75">Rata-rata / transaksi</div>
                      <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                        {formatRp(parsed.avgPerTrx)}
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
                    variant="receipt"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-18 w-18 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <Tag className="h-5 w-5" strokeWidth={2.1} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-500">Kategori Terbesar</div>
                      <div className="mt-0.5 truncate font-heading text-lg font-extrabold tracking-tight text-slate-900">
                        {parsed.kategoriTerbesar || "Tanpa kategori"}
                      </div>
                    </div>
                  </div>
                  <div className="relative z-10 shrink-0 text-right">
                    <div className="font-heading text-lg font-extrabold tabular-nums text-brand">
                      {parsed.nominalKategoriTerbesar > 0
                        ? formatRp(parsed.nominalKategoriTerbesar)
                        : "Rp 0"}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {parsed.totalExpense > 0 && parsed.nominalKategoriTerbesar > 0
                        ? `${Math.round((parsed.nominalKategoriTerbesar / parsed.totalExpense) * 100)}% dari total`
                        : "Belum ada data"}
                    </div>
                  </div>
                </div>
              </MotionCard>

              {[
                {
                  key: "cat-count",
                  label: "Jumlah Kategori",
                  value: `${formatNumber(parsed.categories.length)} kategori`,
                  sub: "Kategori tercatat",
                  icon: <Wallet className="h-4.5 w-4.5" strokeWidth={2.1} />,
                  iconWrap: "bg-amber-50 text-amber-600",
                  wm: "layers" as WatermarkVariant,
                },
                {
                  key: "days",
                  label: "Hari Dengan Data",
                  value: `${formatNumber(parsed.hariDenganData)} hari`,
                  sub: "Hari tercatat",
                  icon: <CalendarDays className="h-4.5 w-4.5" strokeWidth={2.1} />,
                  iconWrap: "bg-blue-50 text-blue-600",
                  wm: "calendar" as WatermarkVariant,
                },
              ].map((m, idx) => (
                <MotionCard key={m.key} index={idx + 2}>
                  <div className={`dash-card-interactive relative flex h-full min-h-[78px] items-center gap-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 ${CARD_SHADOW_CLS}`}>
                    <CardWatermark
                      variant={m.wm}
                      className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                    />
                    <span className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${m.iconWrap}`}>
                      {m.icon}
                    </span>
                    <div className="relative z-10 min-w-0">
                      <div className="text-xs font-bold text-slate-500">{m.label}</div>
                      <div className="mt-0.5 truncate font-heading text-lg font-extrabold tracking-tight tabular-nums text-slate-900">
                        {m.value}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500">{m.sub}</div>
                    </div>
                  </div>
                </MotionCard>
              ))}
            </div>
          </section>

          {/* BLOK 2: TREN PENGELUARAN + DISTRIBUSI PENGELUARAN (DONUT + LEGENDA MOBILE) */}
          <MotionSection delay={0.08}>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-7 ${CARD_SHADOW_CLS}`}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                    <TrendingDown className="h-4.5 w-4.5" strokeWidth={2.1} />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Tren Pengeluaran
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Rekap pengeluaran harian pada periode terpilih
                    </p>
                  </div>
                </div>
                <AnalyticsAreaChart
                  data={parsed.chartRows}
                  xKey="label"
                  height={250}
                  series={[{ key: "total", label: "Pengeluaran", color: CHART_COLORS.pengeluaran }]}
                  emptyText="Belum ada data pengeluaran pada periode ini."
                />
              </div>

              {/* Card Distribusi Pengeluaran (selaras distribusi_pengeluaran_card.dart mobile) */}
              <div className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5 ${CARD_SHADOW_CLS}`}>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <PieChart className="h-4.5 w-4.5" strokeWidth={2.1} />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-extrabold text-slate-900">
                        Distribusi Pengeluaran
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        Klik kategori untuk filter riwayat
                      </p>
                    </div>
                  </div>
                </div>

                {parsed.categories.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center py-10 text-xs font-medium text-slate-400">
                    Belum ada distribusi kategori pada periode ini.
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
                      {visibleCategories.map((cat) => {
                        const pct =
                          parsed.totalExpense > 0
                            ? Math.round((cat.total / parsed.totalExpense) * 100)
                            : 0;
                        const active = selectedKategoriId === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() =>
                              setSelectedKategoriId((prev) => (prev === cat.id ? "" : cat.id))
                            }
                            className={`w-full cursor-pointer rounded-xl px-2.5 py-2 text-left transition ${
                              active ? "bg-[#fef0f0]" : "hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: cat.color }}
                                />
                                <span className="truncate font-semibold text-slate-800">{cat.name}</span>
                              </span>
                              <span className="shrink-0 text-right tabular-nums">
                                <span className="font-extrabold text-slate-900">{formatRp(cat.total)}</span>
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
                                  backgroundColor: cat.color,
                                }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    {parsed.categories.length > 3 && (
                      <button
                        type="button"
                        onClick={() => setShowAllCategories((v) => !v)}
                        className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-center text-xs font-bold text-slate-700 transition hover:border-brand/40 hover:text-brand"
                      >
                        {showAllCategories ? "Tutup" : "Lihat Semua"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </MotionSection>

          {/* BLOK 3: CARD RIWAYAT PENGELUARAN (5 KOLOM MOBILE + KLIK BUKA DRAWER DETAIL) */}
          <MotionSection delay={0.14}>
            <section className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                    <Receipt className="h-4.5 w-4.5" strokeWidth={2.1} />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Riwayat Pengeluaran
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Menampilkan {formatNumber(filteredDetails.length)} dari {formatNumber(parsed.totalDetailCount)} transaksi · Klik baris untuk lihat detail
                    </p>
                  </div>
                </div>

                <div className="relative min-w-[220px] sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama / kategori / penginput..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 h-9 pl-8 pr-3 text-xs font-medium text-slate-900 outline-none focus:border-brand focus:bg-white"
                  />
                </div>
              </div>

              {filteredDetails.length === 0 ? (
                <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-10 text-center">
                  <div className="font-heading text-sm font-extrabold text-slate-800">
                    Belum ada data pengeluaran
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-500">
                    Belum ada data yang dapat ditampilkan
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-bold">Tanggal</th>
                        <th className="px-4 py-3 font-bold">Nama Pengeluaran</th>
                        <th className="px-4 py-3 font-bold">Kategori</th>
                        <th className="px-4 py-3 font-bold">Diinput Oleh</th>
                        <th className="px-4 py-3 font-bold">Nominal</th>
                        <th className="w-8 px-2 py-3" aria-hidden="true" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {filteredDetails.map((item) => (
                        <tr
                          key={item.id}
                          onClick={() => setActiveDetail(item)}
                          className="dash-row-hover cursor-pointer"
                        >
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-600">
                            {item.tanggal ? formatDateTimeID(item.tanggal) : "—"}
                          </td>
                          <td className="max-w-[260px] truncate px-4 py-3 font-bold text-slate-900">
                            {item.nama}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                              {item.kategoriNama}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-600">
                            {item.penginput}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-extrabold text-brand">
                            -{formatRp(item.jumlah)}
                          </td>
                          <td className="px-2 py-3 text-slate-400">
                            <ChevronRight className="h-4 w-4" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </MotionSection>
        </>
      )}

      {/* Drawer Detail Pengeluaran (selaras PengeluaranDetailPage mobile) */}
      <AnimatePresence>
        {activeDetail && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Detail Pengeluaran"
          >
            <motion.button
              type="button"
              aria-label="Tutup detail pengeluaran"
              onClick={() => setActiveDetail(null)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 cursor-pointer bg-slate-900/40 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-brand">
                    <Receipt className="h-4 w-4" />
                  </span>
                  <h3 className="font-heading text-base font-extrabold text-slate-900">
                    Detail Pengeluaran
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDetail(null)}
                  aria-label="Tutup"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="dash-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
                {/* Kartu Hero Merah (persis PengeluaranDetailPage mobile) */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#D91E3C] to-[#A3162D] p-5 text-white shadow-md">
                  <Receipt className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 text-white/12" />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85">
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Jumlah Pengeluaran
                      </span>
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                        {activeDetail.kategoriNama || "Umum"}
                      </span>
                    </div>
                    <div className="mt-3 font-heading text-3xl font-extrabold tracking-tight tabular-nums">
                      -{formatRp(activeDetail.jumlah)}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-white/95">
                      {activeDetail.nama || "-"}
                    </div>
                    <div className="mt-3 flex items-center gap-1.5 border-t border-white/20 pt-2.5 text-[11px] text-white/80">
                      <CalendarDays className="h-3.5 w-3.5" />
                      <span>{activeDetail.tanggal ? formatDateTimeID(activeDetail.tanggal) : "-"}</span>
                    </div>
                  </div>
                </div>

                {/* Kartu Rincian Pengeluaran (persis PengeluaranDetailPage mobile) */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                  <div className="mb-2 font-heading text-xs font-extrabold text-slate-900">
                    Rincian Pengeluaran
                  </div>
                  <div className="divide-y divide-slate-100">
                    <div className="flex justify-between gap-3 py-2.5">
                      <span className="font-medium text-slate-500">No Ref</span>
                      <span className="font-mono font-bold text-slate-900">
                        {activeDetail.id.slice(0, 12).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <span className="font-medium text-slate-500">Nama Pengeluaran</span>
                      <span className="text-right font-bold text-slate-900">
                        {activeDetail.nama || "-"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <span className="font-medium text-slate-500">Tanggal dan Waktu</span>
                      <span className="font-bold text-slate-900">
                        {activeDetail.tanggal ? formatDateTimeID(activeDetail.tanggal) : "-"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <span className="font-medium text-slate-500">Kategori</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-800">
                        {activeDetail.kategoriNama || "Umum"}
                      </span>
                    </div>
                    {activeDetail.keterangan &&
                      activeDetail.keterangan.trim() !== activeDetail.nama.trim() && (
                        <div className="flex justify-between gap-3 py-2.5">
                          <span className="font-medium text-slate-500">Keterangan</span>
                          <span className="text-right font-bold text-slate-900">
                            {activeDetail.keterangan}
                          </span>
                        </div>
                      )}
                    <div className="flex justify-between gap-3 py-2.5">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                        <User className="h-3.5 w-3.5" />
                        Diinput Oleh
                      </span>
                      <span className="font-bold text-slate-900">{activeDetail.penginput}</span>
                    </div>
                  </div>
                </div>

                {/* Kartu Foto Pengeluaran (persis PengeluaranDetailPage mobile) */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                  <div className="mb-3 font-heading text-xs font-extrabold text-slate-900">
                    Foto Pengeluaran
                  </div>
                  {activeDetail.bukti.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 py-6 text-center text-slate-400">
                      <ImageOff className="mb-1.5 h-5 w-5" />
                      <span className="text-[11px] font-semibold">Belum ada foto bukti</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      {activeDetail.bukti.map((src, i) => {
                        const url = /^https?:\/\//i.test(src) ? src : "";
                        return url ? (
                          <a
                            key={`${src}-${i}`}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:border-brand"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`Foto pengeluaran ${i + 1}`}
                              className="h-32 w-full object-cover"
                            />
                          </a>
                        ) : (
                          <div
                            key={`${src}-${i}`}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] font-medium text-slate-500"
                          >
                            Lampiran tersimpan di aplikasi ({src.split("/").pop()})
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end border-t border-slate-200 bg-slate-50/60 px-5 py-3">
                <button
                  type="button"
                  onClick={() => setActiveDetail(null)}
                  className="cursor-pointer rounded-lg bg-brand px-4 py-1.5 text-xs font-bold text-white transition hover:opacity-90"
                >
                  Tutup
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
