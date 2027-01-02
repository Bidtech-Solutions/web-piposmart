"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  History,
  RefreshCw,
  Scale,
  Search,
  Undo2,
  Users,
} from "lucide-react";

import { useFirstLoad } from "@/lib/dashboard/use-first-load";
import { FilterBar, FilterReset, PeriodFilter } from "@/components/dashboard/FilterBar";
import PageHeader from "@/components/dashboard/PageHeader";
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
  dashFetch,
  extractList,
  formatDateID,
  formatDateTimeID,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/dashboard/client";
import type { ExportReportPayload } from "@/lib/dashboard/report-export";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

const ACTIVITY_TABS = [
  { id: "", label: "Semua" },
  { id: "TOP_UP", label: "Top Up" },
  { id: "USAGE", label: "Penggunaan" },
  { id: "REFUND", label: "Refund" },
] as const;

const TYPE_TABS = [
  { id: "", label: "Semua Tipe" },
  { id: "RUPIAH", label: "Rupiah" },
  { id: "KG", label: "Satuan Kg" },
] as const;

type DepositEntry = {
  id: string;
  activityType: string;
  depositType: string;
  amount: number;
  paidAmount: number;
  discountAmount: number;
  balanceBefore: number;
  balanceAfter: number;
  customerName: string;
  referenceId: string;
  paymentMethod: string;
  note: string;
  createdByName: string;
  createdAt: string;
};

function formatKg(val: number): string {
  const rounded = Number(val.toFixed(2));
  return `${rounded.toLocaleString("id-ID")} Kg`;
}

function activityLabel(type: string): { label: string; cls: string } {
  const t = type.toUpperCase();
  if (t === "TOP_UP" || t === "TOPUP") {
    return { label: "Top Up", cls: "bg-emerald-50 text-emerald-700" };
  }
  if (t === "USAGE") {
    return { label: "Penggunaan", cls: "bg-blue-50 text-blue-700" };
  }
  if (t === "REFUND") {
    return { label: "Refund", cls: "bg-rose-50 text-brand" };
  }
  if (t === "USAGE_REVERSAL") {
    return { label: "Batal Pakai", cls: "bg-amber-50 text-amber-700" };
  }
  return { label: type || "Aktivitas", cls: "bg-slate-100 text-slate-700" };
}

// Sebutan aktivitas di file ekspor, sama dengan Riwayat Deposit di mobile.
const MOBILE_ACTIVITY: Record<string, string> = {
  TOP_UP: "Top Up",
  CORRECTION: "Koreksi",
  REFUND: "Pengembalian",
  USAGE_REVERSAL: "Pembatalan Pemakaian",
};

function parseDepositEntry(row: Record<string, unknown>, idx: number): DepositEntry {
  const rawAct = pickString(row, ["activity_type", "entry_type", "jenis"], "").toUpperCase();
  const activityType = rawAct === "TOPUP" ? "TOP_UP" : rawAct;
  const depositType = pickString(row, ["deposit_type", "tipe"], "RUPIAH").toUpperCase();

  return {
    id: pickString(row, ["id", "cdl_id"], `dep-${idx}`),
    activityType,
    depositType,
    amount: pickNumber(row, ["amount", "nominal", "jumlah"]),
    paidAmount: pickNumber(row, ["paid_amount", "total_bayar"]),
    discountAmount: pickNumber(row, ["discount_amount"]),
    balanceBefore: pickNumber(row, ["balance_before"]),
    balanceAfter: pickNumber(row, ["balance_after", "saldo_akhir"]),
    customerName: pickString(row, ["customer_name", "pelanggan_nama", "pelanggan"], "Pelanggan"),
    referenceId: pickString(row, ["reference_id", "invoice"], ""),
    paymentMethod: pickString(row, ["payment_method", "metode_pembayaran", "metode"], "—"),
    note: pickString(row, ["note", "keterangan"], ""),
    createdByName: pickString(row, ["created_by_name", "actor_name"], "Sistem"),
    createdAt: pickString(row, ["created_at", "tanggal"], ""),
  };
}

