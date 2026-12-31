"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  Layers,
  Lightbulb,
  Package,
  PieChart,
  Receipt,
  RefreshCw,
  Ruler,
  Scale,
  Sparkles,
  Trophy,
} from "lucide-react";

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
import type { ExportReportPayload } from "@/lib/dashboard/report-export";
import { DONUT_PALETTE } from "@/lib/dashboard/report-utils";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

const PERIOD_PRESETS = [
  { id: "today", label: "Hari Ini" },
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "year", label: "Tahun Ini" },
  { id: "custom", label: "Rentang Tanggal" },
] as const;

type ServiceStatusMode = "include" | "exclude" | "batal";

const STATUS_MODES = [
  { id: "include", label: "Semua Include Batal" },
  { id: "exclude", label: "Semua Exclude Batal" },
  { id: "batal", label: "Batal" },
] as const;

type ServiceItem = {
  id: string;
  namaLayanan: string;
  namaKategori: string;
  totalPesanan: number;
  qty: number;
  satuan: string;
  totalQtyText: string;
  totalHarga: number;
};

type QtyMap = {
  kg: number;
  pcs: number;
  m: number;
  koin: number;
};

function formatQtyNum(value: number): string {
  if (!Number.isFinite(value)) return "0";
  if (Math.abs(value - Math.round(value)) < 1e-6) {
    return Math.round(value).toLocaleString("id-ID");
  }
  return Number(value.toFixed(2)).toLocaleString("id-ID");
}

function formatTotalQuantityText(q: QtyMap): string {
  const parts: string[] = [];
  if (q.kg > 0) parts.push(`${formatQtyNum(q.kg)} Kg`);
  if (q.pcs > 0) parts.push(`${formatQtyNum(q.pcs)} Pcs`);
  if (q.m > 0) parts.push(`${formatQtyNum(q.m)} m²`);
  if (q.koin > 0) parts.push(`${formatQtyNum(q.koin)} Koin`);
  return parts.length > 0 ? parts.join(" · ") : "0";
}

function parseServiceList(raw: unknown): ServiceItem[] {
  const arr = extractList<Record<string, unknown>>(raw);
  return arr
    .map((r, idx) => {
      const qty = pickNumber(r, ["qty", "total_qty"]);
      const satuan = pickString(r, ["satuan", "unit"], "");
      const totalQtyText =
        typeof r.total_qty === "string" && r.total_qty.trim()
          ? r.total_qty.trim()
          : satuan
            ? `${formatQtyNum(qty)} ${satuan}`
            : formatQtyNum(qty);
      return {
        id: pickString(r, ["id"], `svc-${idx}`),
        namaLayanan: pickString(r, ["nama_layanan", "layanan", "nama"], `Layanan ${idx + 1}`),
        namaKategori: pickString(r, ["nama_kategori", "kategori", "sub_label"], ""),
        totalPesanan: pickNumber(r, ["total_pesanan", "jumlah_order", "total_order"]),
        qty,
        satuan,
        totalQtyText,
        totalHarga: pickNumber(r, ["total_harga", "total_omset", "omset", "total"]),
      };
    })
    .sort((a, b) => {
      if (b.totalHarga !== a.totalHarga) return b.totalHarga - a.totalHarga;
      return b.totalPesanan - a.totalPesanan;
    });
}

function computeQtyFromItems(items: ServiceItem[]): QtyMap {
  const out: QtyMap = { kg: 0, pcs: 0, m: 0, koin: 0 };
  for (const item of items) {
    const u = item.satuan.toLowerCase();
    if (u.includes("koin") || u.includes("coin")) out.koin += item.qty;
    else if (u.includes("kg") || u.includes("kilo")) out.kg += item.qty;
    else if (u.includes("pc") || u.includes("biji") || u.includes("buah") || u.includes("pasang")) out.pcs += item.qty;
    else if (u === "m" || u.includes("m2") || u.includes("m²") || u.includes("meter") || u.includes("mtr")) out.m += item.qty;
  }
  return out;
}

