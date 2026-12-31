"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Award,
  CalendarDays,
  ChevronRight,
  Crown,
  Receipt,
  RefreshCw,
  RotateCcw,
  TrendingUp,
  Users,
  X,
} from "lucide-react";

import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import ExportMenuButton from "@/components/dashboard/charts/ExportMenuButton";
import CustomerAvatar from "@/components/dashboard/CustomerAvatar";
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
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "year", label: "Tahun Ini" },
  { id: "custom", label: "Rentang Tanggal" },
] as const;

type SortMode = "nominal_desc" | "nominal_asc" | "order_desc" | "order_asc";

const SORT_OPTIONS: { id: SortMode; label: string }[] = [
  { id: "nominal_desc", label: "Nominal Tertinggi" },
  { id: "nominal_asc", label: "Nominal Terendah" },
  { id: "order_desc", label: "Transaksi Terbanyak" },
  { id: "order_asc", label: "Transaksi Tersedikit" },
];

const GENDER_OPTIONS = [
  { id: "", label: "Semua Gender" },
  { id: "L", label: "Laki-laki" },
  { id: "P", label: "Perempuan" },
] as const;

type LoyaltyCustomer = {
  id: string;
  nama: string;
  noHp: string;
  jenisKelamin: string;
  totalOrder: number;
  totalNominal: number;
};

type DrawerState = {
  customer: LoyaltyCustomer;
  loading: boolean;
  error: string;
  rows: Record<string, unknown>[];
};

function parseLoyaltyCustomer(row: Record<string, unknown>, idx: number): LoyaltyCustomer {
  return {
    id: pickString(row, ["pl_id", "id", "pelanggan_id"], `loy-${idx}`),
    nama: pickString(row, ["pl_nama", "nama", "name"], `Pelanggan #${idx + 1}`),
    noHp: pickString(row, ["pl_nohp", "no_hp", "phone"], ""),
    jenisKelamin: pickString(row, ["pl_jenis_kelamin", "jenis_kelamin", "gender"], ""),
    totalOrder: pickNumber(row, ["total_order", "jumlah_order"]),
    totalNominal: pickNumber(row, ["total_nominal", "total_spent", "total_belanja", "omset"]),
  };
}

function sortCustomers(list: LoyaltyCustomer[], mode: SortMode): LoyaltyCustomer[] {
  const copy = [...list];
  switch (mode) {
    case "nominal_asc":
      return copy.sort((a, b) => a.totalNominal - b.totalNominal);
    case "order_desc":
      return copy.sort((a, b) => b.totalOrder - a.totalOrder || b.totalNominal - a.totalNominal);
    case "order_asc":
      return copy.sort((a, b) => a.totalOrder - b.totalOrder || a.totalNominal - b.totalNominal);
    default:
      return copy.sort((a, b) => b.totalNominal - a.totalNominal || b.totalOrder - a.totalOrder);
  }
}

