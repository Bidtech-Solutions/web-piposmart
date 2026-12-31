"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  CheckCircle2,
  PackageCheck,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";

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

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

const PERIOD_PRESETS = [
  { id: "today", label: "Hari Ini" },
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "year", label: "Tahun Ini" },
  { id: "custom", label: "Rentang Tanggal" },
] as const;

const STATUS_ORDER_TABS = [
  { id: "", label: "Semua" },
  { id: "Diterima", label: "Diterima" },
  { id: "Diproses", label: "Diproses" },
  { id: "Siap Diambil", label: "Siap Diambil" },
  { id: "Selesai", label: "Selesai" },
  { id: "Batal", label: "Batal" },
] as const;

const PAYMENT_TABS = [
  { id: "", label: "Semua Bayar" },
  { id: "Lunas", label: "Lunas" },
  { id: "DP", label: "DP" },
  { id: "Belum Lunas", label: "Belum Lunas" },
] as const;

type TrxRow = {
  id: string;
  pelangganNama: string;
  pelangganNoHp: string;
  statusOrder: string;
  statusPembayaran: string;
  payLabel: string;
  metodePembayaran: string;
  totalAkhir: number;
  dpAmount: number;
  kasirName: string;
  createdAt: string;
  estimate: string;
};

function orderStatusBadge(status: string): string {
  const s = status.toLowerCase();
  if (s === "selesai") return "bg-emerald-50 text-emerald-700";
  if (s.includes("siap")) return "bg-amber-50 text-amber-700";
  if (s.includes("proses")) return "bg-yellow-50 text-yellow-700";
  if (s.includes("terima") || s.includes("antrian")) return "bg-blue-50 text-blue-700";
  if (s.includes("batal")) return "bg-rose-50 text-brand";
  return "bg-slate-100 text-slate-700";
}

function payStatusBadge(label: string): string {
  const s = label.toLowerCase();
  if (s === "lunas") return "bg-emerald-50 text-emerald-700";
  if (s === "dp") return "bg-blue-50 text-blue-700";
  return "bg-amber-50 text-amber-700";
}

function parseTrxRow(row: Record<string, unknown>, idx: number): TrxRow {
  const pel = (row.pelanggan ?? {}) as Record<string, unknown>;
  const pelangganNama =
    pickString(pel, ["nama", "pl_nama", "name"], "") ||
    pickString(row, ["pelanggan_nama", "customer_name", "nama_pelanggan"], "Pelanggan Umum");
  const pelangganNoHp =
    pickString(pel, ["no_hp", "pl_nohp", "phone"], "") ||
    pickString(row, ["pelanggan_nohp", "no_hp"], "");
  const statusOrder = pickString(row, ["status_order", "tr_status_order", "status_pesanan", "status"], "—");
  const statusPembayaran = pickString(
    row,
    ["status_pembayaran", "tr_status_pembayaran", "payment_status"],
    "Belum Lunas",
  );
  const dpAmount = pickNumber(row, ["dp_amount", "dibayar"]);
  const payLabel =
    statusPembayaran.toLowerCase() === "lunas"
      ? "Lunas"
      : dpAmount > 0 || statusPembayaran.toUpperCase() === "DP"
        ? "DP"
        : "Belum Lunas";

  return {
    id: pickString(row, ["id", "tr_id", "trx_id", "invoice_no", "nota"], `#${idx + 1}`),
    pelangganNama,
    pelangganNoHp,
    statusOrder,
    statusPembayaran,
    payLabel,
    metodePembayaran: pickString(row, ["metode_pembayaran", "metode"], "—"),
    totalAkhir: pickNumber(row, ["total_akhir", "tr_total", "trx_total", "total_harga", "total"]),
    dpAmount,
    kasirName: pickString(row, ["kasir_name", "tr_kasir_nama", "kasir"], "—"),
    createdAt: pickString(row, ["created_at", "tr_created", "trx_tgl_masuk", "tanggal"], ""),
    estimate: pickString(row, ["tr_estimate", "estimate", "tanggal_estimasi"], ""),
  };
}