export default function DepositReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  const initialRange = rangeFromPreset("today");
  const [preset, setPreset] = useState<DatePreset>("today");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);

  const [activityFilter, setActivityFilter] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [nonce, setNonce] = useState(0);

  const [loading, setLoading] = useState(true);
  const firstLoad = useFirstLoad(loading);
  const [error, setError] = useState("");
  const [reportRaw, setReportRaw] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    let alive = true;
    const qs = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
      page: "1",
      limit: "100",
    });
    if (activityFilter) qs.set("activity_type", activityFilter);
    if (typeFilter) qs.set("deposit_type", typeFilter);

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await dashFetch<Record<string, unknown>>(`finance/report-deposit?${qs.toString()}`);
        if (alive) setReportRaw(res);
      } catch (err) {
        if (alive) {
          setReportRaw(null);
          setError(err instanceof Error ? err.message : "Gagal memuat laporan deposit.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, activityFilter, typeFilter, nonce]);

  const parsed = useMemo(() => {
    const h = ((reportRaw?.header ?? reportRaw ?? {}) as Record<string, unknown>);
    const listRaw = reportRaw?.list ?? reportRaw?.entries ?? reportRaw?.items ?? [];
    const entries = extractList<Record<string, unknown>>(listRaw).map(parseDepositEntry);

    return {
      currentRupiah: pickNumber(h, ["current_rupiah", "sisa_saldo_member"]),
      currentKg: pickNumber(h, ["current_kg"]),
      customersActive: pickNumber(h, ["customers_active"]),
      totalTopUpRupiah: pickNumber(h, ["total_top_up_rupiah", "total_topup_deposit"]),
      totalTopUpKg: pickNumber(h, ["total_top_up_kg"]),
      topUpCount: pickNumber(h, ["top_up_count"]),
      totalUsageRupiah: pickNumber(h, ["total_usage_rupiah", "total_pemakaian_deposit"]),
      totalUsageKg: pickNumber(h, ["total_usage_kg"]),
      usageCount: pickNumber(h, ["usage_count"]),
      totalRefundRupiah: pickNumber(h, ["total_refund_rupiah"]),
      totalRefundKg: pickNumber(h, ["total_refund_kg"]),
      totalEntries: pickNumber(h, ["total_entries", "jumlah_aktivitas"]) || entries.length,
      entries,
    };
  }, [reportRaw]);

  const matchesFilter = useCallback(
    (e: DepositEntry): boolean => {
      const q = searchQuery.trim().toLowerCase();
      if (activityFilter && e.activityType !== activityFilter) return false;
      if (typeFilter && e.depositType !== typeFilter) return false;
      if (
        q &&
        !e.customerName.toLowerCase().includes(q) &&
        !e.note.toLowerCase().includes(q) &&
        !e.paymentMethod.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    },
    [activityFilter, searchQuery, typeFilter],
  );

  const filteredEntries = useMemo(() => parsed.entries.filter(matchesFilter), [matchesFilter, parsed.entries]);

  const periodRangeLabel = useMemo(
    () => (startDate === endDate ? formatDateID(startDate) : `${formatDateID(startDate)} - ${formatDateID(endDate)}`),
    [startDate, endDate],
  );

  // Export PDF & Excel 100% sesuai deposit_report_screen.dart mobile
  const buildExportPayload = useCallback((entries: DepositEntry[]): ExportReportPayload => {
    const filterParts = [
      activityFilter ? `Aktivitas: ${activityLabel(activityFilter).label}` : "",
      typeFilter ? `Tipe: ${typeFilter}` : "",
    ].filter(Boolean);

    return {
      filename: `piposmart-laporan-deposit-${startDate}_${endDate}`,
      title: "Laporan Deposit",
      outletName: activeOutlet?.name,
      periodLabel: periodRangeLabel,
      filterLabel: filterParts.join(" | ") || "Semua Aktivitas",
      summary: [
        { label: "Total Top Up Deposit", value: formatRp(parsed.totalTopUpRupiah) },
        { label: "Total Deposit Nominal", value: formatRp(parsed.currentRupiah) },
        { label: "Total Deposit Satuan", value: formatKg(parsed.currentKg) },
        { label: "Pelanggan Aktif", value: formatNumber(parsed.customersActive) },
      ],
      tableTitle: "Rincian Deposit",
      tableSubtitle: "Nilai top up, penggunaan, dan refund.",
      leftAlignedColumns: [0, 1],
      headers: ["Kelompok", "Keterangan", "Nilai"],
      rows: [
        ["Topup Deposit", "Topup Deposit (Rp)", formatRp(parsed.totalTopUpRupiah)],
        ["Topup Deposit", "Topup Deposit (Kg)", formatKg(parsed.totalTopUpKg)],
        ["Topup Deposit", "Jumlah Topup Deposit", `${formatNumber(parsed.topUpCount)} Topup`],
        ["Penggunaan Deposit", "Penggunaan Deposit (Rp)", formatRp(parsed.totalUsageRupiah)],
        ["Penggunaan Deposit", "Penggunaan Deposit (Kg)", formatKg(parsed.totalUsageKg)],
        ["Penggunaan Deposit", "Total Penjualan Deposit", `${formatNumber(parsed.usageCount)} Transaksi`],
        ["Refund Deposit", "Refund Deposit (Rp)", formatRp(parsed.totalRefundRupiah)],
        ["Refund Deposit", "Refund Deposit (Kg)", formatKg(parsed.totalRefundKg)],
      ],
      extraTables: [
        {
          title: "Aktivitas dalam Periode",
          subtitle: "Mutasi deposit pada rentang yang dipilih.",
          headers: ["Aktivitas", "Rupiah", "Kiloan"],
          rows: [
            ["Top Up", formatRp(parsed.totalTopUpRupiah), formatKg(parsed.totalTopUpKg)],
            ["Pemakaian", formatRp(parsed.totalUsageRupiah), formatKg(parsed.totalUsageKg)],
            ["Pengembalian", formatRp(parsed.totalRefundRupiah), formatKg(parsed.totalRefundKg)],
          ],
        },
        {
          title: "Mutasi Deposit",
          subtitle: "Seluruh aktivitas yang sesuai filter aktif.",
          headers: [
            "Waktu",
            "Pelanggan",
            "Aktivitas",
            "Jenis",
            "Nilai",
            "Saldo Sebelum",
            "Saldo Setelah",
            "Kas Masuk",
            "Diskon",
          ],
          leftAlignedColumns: [0, 1],
          emptyText: "Belum ada aktivitas deposit pada periode ini",
          rows: entries.map((e) => {
            const money = (n: number) => (e.depositType === "KG" ? formatKg(n) : formatRp(n));
            const cashIn = e.activityType === "TOP_UP" || e.activityType === "CORRECTION";
            const sign =
              e.activityType === "TOP_UP" ||
              e.activityType === "USAGE_REVERSAL" ||
              (e.activityType === "CORRECTION" && e.amount >= 0)
                ? "+"
                : e.activityType === "CORRECTION"
                  ? ""
                  : "-";
            return [
              e.createdAt ? formatDateTimeID(e.createdAt) : "-",
              e.customerName,
              MOBILE_ACTIVITY[e.activityType] ?? "Pemakaian",
              e.depositType === "KG" ? "Kiloan" : "Rupiah",
              `${sign}${money(e.amount)}`,
              money(e.balanceBefore),
              money(e.balanceAfter),
              cashIn ? formatRp(e.paidAmount) : "-",
              e.discountAmount > 0 ? formatRp(e.discountAmount) : "-",
            ];
          }),
        },
      ],
    };
  }, [activeOutlet?.name, activityFilter, endDate, parsed, periodRangeLabel, startDate, typeFilter]);

  const exportPayload = useMemo(
    () => buildExportPayload(filteredEntries),
    [buildExportPayload, filteredEntries],
  );

  // Layar hanya memuat 100 aktivitas pertama; file ekspor memuat semuanya.
  const prepareExportPayload = useCallback(async (): Promise<ExportReportPayload> => {
    const all = [...parsed.entries];
    for (let page = 2; page <= 50 && all.length < parsed.totalEntries; page++) {
      const qs = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        page: String(page),
        limit: "100",
      });
      if (activityFilter) qs.set("activity_type", activityFilter);
      if (typeFilter) qs.set("deposit_type", typeFilter);
      const res = await dashFetch<Record<string, unknown>>(`finance/report-deposit?${qs.toString()}`);
      const batch = extractList<Record<string, unknown>>(res?.list ?? res?.entries ?? res?.items ?? []);
      if (batch.length === 0) break;
      all.push(...batch.map((row, i) => parseDepositEntry(row, all.length + i)));
    }
    return buildExportPayload(all.filter(matchesFilter));
  }, [activityFilter, buildExportPayload, endDate, matchesFilter, parsed, startDate, typeFilter]);

  const hasActiveFilter = Boolean(activityFilter || typeFilter || searchQuery.trim() || preset !== "today");

  function resetFilters() {
    const r = rangeFromPreset("today");
    setPreset("today");
    setStartDate(r.startDate);
    setEndDate(r.endDate);
    setActivityFilter("");
    setTypeFilter("");
    setSearchQuery("");
  }

  return (
    <div className="space-y-5">
      {/* Header Clean */}
      <PageHeader
        title="Laporan Deposit"
        subtitle="Saldo deposit pelanggan, top up, pemakaian, dan refund."
      >
        {reportSwitcher}
        <ExportMenuButton payload={exportPayload} preparePayload={prepareExportPayload} disabled={loading} />
        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          aria-label="Muat ulang"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
        >
          <RefreshCw className={`h-4 w-4 transition-transform duration-300 ${loading ? "animate-spin" : ""}`} />
        </button>
      </PageHeader>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {firstLoad ? (
        <AnalyticsSkeleton cards={4} withChart={false} withTable />
      ) : (
        <div
          aria-busy={loading}
          className={`space-y-5 transition-opacity duration-200 ${loading ? "opacity-60" : ""}`}
        >
          {/* BLOK 1: HERO SALDO DEPOSIT AKTIF (RAMPING lg:col-span-4) + KARTU PENDAMPING PROPORSIONAL */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <MotionCard index={0} className="lg:col-span-4">
              <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#D91E3C] to-[#A3162D] p-4 text-white shadow-[0_12px_28px_-10px_rgba(201,28,57,0.45)]">
                <Banknote
                  className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 text-white/12"
                  strokeWidth={1.6}
                />
                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/18">
                        <Banknote className="h-3.5 w-3.5 text-white" />
                      </span>
                      Total Deposit Nominal
                    </span>
                    <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                      Saldo Aktif
                    </span>
                  </div>
                  <div className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight tabular-nums text-white">
                    {formatRp(parsed.currentRupiah)}
                  </div>
                </div>

                <div className="relative z-10 mt-3 grid grid-cols-2 gap-3 border-t border-white/20 pt-2.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/16">
                      <Scale className="h-3.5 w-3.5 text-white" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-white/75">Deposit Satuan</div>
                      <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                        {formatKg(parsed.currentKg)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/16">
                      <Users className="h-3.5 w-3.5 text-white" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-white/75">Pelanggan Aktif</div>
                      <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                        {formatNumber(parsed.customersActive)} pelanggan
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
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-18 w-18 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <ArrowDownLeft className="h-5 w-5" strokeWidth={2.2} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-500">Topup Deposit</div>
                      <div className="mt-0.5 font-heading text-lg font-extrabold tabular-nums text-emerald-600">
                        {formatRp(parsed.totalTopUpRupiah)}
                      </div>
                    </div>
                  </div>
                  <div className="relative z-10 shrink-0 text-right tabular-nums">
                    <div className="font-heading text-sm font-extrabold text-slate-900">
                      {formatKg(parsed.totalTopUpKg)}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {formatNumber(parsed.topUpCount)} Topup
                    </div>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={2}>
                <div className={`dash-card-interactive relative flex h-full min-h-[78px] items-center gap-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 ${CARD_SHADOW_CLS}`}>
                  <CardWatermark
                    variant="sales"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                  />
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <ArrowUpRight className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </span>
                  <div className="relative z-10 min-w-0">
                    <div className="text-xs font-bold text-slate-500">Penggunaan Deposit</div>
                    <div className="mt-0.5 truncate font-heading text-base font-extrabold tabular-nums text-blue-600">
                      {formatRp(parsed.totalUsageRupiah)}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {formatKg(parsed.totalUsageKg)} · {formatNumber(parsed.usageCount)} trx
                    </div>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={3}>
                <div className={`dash-card-interactive relative flex h-full min-h-[78px] items-center gap-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 ${CARD_SHADOW_CLS}`}>
                  <CardWatermark
                    variant="receipt"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                  />
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                    <Undo2 className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </span>
                  <div className="relative z-10 min-w-0">
                    <div className="text-xs font-bold text-slate-500">Refund Deposit</div>
                    <div className="mt-0.5 truncate font-heading text-base font-extrabold tabular-nums text-brand">
                      {formatRp(parsed.totalRefundRupiah)}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {formatKg(parsed.totalRefundKg)}
                    </div>
                  </div>
                </div>
              </MotionCard>
            </div>
          </section>

          {/* BLOK 2: 3 CARD RINCIAN BERIKON SEJAJAR (PERSIS DEPOSIT MOBILE) */}
          <MotionSection delay={0.08}>
            <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
              {/* Topup Deposit */}
              <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <ArrowDownLeft className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </span>
                  <span className="font-heading text-sm font-extrabold text-slate-900">
                    Topup Deposit
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  <div className="dash-row-hover flex justify-between gap-2 rounded-lg px-2 py-2.5">
                    <span className="font-medium text-slate-600">Topup Deposit (Rp)</span>
                    <span className="font-bold tabular-nums text-emerald-600">{formatRp(parsed.totalTopUpRupiah)}</span>
                  </div>
                  <div className="dash-row-hover flex justify-between gap-2 rounded-lg px-2 py-2.5">
                    <span className="font-medium text-slate-600">Topup Deposit (Kg)</span>
                    <span className="font-bold tabular-nums text-slate-900">{formatKg(parsed.totalTopUpKg)}</span>
                  </div>
                  <div className="dash-row-hover flex justify-between gap-2 rounded-lg px-2 py-2.5">
                    <span className="font-medium text-slate-600">Jumlah Topup Deposit</span>
                    <span className="font-bold tabular-nums text-slate-900">{formatNumber(parsed.topUpCount)} Topup</span>
                  </div>
                </div>
              </div>

              {/* Penggunaan Deposit */}
              <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <ArrowUpRight className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </span>
                  <span className="font-heading text-sm font-extrabold text-slate-900">
                    Penggunaan Deposit
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  <div className="dash-row-hover flex justify-between gap-2 rounded-lg px-2 py-2.5">
                    <span className="font-medium text-slate-600">Penggunaan Deposit (Rp)</span>
                    <span className="font-bold tabular-nums text-blue-600">{formatRp(parsed.totalUsageRupiah)}</span>
                  </div>
                  <div className="dash-row-hover flex justify-between gap-2 rounded-lg px-2 py-2.5">
                    <span className="font-medium text-slate-600">Penggunaan Deposit (Kg)</span>
                    <span className="font-bold tabular-nums text-slate-900">{formatKg(parsed.totalUsageKg)}</span>
                  </div>
                  <div className="dash-row-hover flex justify-between gap-2 rounded-lg px-2 py-2.5">
                    <span className="font-medium text-slate-600">Total Penjualan Deposit</span>
                    <span className="font-bold tabular-nums text-slate-900">{formatNumber(parsed.usageCount)} Transaksi</span>
                  </div>
                </div>
              </div>

              {/* Refund Deposit */}
              <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                    <Undo2 className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </span>
                  <span className="font-heading text-sm font-extrabold text-slate-900">
                    Refund Deposit
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  <div className="dash-row-hover flex justify-between gap-2 rounded-lg px-2 py-2.5">
                    <span className="font-medium text-slate-600">Refund Deposit (Rp)</span>
                    <span className="font-bold tabular-nums text-brand">{formatRp(parsed.totalRefundRupiah)}</span>
                  </div>
                  <div className="dash-row-hover flex justify-between gap-2 rounded-lg px-2 py-2.5">
                    <span className="font-medium text-slate-600">Refund Deposit (Kg)</span>
                    <span className="font-bold tabular-nums text-slate-900">{formatKg(parsed.totalRefundKg)}</span>
                  </div>
                  <div className="dash-row-hover flex justify-between gap-2 rounded-lg px-2 py-2.5">
                    <span className="font-medium text-slate-600">Total Aktivitas</span>
                    <span className="font-bold tabular-nums text-slate-900">{formatNumber(parsed.totalEntries)} Catatan</span>
                  </div>
                </div>
              </div>
            </div>
          </MotionSection>

          {/* BLOK 3: CARD RIWAYAT AKTIVITAS DEPOSIT */}
          <MotionSection delay={0.14}>
            <div className="space-y-3">
              {/* Periode juga menentukan angka ringkasan di atas */}
              <FilterBar
                start={
                  <PeriodFilter
                    layoutId="deposit-period"
                    preset={preset}
                    startDate={startDate}
                    endDate={endDate}
                    onChange={(next, from, to) => {
                      setPreset(next);
                      setStartDate(from);
                      setEndDate(to);
                    }}
                  />
                }
              >
                <FilterReset show={hasActiveFilter} onClick={resetFilters} />
              </FilterBar>

              <section className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white ${CARD_SHADOW_CLS}`}>
                <div className="space-y-3 border-b border-slate-100 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                        <History className="h-4.5 w-4.5" strokeWidth={2.1} />
                      </span>
                      <div>
                        <h2 className="font-heading text-sm font-extrabold text-slate-900">
                          Riwayat Aktivitas Deposit
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500">
                          Menampilkan {formatNumber(filteredEntries.length)} catatan aktivitas
                        </p>
                      </div>
                    </div>

                    <div className="relative min-w-[200px] sm:w-56">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari pelanggan / catatan..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 h-10 pl-8 pr-3 text-xs font-medium text-slate-900 outline-none focus:border-brand focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <SlidingSegmentedControl
                        layoutId="deposit-activity-pill"
                        variant="white"
                        options={ACTIVITY_TABS}
                        value={activityFilter as "" | "TOP_UP" | "USAGE" | "REFUND"}
                        onChange={setActivityFilter}
                      />
                      <SlidingSegmentedControl
                        layoutId="deposit-type-pill"
                        variant="white"
                        options={TYPE_TABS}
                        value={typeFilter as "" | "RUPIAH" | "KG"}
                        onChange={setTypeFilter}
                      />
                    </div>
                  </div>
                </div>

                {filteredEntries.length === 0 ? (
                  <div className="p-10 text-center">
                    <div className="font-heading text-sm font-extrabold text-slate-800">
                      Belum ada aktivitas deposit
                    </div>
                    <div className="mt-1 text-xs font-medium text-slate-500">
                      Aktivitas top up, penggunaan, dan refund deposit akan muncul di sini.
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs [&_td:first-child]:pl-5 [&_td:last-child]:pr-5 [&_th:first-child]:pl-5 [&_th:last-child]:pr-5">
                      <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                        <tr>
                          <th className="px-3.5 py-3 font-bold">Tanggal</th>
                          <th className="px-3.5 py-3 font-bold">Pelanggan</th>
                          <th className="px-3.5 py-3 font-bold">Aktivitas</th>
                          <th className="px-3.5 py-3 font-bold">Tipe</th>
                          <th className="px-3.5 py-3 font-bold">Jumlah</th>
                          <th className="px-3.5 py-3 font-bold">Saldo Akhir</th>
                          <th className="px-3.5 py-3 font-bold">Metode</th>
                          <th className="px-3.5 py-3 font-bold">Catatan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums">
                        {filteredEntries.map((item) => {
                          const act = activityLabel(item.activityType);
                          const isKg = item.depositType === "KG";
                          const isOut = item.activityType === "USAGE" || item.activityType === "REFUND";
                          return (
                            <tr key={item.id} className="dash-row-hover">
                              <td className="whitespace-nowrap px-3.5 py-3 font-medium text-slate-600">
                                {item.createdAt ? formatDateTimeID(item.createdAt) : "—"}
                              </td>
                              <td className="px-3.5 py-3 font-bold text-slate-900">{item.customerName}</td>
                              <td className="px-3.5 py-3">
                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${act.cls}`}>
                                  {act.label}
                                </span>
                              </td>
                              <td className="px-3.5 py-3 font-semibold text-slate-600">
                                {isKg ? "Satuan Kg" : "Rupiah"}
                              </td>
                              <td
                                className={`whitespace-nowrap px-3.5 py-3 font-extrabold ${
                                  isOut ? "text-brand" : "text-emerald-600"
                                }`}
                              >
                                {isOut ? "-" : "+"}
                                {isKg ? formatKg(Math.abs(item.amount)) : formatRp(Math.abs(item.amount))}
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-3 font-bold text-slate-800">
                                {isKg ? formatKg(item.balanceAfter) : formatRp(item.balanceAfter)}
                              </td>
                              <td className="px-3.5 py-3 font-semibold text-slate-600">
                                <span className="inline-flex items-center gap-2">
                                  <PaymentMethodLogo name={item.paymentMethod} size="sm" />
                                  <span>{item.paymentMethod}</span>
                                </span>
                              </td>
                              <td className="max-w-[200px] truncate px-3.5 py-3 font-medium text-slate-500">
                                {item.note || item.referenceId || "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </MotionSection>
        </div>
      )}
    </div>
  );
}