export default function ServiceReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  // Default Hari Ini & Semua Include Batal selaras transaksi_per_layanan_screen.dart mobile
  const initialRange = rangeFromPreset("today");
  const [preset, setPreset] = useState<DatePreset>("today");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [statusMode, setStatusMode] = useState<ServiceStatusMode>("include");
  const [nonce, setNonce] = useState(0);

  const [raw, setRaw] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const qs = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
      status_order: statusMode,
      page: "1",
      limit: "100",
    });

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await dashFetch<Record<string, unknown>>(`report/services?${qs.toString()}`);
        if (alive) setRaw(res);
      } catch (err) {
        if (alive) {
          setRaw(null);
          setError(err instanceof Error ? err.message : "Gagal memuat ringkasan layanan.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, statusMode, nonce]);

  const parsed = useMemo(() => {
    const hdr = ((raw?.header ?? {}) as Record<string, unknown>);
    const items = parseServiceList(raw?.list ?? raw);
    const totalLayanan =
      pickNumber(hdr, ["total_layanan"]) || pickNumber(raw, ["total_layanan_aktif"]) || items.length;
    const totalPesanan =
      pickNumber(hdr, ["total_pesanan"]) || items.reduce((a, b) => a + b.totalPesanan, 0);
    const totalHarga =
      pickNumber(hdr, ["total_harga"]) ||
      pickNumber(raw, ["total_omset"]) ||
      items.reduce((a, b) => a + b.totalHarga, 0);

    const rawQty = hdr.total_quantity as Record<string, unknown> | undefined;
    const totalQuantity: QtyMap = rawQty
      ? {
          kg: pickNumber(rawQty, ["kg"]),
          pcs: pickNumber(rawQty, ["pcs"]),
          m: pickNumber(rawQty, ["m", "m2"]),
          koin: pickNumber(rawQty, ["koin"]),
        }
      : computeQtyFromItems(items);

    const hasMore = Boolean(raw?.has_more);

    // Insight otomatis selaras _buildInsightText di transaksi_per_layanan_screen.dart
    let insight = "Belum ada transaksi layanan pada periode ini.";
    if (items.length > 0) {
      const topRevenue = items[0];
      const topOrder = items.reduce((best, cur) => (cur.totalPesanan >= best.totalPesanan ? cur : best), items[0]);
      const contribution = totalHarga > 0 ? Math.round((topRevenue.totalHarga / totalHarga) * 100) : 0;
      if (topRevenue.namaLayanan === topOrder.namaLayanan) {
        insight = `Layanan ${topRevenue.namaLayanan} menjadi kontributor utama dengan ${formatNumber(topOrder.totalPesanan)} pesanan dan sekitar ${contribution}% dari total penjualan periode ini.`;
      } else {
        insight = `Penjualan terbesar datang dari ${topRevenue.namaLayanan}, sementara volume pesanan tertinggi ada pada ${topOrder.namaLayanan}. Layanan populer dan layanan bernilai tinggi tidak selalu sama.`;
      }
    }

    return {
      items,
      totalLayanan,
      totalPesanan,
      totalHarga,
      totalQuantity,
      totalQuantityText: formatTotalQuantityText(totalQuantity),
      insight,
      hasMore,
    };
  }, [raw]);

  const periodeLabel = useMemo(() => {
    if (startDate === endDate) return formatDateID(startDate);
    return `${formatDateID(startDate)} – ${formatDateID(endDate)}`;
  }, [startDate, endDate]);

  const statusLabel = STATUS_MODES.find((s) => s.id === statusMode)?.label ?? statusMode;

  const donutSlices: DonutSlice[] = useMemo(() => {
    const top5 = parsed.items.slice(0, 5);
    const restSum = parsed.items.slice(5).reduce((a, b) => a + b.totalHarga, 0);
    const slices: DonutSlice[] = top5
      .filter((item) => item.totalHarga > 0)
      .map((item, idx) => ({
        name: item.namaLayanan,
        value: item.totalHarga,
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
      }));
    if (restSum > 0) {
      slices.push({
        name: "Lainnya",
        value: restSum,
        color: "#94a3b8",
      });
    }
    return slices;
  }, [parsed.items]);

  // Selaras transaksi_per_layanan_export.dart mobile
  const buildExportPayload = useCallback(
    (itemsToExport: ServiceItem[]): ExportReportPayload => {
      const totalHarga = parsed.totalHarga || itemsToExport.reduce((a, b) => a + b.totalHarga, 0);
      return {
        filename: `piposmart-ringkasan-layanan-${startDate}_${endDate}`,
        title: "Transaksi Per Layanan",
        outletName: activeOutlet?.name,
        periodLabel: periodeLabel,
        filterLabel: statusLabel,
        tableTitle: "Tabel Layanan",
        tableSubtitle: "Urut dari kontribusi penjualan terbesar.",
        summary: [
          { label: "Total Penjualan Layanan", value: formatRp(totalHarga) },
          { label: "Total Layanan", value: `${formatNumber(parsed.totalLayanan)} layanan` },
          { label: "Total Pesanan", value: `${formatNumber(parsed.totalPesanan)} pesanan` },
          { label: "Total Quantity", value: parsed.totalQuantityText },
        ],
        leftAlignedColumns: [0, 1],
        headers: ["Layanan", "Kategori", "Pesanan", "Qty", "Harga"],
        rows: itemsToExport.map((item) => [
          item.namaLayanan,
          item.namaKategori || "—",
          formatNumber(item.totalPesanan),
          item.totalQtyText,
          formatRp(item.totalHarga),
        ]),
      };
    },
    [activeOutlet?.name, endDate, parsed, periodeLabel, startDate, statusLabel],
  );

  const exportPayload = useMemo(() => buildExportPayload(parsed.items), [buildExportPayload, parsed.items]);

  const prepareExportPayload = useCallback(async (): Promise<ExportReportPayload> => {
    if (!parsed.hasMore) return buildExportPayload(parsed.items);
    const all: ServiceItem[] = [];
    let page = 1;
    while (page <= 20) {
      const qs = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        status_order: statusMode,
        page: String(page),
        limit: "100",
      });
      const res = await dashFetch<Record<string, unknown>>(`report/services?${qs.toString()}`);
      const batch = parseServiceList(res?.list ?? res);
      if (batch.length === 0) break;
      all.push(...batch);
      if (!res?.has_more || batch.length < 100) break;
      page += 1;
    }
    all.sort((a, b) => (b.totalHarga !== a.totalHarga ? b.totalHarga - a.totalHarga : b.totalPesanan - a.totalPesanan));
    return buildExportPayload(all.length > 0 ? all : parsed.items);
  }, [buildExportPayload, endDate, parsed.hasMore, parsed.items, startDate, statusMode]);

  const handlePresetChange = (next: DatePreset) => {
    setPreset(next);
    if (next !== "custom") {
      const r = rangeFromPreset(next);
      setStartDate(r.startDate);
      setEndDate(r.endDate);
    }
  };

  const qtyRows = useMemo(
    () =>
      [
        { label: "Quantity (Kg)", value: formatQtyNum(parsed.totalQuantity.kg), show: parsed.totalQuantity.kg > 0, color: "text-emerald-600", bg: "bg-emerald-50", icon: Scale },
        { label: "Quantity (Pcs)", value: formatQtyNum(parsed.totalQuantity.pcs), show: parsed.totalQuantity.pcs > 0, color: "text-amber-600", bg: "bg-amber-50", icon: Package },
        { label: "Quantity (m²)", value: formatQtyNum(parsed.totalQuantity.m), show: parsed.totalQuantity.m > 0, color: "text-violet-600", bg: "bg-violet-50", icon: Ruler },
        { label: "Quantity (Koin)", value: formatQtyNum(parsed.totalQuantity.koin), show: parsed.totalQuantity.koin > 0, color: "text-yellow-600", bg: "bg-yellow-50", icon: Sparkles },
      ].filter((r) => r.show),
    [parsed.totalQuantity],
  );

  return (
    <div className="space-y-5">
      {/* Header Clean */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Ringkasan Layanan
          </h1>
          {reportSwitcher}
        </div>
        <div className="flex items-center gap-2">
          <ExportMenuButton
            payload={exportPayload}
            preparePayload={prepareExportPayload}
            disabled={loading || parsed.items.length === 0}
          />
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

      {/* Bar Periode + Filter Status Transaksi (selaras mobile) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <SlidingSegmentedControl
            layoutId="service-period-preset"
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
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200/85 bg-white h-9 px-3 text-xs font-bold text-slate-700 ${CARD_SHADOW_CLS}`}
          >
            <CalendarDays className="h-3.5 w-3.5 text-brand" />
            <span>{periodeLabel}</span>
          </span>
        </div>

        <SlidingSegmentedControl
          layoutId="service-status-mode"
          variant="white"
          options={STATUS_MODES}
          value={statusMode}
          onChange={setStatusMode}
        />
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
          {/* Hero Total Penjualan Layanan (ramping lg:col-span-4) + 2-Row Companion Grid */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <MotionCard index={0} className="lg:col-span-4">
              <div
                className={`relative h-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#be123c] via-[#d91c2b] to-[#b91c1c] p-4 text-white ${CARD_SHADOW_CLS}`}
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-black/10 blur-2xl" />
                <CardWatermark
                  variant="layers"
                  className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 select-none text-white opacity-[0.14]"
                />

                <div className="relative z-10 flex h-full flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-bold text-white/95">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                          <Layers className="h-3.5 w-3.5" />
                        </span>
                        <span>Total Penjualan Layanan</span>
                      </div>
                      <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                        {formatNumber(parsed.totalLayanan)} Layanan
                      </span>
                    </div>

                    <div className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight tabular-nums">
                      {formatRp(parsed.totalHarga)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <Receipt className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-white/75">Total Pesanan</div>
                        <div className="font-heading text-xs font-extrabold tabular-nums">
                          {formatNumber(parsed.totalPesanan)} pesanan
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <Layers className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-white/75">Status Filter</div>
                        <div className="truncate font-heading text-xs font-extrabold">
                          {statusMode === "include" ? "Include Batal" : statusMode === "exclude" ? "Exclude Batal" : "Batal"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </MotionCard>

            {/* Kanan: 2-row proporsional */}
            <div className="grid grid-cols-2 gap-3.5 lg:col-span-8">
              <MotionCard index={1} className="col-span-2">
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] items-center justify-between gap-4 overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="laundry"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-18 w-18 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <Scale className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-500">Total Quantity</div>
                      <div className="mt-0.5 truncate font-heading text-lg font-extrabold tracking-tight tabular-nums text-slate-900">
                        {parsed.totalQuantityText}
                      </div>
                    </div>
                  </div>
                  <span className="relative z-10 shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                    Semua satuan
                  </span>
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
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Receipt className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">Volume</span>
                  </div>
                  <div className="relative z-10 mt-2.5">
                    <div className="text-xs font-semibold text-slate-500">Total Pesanan</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-blue-600">
                      {formatNumber(parsed.totalPesanan)} pesanan
                    </div>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={3}>
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="layers"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <Layers className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">Katalog aktif</span>
                  </div>
                  <div className="relative z-10 mt-2.5">
                    <div className="text-xs font-semibold text-slate-500">Total Layanan</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-slate-900">
                      {formatNumber(parsed.totalLayanan)} layanan
                    </div>
                  </div>
                </div>
              </MotionCard>
            </div>
          </section>

          {/* Analisis: Donut Kontribusi + Rincian Quantity & Insight */}
          {parsed.items.length > 0 && (
            <MotionSection delay={0.08}>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div
                  className={`rounded-2xl border border-slate-200/85 bg-white p-5 lg:col-span-5 ${CARD_SHADOW_CLS}`}
                >
                  <div className="mb-3 flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <PieChart className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-extrabold text-slate-900">
                        Analisis Kontribusi Layanan
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        Porsi penjualan 5 layanan terbesar
                      </p>
                    </div>
                  </div>

                  <AnalyticsDonutChart
                    centerLabel="Penjualan"
                    showLegend={false}
                    slices={donutSlices}
                  />

                  <div className="mt-3 space-y-1.5 text-xs">
                    {donutSlices.map((s) => {
                      const pct = parsed.totalHarga > 0 ? Math.round((s.value / parsed.totalHarga) * 100) : 0;
                      return (
                        <div
                          key={s.name}
                          className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-slate-50"
                        >
                          <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-slate-700">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: s.color }}
                            />
                            <span className="truncate">{s.name}</span>
                          </span>
                          <span className="shrink-0 font-bold tabular-nums text-slate-900">
                            {formatRp(s.value)}{" "}
                            <span className="text-[11px] font-semibold text-slate-400">({pct}%)</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-4 lg:col-span-7">
                  <div
                    className={`flex-1 rounded-2xl border border-slate-200/85 bg-white p-5 ${CARD_SHADOW_CLS}`}
                  >
                    <div className="mb-3 flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <Package className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="font-heading text-sm font-extrabold text-slate-900">
                          Ringkasan Quantity per Satuan
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500">
                          Akumulasi volume cucian pada periode terpilih
                        </p>
                      </div>
                    </div>

                    {qtyRows.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-400">
                        Belum ada satuan quantity tercatat.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 text-xs">
                        {qtyRows.map((row) => {
                          const Icon = row.icon;
                          return (
                            <div
                              key={row.label}
                              className="dash-row-hover flex items-center justify-between gap-3 rounded-lg px-2 py-2.5"
                            >
                              <span className="inline-flex items-center gap-2.5 font-semibold text-slate-700">
                                <span
                                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${row.bg} ${row.color}`}
                                >
                                  <Icon className="h-3.5 w-3.5" />
                                </span>
                                {row.label}
                              </span>
                              <span className={`font-heading text-sm font-extrabold tabular-nums ${row.color}`}>
                                {row.value}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Insight Card selaras _insightCard mobile */}
                  <div
                    className={`flex items-start gap-3 rounded-2xl border border-rose-200/70 bg-rose-50/75 p-4 text-xs text-slate-800 ${CARD_SHADOW_CLS}`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                      <Lightbulb className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="font-heading text-xs font-extrabold text-brand">
                        Insight Performa Layanan
                      </div>
                      <p className="mt-0.5 leading-relaxed font-medium text-slate-700">
                        {parsed.insight}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </MotionSection>
          )}

          {/* Rincian Layanan Berperingkat (selaras _serviceCard mobile) */}
          <MotionSection delay={0.14}>
            <section
              className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Trophy className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Rincian Layanan
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Diurutkan dari kontribusi penjualan terbesar
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  {formatNumber(parsed.items.length)} layanan
                </span>
              </div>

              {parsed.items.length === 0 ? (
                <div className="p-10 text-center text-xs font-medium text-slate-500">
                  Belum ada transaksi layanan pada periode ini.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 p-5 md:grid-cols-2">
                  {parsed.items.map((item, idx) => {
                    const rank = idx + 1;
                    const isTop = rank === 1;
                    const sharePct =
                      parsed.totalHarga > 0 ? Math.round((item.totalHarga / parsed.totalHarga) * 100) : 0;
                    return (
                      <div
                        key={`${item.id}-${idx}`}
                        className="dash-card-interactive rounded-2xl border border-slate-200/80 bg-white p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                                isTop ? "bg-brand text-white" : "bg-rose-50 text-brand"
                              }`}
                            >
                              {rank}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate font-heading text-sm font-extrabold text-slate-900">
                                {item.namaLayanan}
                              </div>
                              {item.namaKategori && (
                                <div className="text-[11px] font-semibold text-slate-400">
                                  {item.namaKategori}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <div className="text-[10px] font-semibold text-slate-400">Pendapatan</div>
                            <div className="font-heading text-sm font-extrabold tabular-nums text-brand">
                              {formatRp(item.totalHarga)}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-medium text-slate-500">Dari total pendapatan</span>
                            <span className="font-extrabold tabular-nums text-brand">{sharePct}%</span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-brand"
                              style={{ width: `${Math.max(2, sharePct)}%` }}
                            />
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-2 divide-x divide-slate-200/80 rounded-xl bg-slate-50/80 px-3 py-2 text-xs">
                          <div className="pr-3">
                            <div className="text-[10.5px] font-medium text-slate-500">Jumlah pesanan</div>
                            <div className="mt-0.5 font-heading font-extrabold tabular-nums text-slate-900">
                              {formatNumber(item.totalPesanan)}
                            </div>
                          </div>
                          <div className="pl-3 text-right">
                            <div className="text-[10.5px] font-medium text-slate-500">Total barang</div>
                            <div className="mt-0.5 font-heading font-extrabold tabular-nums text-slate-900">
                              {item.totalQtyText}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </MotionSection>
        </>
      )}
    </div>
  );
}