export default function TransactionsClient({
  reportSwitcher,
}: {
  reportSwitcher?: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  const initialRange = rangeFromPreset("today");
  const [preset, setPreset] = useState<DatePreset>("today");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [statusOrder, setStatusOrder] = useState<string>("");
  const [statusBayar, setStatusBayar] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [nonce, setNonce] = useState(0);

  const [reportRaw, setReportRaw] = useState<Record<string, unknown> | null>(null);
  const [opsRaw, setOpsRaw] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const sp = new URLSearchParams({
          start_date: startDate,
          end_date: endDate,
          page: "1",
          limit: "100",
        });
        if (statusOrder) sp.set("status_order", statusOrder);
        if (statusBayar) sp.set("status_pembayaran", statusBayar);
        if (search) sp.set("search", search);

        const sumQs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;

        const [rep, ops] = await Promise.all([
          dashFetch<Record<string, unknown>>(`report/transactions?${sp.toString()}`),
          dashFetch<Record<string, unknown>>(`report/transactions/summary?${sumQs}`).catch(() => null),
        ]);
        if (!alive) return;
        setReportRaw(rep);
        setOpsRaw(ops);
      } catch (err) {
        if (alive) {
          setReportRaw(null);
          setError(err instanceof Error ? err.message : "Gagal memuat daftar transaksi.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, statusOrder, statusBayar, search, nonce]);

  const parsed = useMemo(() => {
    const header = ((reportRaw?.header ?? {}) as Record<string, unknown>);
    const listRaw = Array.isArray(reportRaw?.data)
      ? (reportRaw.data as Record<string, unknown>[])
      : Array.isArray(reportRaw?.list)
        ? (reportRaw.list as Record<string, unknown>[])
        : extractList<Record<string, unknown>>(reportRaw);

    const rows = listRaw.map((r, i) => parseTrxRow(r, i));
    const totalTransaksi =
      pickNumber(header, ["total_transaksi"]) ||
      pickNumber(reportRaw, ["total", "total_order"]) ||
      rows.length;
    const totalPendapatan =
      pickNumber(header, ["total_pendapatan"]) ||
      pickNumber(reportRaw, ["total_nilai"]) ||
      rows
        .filter((r) => !r.statusOrder.toLowerCase().includes("batal"))
        .reduce((acc, r) => acc + r.totalAkhir, 0);
    const avgNota = totalTransaksi > 0 ? totalPendapatan / totalTransaksi : 0;

    const belumDiambil = pickNumber(opsRaw, ["belum_diambil"]);
    const sudahDiambil = pickNumber(opsRaw, ["sudah_diambil"]);
    const selesai = pickNumber(opsRaw, ["selesai"]);

    return {
      rows,
      totalTransaksi,
      totalPendapatan,
      avgNota,
      belumDiambil,
      sudahDiambil,
      selesai,
      totalRows: pickNumber(reportRaw, ["total"]) || rows.length,
    };
  }, [reportRaw, opsRaw]);

  const periodeLabel = useMemo(() => {
    if (startDate === endDate) return formatDateID(startDate);
    return `${formatDateID(startDate)} – ${formatDateID(endDate)}`;
  }, [startDate, endDate]);

  const activeFilterLabel = useMemo(() => {
    const parts: string[] = [];
    if (statusOrder) parts.push(`Pesanan: ${statusOrder}`);
    if (statusBayar) parts.push(`Bayar: ${statusBayar}`);
    if (search) parts.push(`Cari: "${search}"`);
    return parts.length > 0 ? parts.join(" · ") : "Semua Transaksi";
  }, [statusOrder, statusBayar, search]);

  const buildExportPayload = useCallback(
    (rowsToExport: TrxRow[]): ExportReportPayload => ({
      filename: `piposmart-semua-transaksi-${startDate}_${endDate}`,
      title: "Laporan Semua Transaksi",
      outletName: activeOutlet?.name,
      periodLabel: periodeLabel,
      filterLabel: activeFilterLabel,
      tableTitle: "Daftar Transaksi",
      tableSubtitle: `${formatNumber(rowsToExport.length)} nota sesuai filter aktif.`,
      summary: [
        { label: "Total Penjualan", value: formatRp(parsed.totalPendapatan) },
        { label: "Total Transaksi", value: `${formatNumber(parsed.totalTransaksi)} nota` },
        { label: "Siap Diambil", value: `${formatNumber(parsed.belumDiambil)} nota` },
        { label: "Sudah Diambil", value: `${formatNumber(parsed.sudahDiambil)} nota` },
      ],
      leftAlignedColumns: [0, 1, 2, 3, 4],
      headers: ["No. Nota", "Pelanggan", "Status Pesanan", "Pembayaran", "Metode", "Total", "Tanggal Masuk"],
      rows: rowsToExport.map((r) => [
        r.id,
        r.pelangganNama,
        r.statusOrder,
        r.payLabel,
        r.metodePembayaran,
        formatRp(r.totalAkhir),
        r.createdAt ? formatDateTimeID(r.createdAt) : "—",
      ]),
    }),
    [activeFilterLabel, activeOutlet?.name, endDate, parsed, periodeLabel, startDate],
  );

  const exportPayload = useMemo(() => buildExportPayload(parsed.rows), [buildExportPayload, parsed.rows]);

  const prepareExportPayload = useCallback(async (): Promise<ExportReportPayload> => {
    if (parsed.totalRows <= parsed.rows.length) {
      return buildExportPayload(parsed.rows);
    }
    const allRows: TrxRow[] = [];
    let page = 1;
    while (page <= 20) {
      const sp = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        page: String(page),
        limit: "200",
      });
      if (statusOrder) sp.set("status_order", statusOrder);
      if (statusBayar) sp.set("status_pembayaran", statusBayar);
      if (search) sp.set("search", search);

      const res = await dashFetch<Record<string, unknown>>(`report/transactions?${sp.toString()}`);
      const batchRaw = Array.isArray(res?.data)
        ? (res.data as Record<string, unknown>[])
        : extractList<Record<string, unknown>>(res);
      if (batchRaw.length === 0) break;
      allRows.push(...batchRaw.map((r, i) => parseTrxRow(r, allRows.length + i)));
      const total = pickNumber(res, ["total"]);
      if (allRows.length >= total || batchRaw.length < 200) break;
      page += 1;
    }
    return buildExportPayload(allRows.length > 0 ? allRows : parsed.rows);
  }, [buildExportPayload, endDate, parsed.rows, parsed.totalRows, search, startDate, statusBayar, statusOrder]);

  const handlePresetChange = (next: DatePreset) => {
    setPreset(next);
    if (next !== "custom") {
      const r = rangeFromPreset(next);
      setStartDate(r.startDate);
      setEndDate(r.endDate);
    }
  };

  const hasFilters = Boolean(statusOrder || statusBayar || searchInput.trim());

  return (
    <div className="space-y-5">
      {/* Header Clean */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Semua Transaksi
          </h1>
          {reportSwitcher}
        </div>
        <div className="flex items-center gap-2">
          <ExportMenuButton
            payload={exportPayload}
            preparePayload={prepareExportPayload}
            disabled={loading}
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

      {/* Bar Periode Simpel */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <SlidingSegmentedControl
            layoutId="trx-period-preset"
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
        <AnalyticsSkeleton cards={4} withTable />
      ) : (
        <>
          {/* Hero Card (ramping lg:col-span-4) + 2-Row Companion Grid Proporsional */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <MotionCard index={0} className="lg:col-span-4">
              <div
                className={`relative h-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#be123c] via-[#d91c2b] to-[#b91c1c] p-4 text-white ${CARD_SHADOW_CLS}`}
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-black/10 blur-2xl" />
                <CardWatermark
                  variant="receipt"
                  className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 select-none text-white opacity-[0.14]"
                />

                <div className="relative z-10 flex h-full flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-bold text-white/95">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                          <Receipt className="h-3.5 w-3.5" />
                        </span>
                        <span>Total Penjualan Transaksi</span>
                      </div>
                      <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                        {formatNumber(parsed.totalTransaksi)} Nota
                      </span>
                    </div>

                    <div className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight tabular-nums">
                      {formatRp(parsed.totalPendapatan)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-2.5">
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
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <TrendingUp className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-white/75">Rata-rata / nota</div>
                        <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                          {formatRp(parsed.avgNota)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </MotionCard>

            {/* Kanan: Ringkasan Operasional (/report/transactions/summary) */}
            <div className="grid grid-cols-2 gap-3.5 lg:col-span-8">
              <MotionCard index={1} className="col-span-2">
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] items-center justify-between gap-4 overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="done"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-18 w-18 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-500">
                        Total Pesanan Selesai Dikerjakan
                      </div>
                      <div className="mt-0.5 font-heading text-lg font-extrabold tracking-tight tabular-nums text-emerald-600">
                        {formatNumber(parsed.selesai)} nota
                      </div>
                    </div>
                  </div>
                  <span className="relative z-10 shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                    Siap &amp; Sudah Diambil
                  </span>
                </div>
              </MotionCard>

              <MotionCard index={2}>
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="clock"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <ShoppingBag className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">Siap Diambil</span>
                  </div>
                  <div className="relative z-10 mt-2.5">
                    <div className="text-xs font-semibold text-slate-500">Belum Diambil</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-amber-600">
                      {formatNumber(parsed.belumDiambil)} nota
                    </div>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={3}>
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="package"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <PackageCheck className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">Selesai</span>
                  </div>
                  <div className="relative z-10 mt-2.5">
                    <div className="text-xs font-semibold text-slate-500">Sudah Diambil</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-blue-600">
                      {formatNumber(parsed.sudahDiambil)} nota
                    </div>
                  </div>
                </div>
              </MotionCard>
            </div>
          </section>

          {/* Filter Status Pesanan, Pembayaran & Pencarian */}
          <MotionSection delay={0.08}>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <SlidingSegmentedControl
                  layoutId="trx-status-order-tab"
                  variant="white"
                  options={STATUS_ORDER_TABS}
                  value={statusOrder}
                  onChange={setStatusOrder}
                />
                <SlidingSegmentedControl
                  layoutId="trx-status-pay-tab"
                  variant="white"
                  options={PAYMENT_TABS}
                  value={statusBayar}
                  onChange={setStatusBayar}
                />
              </div>

              <div className="flex items-center gap-2">
                <div className="relative min-w-[220px] sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Cari no. nota atau pelanggan..."
                    className="w-full rounded-xl border border-slate-200/90 bg-white h-9 pl-8 pr-3 text-xs font-medium text-slate-900 shadow-2xs outline-none focus:border-brand"
                  />
                </div>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusOrder("");
                      setStatusBayar("");
                      setSearchInput("");
                      setSearch("");
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white h-9 px-2.5 text-xs font-semibold text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                )}
              </div>
            </div>
          </MotionSection>

          {/* Tabel Daftar Transaksi */}
          <MotionSection delay={0.12}>
            <section
              className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Receipt className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Daftar Transaksi
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Menampilkan {formatNumber(parsed.rows.length)} dari {formatNumber(parsed.totalRows)} transaksi
                    </p>
                  </div>
                </div>
              </div>

              {parsed.rows.length === 0 ? (
                <div className="p-10 text-center text-xs font-medium text-slate-500">
                  Belum ada transaksi yang sesuai filter pada periode ini.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-bold">No. Nota</th>
                        <th className="px-4 py-3 font-bold">Pelanggan</th>
                        <th className="px-4 py-3 font-bold">Status Pesanan</th>
                        <th className="px-4 py-3 font-bold">Pembayaran</th>
                        <th className="px-4 py-3 font-bold">Metode</th>
                        <th className="px-4 py-3 font-bold">Total</th>
                        <th className="px-4 py-3 font-bold">Tanggal Masuk</th>
                        <th className="px-4 py-3 font-bold">Kasir</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {parsed.rows.map((row, idx) => (
                        <tr key={`${row.id}-${idx}`} className="dash-row-hover">
                          <td className="px-4 py-3 font-mono font-bold text-slate-900">{row.id}</td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{row.pelangganNama}</div>
                            {row.pelangganNoHp && (
                              <div className="text-[11px] font-medium text-slate-400">
                                {row.pelangganNoHp}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${orderStatusBadge(row.statusOrder)}`}
                            >
                              {row.statusOrder}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${payStatusBadge(row.payLabel)}`}
                            >
                              {row.payLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-600">
                            <span className="inline-flex items-center gap-2">
                              <PaymentMethodLogo name={row.metodePembayaran || "—"} size="sm" />
                              <span>{row.metodePembayaran || "—"}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3 font-extrabold text-slate-900">
                            {formatRp(row.totalAkhir)}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-500">
                            {row.createdAt ? formatDateTimeID(row.createdAt) : "—"}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-500">{row.kasirName}</td>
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
    </div>
  );
}
