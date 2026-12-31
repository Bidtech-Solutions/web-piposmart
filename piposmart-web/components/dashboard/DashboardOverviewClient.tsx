"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Crown,
  Diamond,
  Eye,
  EyeOff,
  Hourglass,
  Info,
  Lock,
  Package,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";

import AnalyticsAreaChart from "@/components/dashboard/charts/AnalyticsAreaChart";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import {
  MotionAccordion,
  MotionCard,
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import {
  CardWatermark,
  type WatermarkVariant,
} from "@/components/dashboard/LaundryWatermark";
import SubscriptionQuickModal from "@/components/dashboard/SubscriptionQuickModal";
import {
  dashFetch,
  formatDateTimeID,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/dashboard/client";
import { canAccess, canAny, canReadAnyReport } from "@/lib/dashboard/permissions";
import { CHART_COLORS, formatShortDate } from "@/lib/dashboard/report-utils";

type SeriesFilter = "semua" | "penjualan" | "pendapatan" | "pengeluaran";

type SummaryQueueItem = {
  id: string;
  invoice: string;
  pelangganNama: string;
  total: number;
  statusPembayaran: string;
  statusOrder: string;
  tglMasuk: string;
  tglEstimasi: string;
};

type DailyStatusKey =
  | "Baru Masuk"
  | "Harus Selesai"
  | "Selesai"
  | "Pesanan Terlambat";

const DAILY_STATUS_CARDS: {
  key: DailyStatusKey;
  title: string;
  subtitle: string;
  gradient: string;
  badgeCls: string;
  icon: typeof Package;
  watermark: WatermarkVariant;
}[] = [
  {
    key: "Baru Masuk",
    title: "Baru Masuk",
    subtitle: "Pesanan aktif yang masuk hari ini",
    gradient: "from-[#5B8DEF] to-[#3A6BD6]",
    badgeCls: "bg-blue-50 text-blue-700 border-blue-200",
    icon: Package,
    watermark: "package",
  },
  {
    key: "Harus Selesai",
    title: "Harus Selesai",
    subtitle: "Pesanan yang harus selesai hari ini",
    gradient: "from-[#F7A34B] to-[#E8803A]",
    badgeCls: "bg-amber-50 text-amber-700 border-amber-200",
    icon: CalendarCheck,
    watermark: "calendar",
  },
  {
    key: "Selesai",
    title: "Selesai",
    subtitle: "Pesanan yang telah diselesaikan hari ini",
    gradient: "from-[#4CBF7A] to-[#2E9E61]",
    badgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
    watermark: "done",
  },
  {
    key: "Pesanan Terlambat",
    title: "Terlambat",
    subtitle: "Pesanan yang telat diselesaikan",
    gradient: "from-[#E0455F] to-[#C8193A]",
    badgeCls: "bg-rose-50 text-rose-700 border-rose-200",
    icon: AlertTriangle,
    watermark: "alert",
  },
];

const HIDE_NOMINAL_KEY = "pipo_dashboard_hide_nominal";
const hideNominalListeners = new Set<() => void>();

function subscribeHideNominal(cb: () => void) {
  hideNominalListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === HIDE_NOMINAL_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    hideNominalListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getHideNominalSnapshot(): boolean {
  try {
    return window.localStorage.getItem(HIDE_NOMINAL_KEY) === "1";
  } catch {
    return false;
  }
}

function writeHideNominal(next: boolean) {
  try {
    window.localStorage.setItem(HIDE_NOMINAL_KEY, next ? "1" : "0");
  } catch {
    // ignore storage errors
  }
  hideNominalListeners.forEach((cb) => cb());
}

const MONTH_NAMES_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTH_NAMES_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function parseYmd(ymd: string): { y: number; m: number; d: number } | null {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return { y: parts[0], m: parts[1], d: parts[2] };
}

function formatPeriodPhrase(preset: DatePreset, startDate: string, endDate: string): string {
  if (preset === "today") return "Hari Ini";
  if (preset === "week") return "Minggu Ini";
  if (preset === "7d") return "7 Hari Ini";

  const s = parseYmd(startDate);
  const e = parseYmd(endDate);
  if (!s || !e) return "Periode Ini";

  if (preset === "month") {
    return `${MONTH_NAMES_LONG[s.m - 1] ?? ""} ${s.y}`.trim();
  }

  const todayYmd = rangeFromPreset("today").startDate;
  if (startDate === endDate) {
    if (startDate === todayYmd) return "Hari Ini";
    return `${s.d} ${MONTH_NAMES_SHORT[s.m - 1] ?? ""} ${s.y}`;
  }

  const lastDayOfStartMonth = new Date(s.y, s.m, 0).getDate();
  if (s.y === e.y && s.m === e.m && s.d === 1 && e.d === lastDayOfStartMonth) {
    return `${MONTH_NAMES_LONG[s.m - 1] ?? ""} ${s.y}`;
  }
  if (s.y === e.y && s.m === e.m) {
    return `${s.d}–${e.d} ${MONTH_NAMES_SHORT[s.m - 1] ?? ""} ${s.y}`;
  }
  if (s.y === e.y) {
    return `${s.d} ${MONTH_NAMES_SHORT[s.m - 1] ?? ""} – ${e.d} ${MONTH_NAMES_SHORT[e.m - 1] ?? ""} ${e.y}`;
  }
  return `${s.d} ${MONTH_NAMES_SHORT[s.m - 1] ?? ""} ${s.y} – ${e.d} ${MONTH_NAMES_SHORT[e.m - 1] ?? ""} ${e.y}`;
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

function parseAggregatedSummary(raw: Record<string, unknown> | null): {
  counts: Record<string, number>;
  items: Record<string, SummaryQueueItem[]>;
} {
  const counts: Record<string, number> = {};
  const items: Record<string, SummaryQueueItem[]> = {};
  if (!raw) return { counts, items };

  const rawCounts = (raw.counts ?? {}) as Record<string, unknown>;
  for (const [k, v] of Object.entries(rawCounts)) {
    counts[k] = Number(v ?? 0) || 0;
  }

  const rawItems = (raw.items ?? {}) as Record<string, unknown>;
  for (const [k, v] of Object.entries(rawItems)) {
    const arr = Array.isArray(v) ? (v as Record<string, unknown>[]) : [];
    const mapped = arr.map((row, idx) => ({
      id: pickString(row, ["tr_id", "id"], `${k}-${idx}`),
      invoice: pickString(row, ["tr_invoice", "invoice"], "—"),
      pelangganNama: pickString(row, ["pelanggan_nama", "nama_pelanggan"], "Umum"),
      total: pickNumber(row, ["tr_total", "total"]),
      statusPembayaran: pickString(row, ["tr_status_pembayaran", "status_pembayaran"], ""),
      statusOrder: pickString(row, ["tr_status_order", "status_order"], ""),
      tglMasuk: pickString(row, ["tr_created", "created_at"], ""),
      tglEstimasi: pickString(row, ["tr_estimate", "estimasi"], ""),
    }));
    items[k] =
      k === "Baru Masuk"
        ? mapped.filter((it) => it.statusOrder !== "Selesai" && it.statusOrder !== "Batal")
        : mapped;
  }

  return { counts, items };
}

function InfoTooltip({ text }: { text: string }) {
  return (
    <span className="group/tip relative inline-flex items-center" tabIndex={0}>
      <Info className="h-3.5 w-3.5 cursor-help text-slate-400 transition group-hover/tip:text-brand group-focus/tip:text-brand" />
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-0 z-30 mb-1.5 w-56 translate-y-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-white opacity-0 shadow-lg transition duration-150 group-hover/tip:translate-y-0 group-hover/tip:opacity-100 group-focus/tip:translate-y-0 group-focus/tip:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

const PERIOD_CHIPS = [
  { id: "today", label: "Hari Ini" },
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "custom", label: "Rentang Tanggal" },
] as const;

const SERIES_CHIPS = [
  { id: "semua", label: "Semua" },
  { id: "penjualan", label: "Penjualan" },
  { id: "pendapatan", label: "Pendapatan" },
  { id: "pengeluaran", label: "Pengeluaran" },
] as const;

const DETAIL_TABS = [
  { id: "keuangan", label: "Rincian Keuangan" },
  { id: "transaksi", label: "Rincian Transaksi" },
] as const;

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

export default function DashboardOverviewClient() {
  const { user, activeOutlet } = useDashboard();
  const initialRange = rangeFromPreset("today");
  const [preset, setPreset] = useState<DatePreset>("today");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);

  const [seriesMode, setSeriesMode] = useState<SeriesFilter>("semua");
  const [detailTab, setDetailTab] = useState<"keuangan" | "transaksi">("keuangan");
  const [showInfo, setShowInfo] = useState(false);
  const hideNominal = useSyncExternalStore(
    subscribeHideNominal,
    getHideNominalSnapshot,
    () => false,
  );
  const [drawerKey, setDrawerKey] = useState<DailyStatusKey | null>(null);

  const toggleHideNominal = useCallback(() => {
    writeHideNominal(!getHideNominalSnapshot());
  }, []);

  const displayRp = useCallback(
    (value: unknown) => (hideNominal ? "Rp ••••" : formatRp(value)),
    [hideNominal],
  );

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
  const canReadDailyStatus = canAccess(user, "transaksi", "read");
  const canReadMembership = canAny(user, "membership", ["read", "update"]);
  const hasAccess = canReport || canSummary || canReadDailyStatus;

  const [loadingRingkasan, setLoadingRingkasan] = useState(canReport || canSummary);
  const [error, setError] = useState("");
  const [ringkasanRaw, setRingkasanRaw] = useState<Record<string, unknown> | null>(null);

  const [loadingStatus, setLoadingStatus] = useState(canReadDailyStatus);
  const [statusRaw, setStatusRaw] = useState<Record<string, unknown> | null>(null);

  const [planCard, setPlanCard] = useState<{
    status: "ACTIVE" | "TRIAL" | "EXPIRED" | string;
    planCode: string;
    planName: string;
    daysLeft: number;
  } | null>(null);
  const [planNonce, setPlanNonce] = useState(0);
  const [quickSubOpen, setQuickSubOpen] = useState(false);

  const canManageMembership = canAny(user, "membership", ["update"]);

  useEffect(() => {
    if (!canReadMembership || !activeOutlet?.id) return;
    let alive = true;
    const qs = `outlet_id=${encodeURIComponent(activeOutlet.id)}`;

    async function loadPlanStatus() {
      try {
        const res = await dashFetch<Record<string, unknown>>(`subscriptions/status?${qs}`);
        if (!alive) return;
        const acc = (res?.access ?? res ?? {}) as Record<string, unknown>;
        const status = pickString(acc, ["status"], "").toUpperCase();
        if (!status) return;
        setPlanCard({
          status,
          planCode: pickString(acc, ["plan_code"], "").toUpperCase(),
          planName: pickString(acc, ["plan_nama", "plan_name"], "Basic"),
          daysLeft: pickNumber(acc, ["days_left"]),
        });
      } catch {
        // abaikan jika info non-kritis gagal dimuat
      }
    }

    void loadPlanStatus();
    return () => {
      alive = false;
    };
  }, [activeOutlet?.id, canReadMembership, planNonce]);

  useEffect(() => {
    if (!canReport && !canSummary) return;
    let alive = true;
    const qs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;

    async function loadRingkasan() {
      setLoadingRingkasan(true);
      setError("");
      try {
        const res = await dashFetch<Record<string, unknown>>(`finance/ringkasan?${qs}`);
        if (alive) setRingkasanRaw(res);
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : "Gagal memuat data ringkasan.");
      } finally {
        if (alive) setLoadingRingkasan(false);
      }
    }

    void loadRingkasan();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, canReport, canSummary]);

  useEffect(() => {
    if (!canReadDailyStatus) return;
    let alive = true;

    async function loadDailyStatus() {
      setLoadingStatus(true);
      try {
        const res = await dashFetch<Record<string, unknown>>("summary/aggregated");
        if (alive) setStatusRaw(res);
      } catch {
        if (alive) setStatusRaw(null);
      } finally {
        if (alive) setLoadingStatus(false);
      }
    }

    void loadDailyStatus();
    return () => {
      alive = false;
    };
  }, [canReadDailyStatus]);

  useEffect(() => {
    if (!drawerKey) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerKey(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerKey]);

  const ringkasan = useMemo(() => parseRingkasan(ringkasanRaw), [ringkasanRaw]);
  const dailyStatus = useMemo(() => parseAggregatedSummary(statusRaw), [statusRaw]);

  const periodPhrase = useMemo(
    () => formatPeriodPhrase(preset, startDate, endDate),
    [preset, startDate, endDate],
  );

  const activeSeries = useMemo(() => {
    const all = [
      { key: "penjualan", label: "Penjualan", color: CHART_COLORS.penjualan },
      { key: "pendapatan", label: "Pendapatan", color: CHART_COLORS.pendapatan },
      { key: "pengeluaran", label: "Pengeluaran", color: CHART_COLORS.pengeluaran },
    ];
    if (seriesMode === "semua") return all;
    return all.filter((s) => s.key === seriesMode);
  }, [seriesMode]);

  const totalKonsumen = ringkasan.transaksi.konsumenBaru + ringkasan.transaksi.konsumenLama;
  const pctLama =
    totalKonsumen > 0 ? Math.round((ringkasan.transaksi.konsumenLama / totalKonsumen) * 100) : 0;
  const pctBaru = totalKonsumen > 0 ? 100 - pctLama : 0;

  const activeDrawerMeta = drawerKey
    ? DAILY_STATUS_CARDS.find((c) => c.key === drawerKey) ?? null
    : null;
  const activeDrawerItems = drawerKey ? dailyStatus.items[drawerKey] ?? [] : [];

  if (!hasAccess) {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-xl font-extrabold tracking-tight text-slate-900">Dashboard</h1>
        <div className={`rounded-2xl border border-amber-200/80 bg-amber-50/80 p-6 text-sm text-amber-900 ${CARD_SHADOW_CLS}`}>
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <div className="font-bold">Akses Laporan Terbatas</div>
              <p className="mt-1 text-xs font-medium text-amber-800">
                Akun <strong>{user.roleName || "Pegawai"}</strong> belum memiliki izin melihat ringkasan keuangan. Silakan gunakan menu yang tersedia di samping.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Bersih + Selamat Datang + Kontrol Periode (tanpa Export) */}
      <MotionSection className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
                Selamat Datang, {user.name}
              </h1>
              <button
                type="button"
                onClick={() => setShowInfo((v) => !v)}
                aria-label="Penjelasan angka ringkasan"
                title="Penjelasan angka ringkasan"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={toggleHideNominal}
                aria-label={hideNominal ? "Tampilkan nominal" : "Sembunyikan nominal"}
                title={hideNominal ? "Tampilkan nominal" : "Sembunyikan nominal"}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
              >
                {hideNominal ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="text-xs font-semibold text-slate-500">
              Ringkasan usaha{" "}
              <span className="font-bold text-slate-700">{activeOutlet?.name || "Outlet Anda"}</span>{" "}
              · {periodPhrase}
            </p>
            {planCard && (() => {
              const isTrial = planCard.status === "TRIAL";
              const isExpired = planCard.status === "EXPIRED";
              const code = planCard.planCode;
              const style = isExpired
                ? {
                    border: "border-rose-300/80 hover:border-rose-400",
                    iconBg: "bg-brand text-white",
                    title: "Berakhir",
                    sub: "Perpanjang sekarang",
                    icon: <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.3} />,
                  }
                : isTrial
                  ? {
                      border: "border-sky-300/80 hover:border-sky-400",
                      iconBg: "bg-sky-500 text-white",
                      title: "Masa Trial",
                      sub: planCard.daysLeft > 0 ? `Sisa ${planCard.daysLeft} hari` : "Trial aktif",
                      icon: <Hourglass className="h-3.5 w-3.5" strokeWidth={2.2} />,
                    }
                  : code === "PRO"
                    ? {
                        border: "border-amber-500/50 hover:border-amber-500",
                        iconBg:
                          "bg-[linear-gradient(135deg,#8A6206_0%,#A77D10_40%,#D8AE3C_66%,#B8860B_84%,#7F5A05_100%)] text-white",
                        title: `Paket ${planCard.planName.toUpperCase()}`,
                        sub: planCard.daysLeft > 0 ? `Sisa ${planCard.daysLeft} hari` : "Aktif",
                        icon: <Crown className="h-3.5 w-3.5" strokeWidth={2.2} />,
                      }
                    : code === "BUSINESS"
                      ? {
                          border: "border-stone-400/60 hover:border-stone-500",
                          iconBg:
                            "bg-[linear-gradient(135deg,#5E5748_0%,#746C5B_40%,#A79F8C_66%,#7D7462_84%,#5A5344_100%)] text-white",
                          title: `Paket ${planCard.planName.toUpperCase()}`,
                          sub: planCard.daysLeft > 0 ? `Sisa ${planCard.daysLeft} hari` : "Aktif",
                          icon: <Diamond className="h-3.5 w-3.5" strokeWidth={2.2} />,
                        }
                      : {
                          border: "border-amber-700/45 hover:border-amber-700/70",
                          iconBg:
                            "bg-[linear-gradient(135deg,#8E3410_0%,#B0531F_40%,#C9763E_66%,#B4501E_84%,#8A2E0E_100%)] text-white",
                          title: `Paket ${planCard.planName.toUpperCase()}`,
                          sub: planCard.daysLeft > 0 ? `Sisa ${planCard.daysLeft} hari` : "Aktif",
                          icon: <Diamond className="h-3.5 w-3.5" strokeWidth={2.2} />,
                        };

              const miniWatermark: WatermarkVariant = isExpired
                ? "alert"
                : isTrial
                  ? "clock"
                  : "crown";

              return (
                <div className="pt-1.5">
                  <button
                    type="button"
                    onClick={() => setQuickSubOpen(true)}
                    title="Klik untuk kelola paket & top up saldo"
                    className={`relative inline-flex w-fit cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl border bg-white px-3 py-1.5 text-left transition hover:-translate-y-0.5 active:scale-[0.99] ${CARD_SHADOW_CLS} ${style.border}`}
                  >
                    <CardWatermark
                      variant={miniWatermark}
                      className="pointer-events-none absolute -bottom-2 -right-2 h-11 w-11 select-none text-slate-900 opacity-[0.055]"
                    />
                    <span
                      className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg shadow-2xs ${style.iconBg}`}
                    >
                      {style.icon}
                    </span>
                    <div className="relative z-10 leading-tight">
                      <div className="text-xs font-extrabold text-slate-900">{style.title}</div>
                      <div
                        className={`text-[10.5px] font-semibold ${
                          isExpired || (!isTrial && planCard.daysLeft <= 7)
                            ? "text-brand"
                            : "text-slate-500"
                        }`}
                      >
                        {style.sub}
                      </div>
                    </div>
                    <ChevronRight className="relative z-10 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                </div>
              );
            })()}
          </div>

          {(canReport || canSummary) && (
            <SlidingSegmentedControl
              layoutId="dash-period-pill"
              variant="brand"
              options={PERIOD_CHIPS}
              value={preset === "7d" || preset === "30d" || preset === "year" ? "week" : preset}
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
          )}
        </div>

        {/* Input Rentang Tanggal */}
        {(canReport || canSummary) && preset === "custom" && (
          <div
            className={`flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs ${CARD_SHADOW_CLS}`}
          >
            <span className="font-bold text-slate-600">Pilih Rentang Tanggal:</span>
            <input
              type="date"
              aria-label="Tanggal mulai"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-brand focus:bg-white"
            />
            <span className="font-semibold text-slate-400">s/d</span>
            <input
              type="date"
              aria-label="Tanggal selesai"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-brand focus:bg-white"
            />
          </div>
        )}

        {/* Info Accordion */}
        <MotionAccordion open={showInfo}>
          <div
            className={`flex items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 text-xs font-medium text-slate-600 ${CARD_SHADOW_CLS}`}
          >
            <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div><strong className="font-bold text-slate-900">Penjualan:</strong> total nilai seluruh nota pada periode terpilih.</div>
              <div><strong className="font-bold text-slate-900">Pengeluaran:</strong> biaya operasional dan pembatalan transaksi.</div>
              <div><strong className="font-bold text-slate-900">Pendapatan Bersih:</strong> pendapatan kotor dikurangi total pengeluaran.</div>
              <div><strong className="font-bold text-slate-900">Pendapatan Kotor:</strong> pembayaran transaksi ditambah top up deposit.</div>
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
      </MotionSection>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {/* 1. 4 TILE METRIK PUTIH TENANG SEPERTI SEBELUMNYA + SHADOW & BOLD */}
      {(canReport || canSummary) &&
        (loadingRingkasan ? (
          <AnalyticsSkeleton cards={4} withChart withTable={false} />
        ) : (
          <section
            aria-label={`Ringkasan ${periodPhrase}`}
            className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
          >
            {[
              {
                key: "penjualan",
                label: "Penjualan",
                value: displayRp(ringkasan.keuangan.penjualan),
                valueCls: "text-slate-900",
                icon: <TrendingUp className="h-4 w-4" strokeWidth={2} />,
                watermark: "sales" as WatermarkVariant,
              },
              {
                key: "pengeluaran",
                label: "Pengeluaran",
                value: displayRp(ringkasan.keuangan.totalPengeluaran),
                valueCls: "text-brand",
                icon: <TrendingDown className="h-4 w-4" strokeWidth={2} />,
                watermark: "receipt" as WatermarkVariant,
              },
              {
                key: "bersih",
                label: "Pendapatan Bersih",
                value: displayRp(ringkasan.keuangan.pendapatanBersih),
                valueCls:
                  ringkasan.keuangan.pendapatanBersih < 0 ? "text-brand" : "text-emerald-600",
                icon: <CircleDollarSign className="h-4 w-4" strokeWidth={2} />,
                watermark: "profit" as WatermarkVariant,
              },
              {
                key: "kotor",
                label: "Pendapatan Kotor",
                value: displayRp(ringkasan.keuangan.pendapatanKotor),
                valueCls: "text-blue-600",
                icon: <Wallet className="h-4 w-4" strokeWidth={2} />,
                watermark: "wallet" as WatermarkVariant,
              },
            ].map((tile, i) => (
              <MotionCard key={tile.key} index={i}>
                <div
                  className={`dash-card-interactive h-full rounded-2xl border border-slate-200/80 bg-white p-4.5 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant={tile.watermark}
                    className="dash-watermark pointer-events-none absolute -bottom-3 -right-3 h-24 w-24 select-none text-slate-900 opacity-[0.045]"
                  />
                  <div className="relative z-10">
                    <span className="dash-card-icon flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                      {tile.icon}
                    </span>
                    <div className="mt-3 text-xs font-bold text-slate-600">{tile.label}</div>
                    <div
                      className={`mt-0.5 font-heading text-lg font-extrabold tracking-tight tabular-nums sm:text-xl ${tile.valueCls}`}
                    >
                      {tile.value}
                    </div>
                  </div>
                </div>
              </MotionCard>
            ))}
          </section>
        ))}

      {/* 2. 4 CARD STATUS PESANAN HARI INI (SAMA SEPERTI MOBILE) */}
      {canReadDailyStatus && (
        <MotionSection delay={0.08} className="space-y-3">
          <h2 className="font-heading text-sm font-extrabold text-slate-900">
            Status Pesanan Hari Ini
          </h2>

          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {DAILY_STATUS_CARDS.map((card, i) => {
              const Icon = card.icon;
              const count = dailyStatus.counts[card.key] ?? 0;
              return (
                <MotionCard key={card.key} index={i}>
                  <button
                    type="button"
                    onClick={() => setDrawerKey(card.key)}
                    className={`relative flex h-full w-full cursor-pointer flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-left text-white shadow-[0_6px_18px_-8px_rgba(15,23,42,0.28)] transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-10px_rgba(15,23,42,0.34)] active:scale-[0.99] ${card.gradient}`}
                  >
                    <CardWatermark
                      variant={card.watermark}
                      className="pointer-events-none absolute -bottom-3 -right-3 h-24 w-24 select-none text-white opacity-[0.15]"
                    />
                    <div className="relative z-10 flex w-full items-start justify-between gap-2">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20">
                        <Icon className="h-5 w-5" strokeWidth={2.2} />
                      </span>
                      <span className="font-heading text-2xl font-extrabold tabular-nums leading-none">
                        {loadingStatus ? "…" : formatNumber(count)}
                      </span>
                    </div>
                    <div className="relative z-10 mt-3">
                      <div className="font-heading text-sm font-extrabold leading-tight">
                        {card.title}
                      </div>
                      <div className="mt-0.5 text-[11.5px] font-medium leading-snug text-white/90">
                        {card.subtitle}
                      </div>
                    </div>
                  </button>
                </MotionCard>
              );
            })}
          </div>
        </MotionSection>
      )}

      {/* 3. GRAFIK PENJUALAN DALAM CARD CONTAINER */}
      {(canReport || canSummary) && !loadingRingkasan && (
        <MotionSection delay={0.14}>
          <section
            className={`space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                <h2 className="font-heading text-sm font-extrabold text-slate-900">
                  Grafik Penjualan {periodPhrase}
                </h2>
                <span className="hidden h-3.5 w-px bg-slate-200 sm:inline-block" aria-hidden="true" />
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS.penjualan }} />
                  Penjualan
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS.pendapatan }} />
                  Pendapatan
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS.pengeluaran }} />
                  Pengeluaran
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
              height={250}
              emptyText={`Belum ada data penjualan pada periode ${periodPhrase}.`}
            />
          </section>
        </MotionSection>
      )}

      {/* 4. RINCIAN KEUANGAN & TRANSAKSI */}
      {(canReport || canSummary) && !loadingRingkasan && (
        <MotionSection delay={0.2}>
          <section
            className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white ${CARD_SHADOW_CLS}`}
          >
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
                className="group inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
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
                    {/* Kolom Kiri: Penjualan + Pendapatan */}
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/55 px-4 py-3.5">
                        <span className="font-heading text-sm font-extrabold text-slate-900">
                          Penjualan
                        </span>
                        <span className="font-heading text-sm font-extrabold tabular-nums text-slate-900">
                          {displayRp(ringkasan.keuangan.penjualan)}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/55 p-4">
                        <div>
                          <div className="mb-2 flex items-center justify-between">
                            <span className="font-heading text-sm font-extrabold text-slate-900">
                              Pendapatan
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              Semua uang masuk
                            </span>
                          </div>
                          <div className="divide-y divide-slate-200/65">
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
                                <span className="font-medium text-slate-600">{lbl}</span>
                                <span className="font-bold tabular-nums text-slate-900">
                                  {displayRp(val)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="mt-3 flex justify-between gap-3 border-t border-slate-200/80 px-2 pt-3 text-sm font-extrabold text-blue-600">
                          <span>Total Pendapatan Kotor</span>
                          <span className="tabular-nums">
                            {displayRp(ringkasan.keuangan.pendapatanKotor)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Kolom Kanan: Piutang Penjualan + Pengeluaran & Hasil Bersih */}
                    <div className="space-y-4">
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/55 p-4">
                        <div className="mb-2 font-heading text-sm font-extrabold text-slate-900">
                          Piutang Penjualan
                        </div>
                        <div className="divide-y divide-slate-200/65">
                          {[
                            ["TR Belum Lunas", ringkasan.keuangan.piutangBelumLunas],
                            ["TR Tagihan (Piutang)", ringkasan.keuangan.piutangTagihan],
                          ].map(([lbl, val]) => (
                            <div
                              key={String(lbl)}
                              className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2"
                            >
                              <span className="font-medium text-slate-600">{lbl}</span>
                              <span className="font-bold tabular-nums text-slate-900">
                                {displayRp(val)}
                              </span>
                            </div>
                          ))}
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                              <span>TR Deposit</span>
                              <InfoTooltip text="Dibayar dengan saldo deposit; uangnya sudah dihitung saat top up." />
                            </span>
                            <span className="font-bold tabular-nums text-slate-900">
                              {displayRp(ringkasan.keuangan.piutangDeposit)}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2.5 flex justify-between gap-3 border-t border-slate-200/80 px-2 pt-2.5 font-extrabold text-amber-600">
                          <span>Pendapatan yang akan didapat</span>
                          <span className="tabular-nums">
                            {displayRp(ringkasan.keuangan.akanDidapat)}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/55 p-4">
                        <div className="mb-2 font-heading text-sm font-extrabold text-slate-900">
                          Pengeluaran &amp; Hasil Bersih
                        </div>
                        <div className="divide-y divide-slate-200/65">
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="font-medium text-slate-600">Pengeluaran</span>
                            <span className="font-bold tabular-nums text-slate-900">
                              {displayRp(ringkasan.keuangan.pengeluaran)}
                            </span>
                          </div>
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                              <span>Pembatalan Transaksi</span>
                              <InfoTooltip text="Uang yang sudah dibayar pada transaksi yang dibatalkan." />
                            </span>
                            <span className="font-bold tabular-nums text-slate-900">
                              {displayRp(ringkasan.keuangan.pembatalan)}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2.5 space-y-1.5 border-t border-slate-200/80 px-2 pt-2.5 font-extrabold">
                          <div className="flex justify-between gap-3 text-brand">
                            <span>Total Pengeluaran</span>
                            <span className="tabular-nums">
                              {displayRp(ringkasan.keuangan.totalPengeluaran)}
                            </span>
                          </div>
                          <div
                            className={`flex justify-between gap-3 text-sm ${
                              ringkasan.keuangan.pendapatanBersih >= 0
                                ? "text-emerald-600"
                                : "text-brand"
                            }`}
                          >
                            <span>Pendapatan Bersih</span>
                            <span className="tabular-nums">
                              {displayRp(ringkasan.keuangan.pendapatanBersih)}
                            </span>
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
                    <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/55 p-4">
                      <div>
                        <div className="mb-2 font-heading text-sm font-extrabold text-slate-900">
                          Info Transaksi
                        </div>
                        <div className="divide-y divide-slate-200/65">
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
                              <span className="font-medium text-slate-600">{lbl}</span>
                              <span className="font-bold tabular-nums text-slate-900">
                                {formatNumber(val)} Transaksi
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="mt-3 flex justify-between gap-3 border-t border-slate-200/80 px-2 pt-3 text-sm font-extrabold text-blue-600">
                        <span>Total Transaksi</span>
                        <span className="tabular-nums">
                          {formatNumber(ringkasan.transaksi.total)} Transaksi
                        </span>
                      </div>
                    </div>

                    {/* Kolom Kanan: Deposit + Konsumen */}
                    <div className="space-y-4">
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/55 p-4">
                        <div className="mb-2 font-heading text-sm font-extrabold text-slate-900">
                          Deposit
                        </div>
                        <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2 font-extrabold">
                          <span className="text-slate-700">Total Top Up Deposit</span>
                          <span className="tabular-nums text-slate-900">
                            {formatNumber(ringkasan.transaksi.topUpDeposit)} Transaksi
                          </span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/55 p-4">
                        <div className="mb-2 font-heading text-sm font-extrabold text-slate-900">
                          Konsumen
                        </div>
                        <div className="divide-y divide-slate-200/65">
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="font-medium text-slate-600">TR Konsumen Baru</span>
                            <span className="font-bold tabular-nums text-emerald-600">
                              {formatNumber(ringkasan.transaksi.konsumenBaru)} Konsumen
                            </span>
                          </div>
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="font-medium text-slate-600">TR Konsumen Lama</span>
                            <span className="font-bold tabular-nums text-blue-600">
                              {formatNumber(ringkasan.transaksi.konsumenLama)} Konsumen
                            </span>
                          </div>
                        </div>
                        <div className="mt-3 px-2">
                          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white shadow-inner">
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
                          <div className="mt-2 font-medium text-slate-600">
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

      {/* Drawer Daftar Pesanan Harian */}
      <AnimatePresence>
        {drawerKey && activeDrawerMeta && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={activeDrawerMeta.title}
          >
            <motion.button
              type="button"
              aria-label="Tutup daftar pesanan"
              onClick={() => setDrawerKey(null)}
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
                <div>
                  <h3 className="font-heading text-base font-extrabold text-slate-900">
                    {activeDrawerMeta.title}
                  </h3>
                  <p className="text-xs font-medium text-slate-500">
                    {activeDrawerMeta.subtitle} ({formatNumber(activeDrawerItems.length)} pesanan)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerKey(null)}
                  aria-label="Tutup"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="dash-scroll flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
                {loadingStatus ? (
                  <div className="py-10 text-center font-medium text-slate-500">
                    Memuat daftar pesanan...
                  </div>
                ) : activeDrawerItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center font-medium text-slate-500">
                    Belum ada pesanan di kategori <strong>{activeDrawerMeta.title}</strong> hari ini.
                  </div>
                ) : (
                  activeDrawerItems.map((it) => (
                    <div
                      key={it.id}
                      className={`space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 ${CARD_SHADOW_CLS}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-heading text-sm font-extrabold text-slate-900">
                            {it.pelangganNama}
                          </div>
                          <div className="font-mono text-[11px] font-semibold text-slate-500">
                            {it.invoice}
                          </div>
                        </div>
                        {it.statusOrder && (
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${activeDrawerMeta.badgeCls}`}
                          >
                            {it.statusOrder}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-200/70 pt-2">
                        <span className="font-semibold text-slate-600">
                          {it.statusPembayaran || "—"}
                        </span>
                        <span className="font-heading text-sm font-extrabold tabular-nums text-slate-900">
                          {displayRp(it.total)}
                        </span>
                      </div>

                      <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-[11px] font-medium text-slate-500">
                        {it.tglMasuk && <span>Masuk: {formatDateTimeID(it.tglMasuk)}</span>}
                        {it.tglEstimasi && (
                          <span>
                            Estimasi:{" "}
                            <strong className="font-bold text-slate-700">
                              {formatDateTimeID(it.tglEstimasi)}
                            </strong>
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/60 px-5 py-3 text-xs">
                <Link
                  href="/dashboard/transaksi"
                  onClick={() => setDrawerKey(null)}
                  className="inline-flex items-center gap-1 font-bold text-brand hover:underline"
                >
                  <span>Kelola semua transaksi</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setDrawerKey(null)}
                  className="cursor-pointer rounded-lg bg-brand px-3.5 py-1.5 font-bold text-white transition hover:opacity-90"
                >
                  Tutup
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Pop-up Paket & Top Up Saldo Langsung dari Mini-Card Dashboard */}
      {canReadMembership && (activeOutlet?.id || user.outletId) && (
        <SubscriptionQuickModal
          open={quickSubOpen}
          onClose={() => setQuickSubOpen(false)}
          outletId={activeOutlet?.id ?? user.outletId}
          outletName={activeOutlet?.name}
          canManage={canManageMembership}
          initialTab="plan"
          onChanged={() => setPlanNonce((n) => n + 1)}
        />
      )}
    </div>
  );
}