export default function LoyaltyReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  // Default Bulan Ini selaras loyalty_report_screen.dart (_rangeIndex = 1)
  const initialRange = rangeFromPreset("month");
  const [preset, setPreset] = useState<DatePreset>("month");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [sortMode, setSortMode] = useState<SortMode>("nominal_desc");
  const [gender, setGender] = useState<string>("");
  const [drawer, setDrawer] = useState<DrawerState | null>(null);
  const [nonce, setNonce] = useState(0);

  const [raw, setRaw] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const qs = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
      page: "1",
      limit: "100",
    });
    if (gender) qs.set("jenis_kelamin", gender);

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await dashFetch<Record<string, unknown>>(`report-customer/top?${qs.toString()}`);
        if (alive) setRaw(res);
      } catch (err) {
        if (alive) {
          setRaw(null);
          setError(err instanceof Error ? err.message : "Gagal memuat laporan loyalitas pelanggan.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, gender, nonce]);

  useEffect(() => {
    if (!drawer) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawer(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  const parsed = useMemo(() => {
    const podiumRaw = Array.isArray(raw?.podium) ? (raw.podium as Record<string, unknown>[]) : [];
    const othersRaw = Array.isArray(raw?.others) ? (raw.others as Record<string, unknown>[]) : [];
    const combinedRaw =
      podiumRaw.length > 0 || othersRaw.length > 0
        ? [...podiumRaw, ...othersRaw]
        : extractList<Record<string, unknown>>(raw);

    const parsedList = combinedRaw.map((r, i) => parseLoyaltyCustomer(r, i));
    const ranked = sortCustomers(parsedList, sortMode);

    const summaryObj = ((raw?.summary ?? {}) as Record<string, unknown>);
    const totalCustomers =
      pickNumber(summaryObj, ["total_customers"]) ||
      pickNumber(raw, ["total", "total_top_pelanggan"]) ||
      ranked.length;
    const totalOrder =
      pickNumber(summaryObj, ["total_order"]) || ranked.reduce((a, b) => a + b.totalOrder, 0);
    const totalNominal =
      pickNumber(summaryObj, ["total_nominal"]) ||
      pickNumber(raw, ["total_belanja_top5"]) ||
      ranked.reduce((a, b) => a + b.totalNominal, 0);
    const avgNominal = totalCustomers > 0 ? totalNominal / totalCustomers : 0;

    const podium = ranked.slice(0, 3);
    const others = ranked.slice(3);
    const top1 = podium[0] ?? null;
    const top1Share = top1 && totalNominal > 0 ? Math.round((top1.totalNominal / totalNominal) * 100) : 0;
    const hasMore = Boolean(raw?.has_more);

    return {
      ranked,
      podium,
      others,
      top1,
      top1Share,
      totalCustomers,
      totalOrder,
      totalNominal,
      avgNominal,
      hasMore,
    };
  }, [raw, sortMode]);

  const periodeLabel = useMemo(() => {
    if (startDate === endDate) return formatDateID(startDate);
    return `${formatDateID(startDate)} – ${formatDateID(endDate)}`;
  }, [startDate, endDate]);

  // Selaras customer_transaction_detail_screen.dart mobile
  const openCustomerDrawer = useCallback(
    async (customer: LoyaltyCustomer) => {
      setDrawer({ customer, loading: true, error: "", rows: [] });
      try {
        const sp = new URLSearchParams({
          start_date: startDate,
          end_date: endDate,
          page: "1",
          limit: "200",
        });
        if (customer.id && !customer.id.startsWith("loy-")) {
          sp.set("customer_id", customer.id);
        } else {
          sp.set("search", customer.nama);
        }
        const res = await dashFetch<Record<string, unknown>>(`report/transactions?${sp.toString()}`);
        const listRaw = Array.isArray(res?.data)
          ? (res.data as Record<string, unknown>[])
          : extractList<Record<string, unknown>>(res);
        // Kecualikan transaksi batal seperti mobile
        const nonBatal = listRaw.filter(
          (r) => !pickString(r, ["status_order", "tr_status_order"], "").toLowerCase().includes("batal"),
        );
        setDrawer({ customer, loading: false, error: "", rows: nonBatal });
      } catch (err) {
        setDrawer({
          customer,
          loading: false,
          error: err instanceof Error ? err.message : "Gagal memuat riwayat transaksi pelanggan.",
          rows: [],
        });
      }
    },
    [endDate, startDate],
  );

  // Selaras loyalty_export_data.dart mobile
  const buildExportPayload = useCallback(
    (items: LoyaltyCustomer[]): ExportReportPayload => {
      const totalNom = parsed.totalNominal || items.reduce((a, b) => a + b.totalNominal, 0);
      const totalOrd = parsed.totalOrder || items.reduce((a, b) => a + b.totalOrder, 0);
      const avg = items.length > 0 ? totalNom / items.length : 0;
      return {
        filename: `piposmart-loyalitas-pelanggan-${startDate}_${endDate}`,
        title: "Laporan Loyalitas Pelanggan",
        outletName: activeOutlet?.name,
        periodLabel: periodeLabel,
        filterLabel: gender ? (gender === "L" ? "Laki-laki" : "Perempuan") : "Semua Pelanggan",
        tableTitle: "Peringkat Pelanggan",
        tableSubtitle: "Urut sesuai filter yang dipilih.",
        summary: [
          { label: "Total Nominal", value: formatRp(totalNom) },
          { label: "Jumlah Pelanggan", value: `${formatNumber(parsed.totalCustomers || items.length)} pelanggan` },
          { label: "Total Transaksi", value: `${formatNumber(totalOrd)} transaksi` },
          { label: "Rata-rata per Pelanggan", value: formatRp(avg) },
        ],
        leftAlignedColumns: [1, 2],
        headers: ["Peringkat", "Nama Pelanggan", "No. HP", "Transaksi", "Total Nominal"],
        rows: items.map((c, idx) => [
          idx + 1,
          c.nama || "Tanpa Nama",
          c.noHp || "-",
          c.totalOrder,
          formatRp(c.totalNominal),
        ]),
      };
    },
    [activeOutlet?.name, endDate, gender, parsed.totalCustomers, parsed.totalNominal, parsed.totalOrder, periodeLabel, startDate],
  );

  const exportPayload = useMemo(
    () => buildExportPayload(parsed.ranked),
    [buildExportPayload, parsed.ranked],
  );

  const prepareExportPayload = useCallback(async (): Promise<ExportReportPayload> => {
    if (!parsed.hasMore) return buildExportPayload(parsed.ranked);
    const collected: LoyaltyCustomer[] = [];
    let page = 1;
    while (page <= 20) {
      const qs = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        page: String(page),
        limit: "100",
      });
      if (gender) qs.set("jenis_kelamin", gender);
      const res = await dashFetch<Record<string, unknown>>(`report-customer/top?${qs.toString()}`);
      const pRaw = Array.isArray(res?.podium) ? (res.podium as Record<string, unknown>[]) : [];
      const oRaw = Array.isArray(res?.others) ? (res.others as Record<string, unknown>[]) : [];
      const batch = page === 1 ? [...pRaw, ...oRaw] : oRaw;
      if (batch.length === 0) break;
      collected.push(...batch.map((r, i) => parseLoyaltyCustomer(r, collected.length + i)));
      if (!res?.has_more) break;
      page += 1;
    }
    const sorted = sortCustomers(collected.length > 0 ? collected : parsed.ranked, sortMode);
    return buildExportPayload(sorted);
  }, [buildExportPayload, endDate, gender, parsed.hasMore, parsed.ranked, sortMode, startDate]);

  const handlePresetChange = (next: DatePreset) => {
    setPreset(next);
    if (next !== "custom") {
      const r = rangeFromPreset(next);
      setStartDate(r.startDate);
      setEndDate(r.endDate);
    }
  };

  const hasFilters = Boolean(gender || sortMode !== "nominal_desc");

  // Podium slot visual helper (Urutan podium 2 - 1 - 3 selaras loyalty_podium.dart)
  const podiumSlots: { customer: LoyaltyCustomer | undefined; rank: 1 | 2 | 3 }[] = [
    { customer: parsed.podium[1], rank: 2 },
    { customer: parsed.podium[0], rank: 1 },
    { customer: parsed.podium[2], rank: 3 },
  ];

  const drawerTotal = useMemo(
    () =>
      (drawer?.rows ?? []).reduce(
        (acc, r) => acc + pickNumber(r, ["total_akhir", "tr_total", "total"]),
        0,
      ),
    [drawer?.rows],
  );

  return (
    <div className="space-y-5">
      {/* Header Clean */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Loyalitas Pelanggan
          </h1>
          {reportSwitcher}
        </div>
        <div className="flex items-center gap-2">
          <ExportMenuButton
            payload={exportPayload}
            preparePayload={prepareExportPayload}
            disabled={loading || parsed.ranked.length === 0}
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

      {/* Bar Periode + Filter Gender & Urutan */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <SlidingSegmentedControl
            layoutId="loyalty-period-preset"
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

        <div className="flex flex-wrap items-center gap-2">
          <SlidingSegmentedControl
            layoutId="loyalty-gender-filter"
            variant="white"
            options={GENDER_OPTIONS}
            value={gender}
            onChange={setGender}
          />
          <select
            aria-label="Urutkan peringkat pelanggan"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="cursor-pointer rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-brand"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setGender("");
                setSortMode("nominal_desc");
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white h-9 px-2.5 text-xs font-semibold text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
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
          {/* Hero Ringkasan Performa (ramping lg:col-span-4) + Companion Grid */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <MotionCard index={0} className="lg:col-span-4">
              <div
                className={`relative h-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#be123c] via-[#d91c2b] to-[#b91c1c] p-4 text-white ${CARD_SHADOW_CLS}`}
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-black/10 blur-2xl" />
                <CardWatermark
                  variant="trophy"
                  className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 select-none text-white opacity-[0.14]"
                />

                <div className="relative z-10 flex h-full flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-bold text-white/95">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                          <Award className="h-3.5 w-3.5" />
                        </span>
                        <span>Total Nominal Pelanggan</span>
                      </div>
                      <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                        Peringkat
                      </span>
                    </div>

                    <div className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight tabular-nums">
                      {formatRp(parsed.totalNominal)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <Users className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-white/75">Pelanggan</div>
                        <div className="font-heading text-xs font-extrabold tabular-nums">
                          {formatNumber(parsed.totalCustomers)} orang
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
                          {formatNumber(parsed.totalOrder)} trx
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </MotionCard>

            {/* Kanan: 2-row proporsional (Top 1 Insight + Jumlah Pelanggan + Rata-rata) */}
            <div className="grid grid-cols-2 gap-3.5 lg:col-span-8">
              <MotionCard index={1} className="col-span-2">
                <button
                  type="button"
                  disabled={!parsed.top1}
                  onClick={() => parsed.top1 && void openCustomerDrawer(parsed.top1)}
                  className={`dash-card-interactive relative flex h-full min-h-[78px] w-full cursor-pointer items-center justify-between gap-4 overflow-hidden rounded-2xl border border-amber-200/85 bg-gradient-to-r from-amber-50/70 via-white to-white p-4 text-left disabled:cursor-default ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="crown"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-18 w-18 select-none text-amber-500 opacity-[0.08]"
                  />
                  <div className="relative z-10 flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                      <Crown className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                        Exclusive Insight · Pelanggan #1
                      </div>
                      <div className="mt-0.5 truncate font-heading text-base font-extrabold text-slate-900 sm:text-lg">
                        {parsed.top1 ? parsed.top1.nama : "Belum ada data"}
                      </div>
                      {parsed.top1 && (
                        <div className="text-xs font-medium text-slate-500">
                          {formatNumber(parsed.top1.totalOrder)} transaksi · {formatRp(parsed.top1.totalNominal)} ·{" "}
                          <span className="font-bold text-amber-700">{parsed.top1Share}% dari total nominal</span>
                        </div>
                      )}
                    </div>
                  </div>
                  {parsed.top1 && <ChevronRight className="relative z-10 h-4 w-4 shrink-0 text-amber-600" />}
                </button>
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
                    <span className="text-[11px] font-semibold text-slate-400">Aktivitas</span>
                  </div>
                  <div className="relative z-10 mt-2.5">
                    <div className="text-xs font-semibold text-slate-500">Total Transaksi</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-blue-600">
                      {formatNumber(parsed.totalOrder)} nota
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
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <TrendingUp className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">Per pelanggan</span>
                  </div>
                  <div className="relative z-10 mt-2.5">
                    <div className="text-xs font-semibold text-slate-500">Rata-rata Belanja</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-emerald-600">
                      {formatRp(parsed.avgNominal)}
                    </div>
                  </div>
                </div>
              </MotionCard>
            </div>
          </section>

          {parsed.podium.length === 0 ? (
            <div
              className={`rounded-2xl border border-slate-200/85 bg-white p-12 text-center text-xs font-medium text-slate-500 ${CARD_SHADOW_CLS}`}
            >
              Belum ada data loyalitas pelanggan pada periode ini.
            </div>
          ) : (
            <>
              {/* Podium 3 Besar (Urutan 2 - 1 - 3 selaras loyalty_podium.dart mobile) */}
              <MotionSection delay={0.08}>
                <section
                  className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white pt-5 ${CARD_SHADOW_CLS}`}
                >
                  <div className="mb-4 flex items-center justify-between gap-3 px-5">
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/images/laporan/loyalitas.webp" alt="" className="h-9 w-9 object-contain" />
                      <div>
                        <h2 className="font-heading text-sm font-extrabold text-slate-900">
                          Podium 3 Besar
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500">
                          Klik pelanggan untuk melihat rincian transaksinya
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 items-end gap-3 px-5 sm:grid-cols-3">
                    {podiumSlots.map(({ customer, rank }) => {
                      if (!customer) {
                        return <div key={`empty-${rank}`} className="hidden sm:block" />;
                      }
                      const isFirst = rank === 1;
                      const palette =
                        rank === 1
                          ? {
                              ring: "border-amber-400",
                              pedestal: "from-amber-400/35 to-amber-100/40 h-24",
                            }
                          : rank === 2
                            ? {
                                ring: "border-slate-400",
                                pedestal: "from-slate-300/45 to-slate-100/40 h-18",
                              }
                            : {
                                ring: "border-orange-300",
                                pedestal: "from-orange-300/40 to-orange-100/35 h-14",
                              };

                      return (
                        <button
                          key={`${customer.id}-${rank}`}
                          type="button"
                          onClick={() => void openCustomerDrawer(customer)}
                          className="group flex cursor-pointer flex-col items-center text-center transition hover:-translate-y-0.5"
                        >
                          <div className="relative mb-2">
                            {isFirst && (
                              <Crown className="mx-auto mb-1 h-5 w-5 text-amber-500 drop-shadow-xs" />
                            )}
                            <CustomerAvatar
                              gender={customer.jenisKelamin}
                              className={`border-2 shadow-sm ${isFirst ? "h-18 w-18" : "h-15 w-15"} ${palette.ring}`}
                            />
                          </div>

                          <div className="max-w-full truncate px-2 font-heading text-sm font-extrabold text-slate-900 group-hover:text-brand">
                            {customer.nama}
                          </div>
                          <div className="mt-0.5 font-heading text-sm font-extrabold tabular-nums text-brand">
                            {formatRp(customer.totalNominal)}
                          </div>
                          <div className="mb-3 text-[11px] font-semibold text-slate-500">
                            {formatNumber(customer.totalOrder)} transaksi
                          </div>

                          <div
                            className={`flex w-full items-center justify-center rounded-t-2xl bg-gradient-to-b ${palette.pedestal}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={`/images/laporan/medal_${rank}.webp`}
                              alt={`Peringkat ${rank}`}
                              className={`object-contain ${isFirst ? "h-16" : rank === 2 ? "h-13" : "h-11"}`}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </MotionSection>

              {/* Peringkat Selanjutnya (Rank 4+) */}
              {parsed.others.length > 0 && (
                <MotionSection delay={0.14}>
                  <section
                    className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                          <Users className="h-4 w-4" />
                        </span>
                        <div>
                          <h2 className="font-heading text-sm font-extrabold text-slate-900">
                            Peringkat Selanjutnya
                          </h2>
                          <p className="text-[11px] font-medium text-slate-500">
                            {formatNumber(parsed.others.length)} pelanggan lainnya · klik untuk detail transaksi
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {parsed.others.map((item, idx) => {
                        const rank = idx + 4;
                        return (
                          <button
                            key={`${item.id}-${rank}`}
                            type="button"
                            onClick={() => void openCustomerDrawer(item)}
                            className="dash-row-hover flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-3 text-left text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 font-heading text-xs font-extrabold tabular-nums text-slate-600">
                                {rank}
                              </span>
                              <CustomerAvatar gender={item.jenisKelamin} className="h-9 w-9" />
                              <div className="min-w-0">
                                <div className="truncate font-heading text-sm font-extrabold text-slate-900">
                                  {item.nama}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500">
                                  {item.noHp || "—"}
                                  {item.jenisKelamin ? ` · ${item.jenisKelamin}` : ""}
                                </div>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-3 tabular-nums">
                              <div className="text-right">
                                <div className="font-heading text-sm font-extrabold text-slate-900">
                                  {formatRp(item.totalNominal)}
                                </div>
                                <div className="text-[11px] font-semibold text-slate-500">
                                  {formatNumber(item.totalOrder)} transaksi
                                </div>
                              </div>
                              <ChevronRight className="h-4 w-4 text-slate-400" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </MotionSection>
              )}
            </>
          )}
        </>
      )}

      {/* Drawer Detail Transaksi Pelanggan (selaras customer_transaction_detail_screen.dart) */}
      <AnimatePresence>
        {drawer && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Detail Transaksi Pelanggan"
          >
            <motion.button
              type="button"
              aria-label="Tutup detail pelanggan"
              onClick={() => setDrawer(null)}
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
                <CustomerAvatar gender={drawer.customer.jenisKelamin} className="h-10 w-10" />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-heading text-base font-extrabold text-slate-900">
                    {drawer.customer.nama}
                  </h3>
                  <p className="text-xs font-medium text-slate-500">
                    {drawer.customer.noHp ? `${drawer.customer.noHp} · ` : ""}
                    {periodeLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawer(null)}
                  aria-label="Tutup"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3 text-xs">
                <div>
                  <div className="text-[11px] font-medium text-slate-500">Total Belanja</div>
                  <div className="mt-0.5 font-heading text-sm font-extrabold tabular-nums text-brand">
                    {formatRp(drawer.loading ? drawer.customer.totalNominal : drawerTotal)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-medium text-slate-500">Transaksi Aktif</div>
                  <div className="mt-0.5 font-heading text-sm font-extrabold tabular-nums text-slate-900">
                    {formatNumber(drawer.loading ? drawer.customer.totalOrder : drawer.rows.length)} nota
                  </div>
                </div>
              </div>

              <div className="dash-scroll flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
                {drawer.loading ? (
                  <div className="py-10 text-center font-medium text-slate-500">
                    Memuat transaksi pelanggan...
                  </div>
                ) : drawer.error ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 font-medium text-amber-800">
                    {drawer.error}
                  </div>
                ) : drawer.rows.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center font-medium text-slate-500">
                    Tidak ada transaksi non-batal pada periode ini.
                  </div>
                ) : (
                  drawer.rows.map((r, idx) => {
                    const id = pickString(r, ["id", "tr_id", "trx_id"], `#${idx + 1}`);
                    const statusOrder = pickString(r, ["status_order", "tr_status_order"], "—");
                    const statusBayar = pickString(r, ["status_pembayaran", "tr_status_pembayaran"], "—");
                    const total = pickNumber(r, ["total_akhir", "tr_total", "total"]);
                    const metode = pickString(r, ["metode_pembayaran", "metode"], "");
                    const createdAt = pickString(r, ["created_at", "tr_created"], "");
                    return (
                      <div
                        key={`${id}-${idx}`}
                        className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-mono text-xs font-extrabold text-slate-900">{id}</div>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10.5px] font-bold text-blue-700">
                                {statusOrder}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                                  statusBayar.toLowerCase() === "lunas"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {statusBayar}
                              </span>
                            </div>
                          </div>
                          <span className="shrink-0 font-heading text-sm font-extrabold tabular-nums text-slate-900">
                            {formatRp(total)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-t border-slate-200/60 pt-1.5 text-[11px] font-medium text-slate-500">
                          <span>{metode || "—"}</span>
                          <span>{createdAt ? formatDateTimeID(createdAt) : "—"}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex justify-end border-t border-slate-200 bg-slate-50/60 px-5 py-3">
                <button
                  type="button"
                  onClick={() => setDrawer(null)}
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
