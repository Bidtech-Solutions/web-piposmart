"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  CreditCard,
  PieChart,
  RefreshCw,
  RotateCcw,
  Search,
  Users,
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

type PiutangTab = "jatuh_tempo" | "belum_jatuh_tempo";

const PIUTANG_TABS = [
  { id: "jatuh_tempo", label: "Jatuh Tempo" },
  { id: "belum_jatuh_tempo", label: "Belum Jatuh Tempo" },
] as const;

type PiutangRow = {
  id: string;
  nota: string;
  pelanggan: string;
  phone: string;
  totalNota: number;
  sudahBayar: number;
  sisaPiutang: number;
  tanggalMasuk: string;
  tanggalEstimasi: string;
  isJatuhTempo: boolean;
};

function parsePiutangItem(row: Record<string, unknown>, isJatuhTempo: boolean, idx: number): PiutangRow {
  const pel = (row.pelanggan ?? row.Pelanggan ?? {}) as Record<string, unknown>;
  const namaPel =
    typeof row.pelanggan === "string"
      ? row.pelanggan
      : pickString(pel, ["pl_nama", "nama", "name"], "") ||
        pickString(row, ["pelanggan_nama", "nama_pelanggan", "customer_name"], "Tanpa Nama");
  const phone =
    pickString(pel, ["pl_nohp", "no_hp", "phone"], "") ||
    pickString(row, ["pelanggan_nohp", "no_hp"], "");
  const totalNota = pickNumber(row, ["tr_total", "total_nota", "total"]);
  const sudahBayar = pickNumber(row, ["dp_amount", "sudah_bayar", "total_bayar"]);
  const sisaRaw =
    row.sisa_bayar !== undefined || row.sisa_piutang !== undefined
      ? pickNumber(row, ["sisa_bayar", "sisa_piutang"])
      : Math.max(0, totalNota - sudahBayar);

  return {
    id: pickString(row, ["tr_id", "id"], `piutang-${isJatuhTempo ? "jt" : "bjt"}-${idx}`),
    nota: pickString(row, ["tr_invoice", "nota", "nomor_nota", "invoice"], "—"),
    pelanggan: namaPel,
    phone,
    totalNota,
    sudahBayar,
    sisaPiutang: sisaRaw,
    tanggalMasuk: pickString(row, ["tr_created", "tanggal_masuk", "created_at"], ""),
    tanggalEstimasi: pickString(row, ["tr_estimate", "tanggal_estimasi", "estimate"], ""),
    isJatuhTempo,
  };
}

export default function PiutangReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  // Default Minggu Ini selaras laporan_piutang_screen.dart mobile
  const initialRange = rangeFromPreset("week");
  const [preset, setPreset] = useState<DatePreset>("week");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);

  const [activeTab, setActiveTab] = useState<PiutangTab>("jatuh_tempo");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [nonce, setNonce] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [raw, setRaw] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let alive = true;
    const qs = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
      status: activeTab,
      page: "1",
      limit: "100",
    });
    if (search) qs.set("search", search);

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await dashFetch<Record<string, unknown>>(`finance/report-piutang?${qs.toString()}`);
        if (alive) setRaw(res);
      } catch (err) {
        if (alive) {
          setRaw(null);
          setError(err instanceof Error ? err.message : "Gagal memuat laporan piutang.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, activeTab, search, nonce]);

  const parsed = useMemo(() => {
    const sum = ((raw?.summary ?? {}) as Record<string, unknown>);
    const jtRaw = Array.isArray(raw?.jatuh_tempo) ? (raw.jatuh_tempo as Record<string, unknown>[]) : [];
    const bjtRaw = Array.isArray(raw?.belum_jatuh_tempo)
      ? (raw.belum_jatuh_tempo as Record<string, unknown>[])
      : [];

    const jtList = jtRaw.map((r, i) => parsePiutangItem(r, true, i)).filter((x) => x.sisaPiutang > 0);
    const bjtList = bjtRaw.map((r, i) => parsePiutangItem(r, false, i)).filter((x) => x.sisaPiutang > 0);

    const totalJatuhTempo =
      sum.total_jatuh_tempo !== undefined
        ? pickNumber(sum, ["total_jatuh_tempo"])
        : jtList.reduce((acc, x) => acc + x.sisaPiutang, 0);
    const totalBelumJatuhTempo =
      sum.total_belum_jatuh_tempo !== undefined
        ? pickNumber(sum, ["total_belum_jatuh_tempo"])
        : bjtList.reduce((acc, x) => acc + x.sisaPiutang, 0);

    const countJatuhTempo =
      sum.count_jatuh_tempo !== undefined ? pickNumber(sum, ["count_jatuh_tempo"]) : jtList.length;
    const countBelumJatuhTempo =
      sum.count_belum_jatuh_tempo !== undefined
        ? pickNumber(sum, ["count_belum_jatuh_tempo"])
        : bjtList.length;

    const visibleRows = activeTab === "jatuh_tempo" ? jtList : bjtList;
    const uniqueCustomersVisible = new Set(visibleRows.map((r) => r.pelanggan.trim().toLowerCase())).size;

    return {
      totalPiutang: totalJatuhTempo + totalBelumJatuhTempo,
      totalJatuhTempo,
      totalBelumJatuhTempo,
      countJatuhTempo,
      countBelumJatuhTempo,
      totalTransaksi: countJatuhTempo + countBelumJatuhTempo,
      visibleRows,
      uniqueCustomersVisible,
    };
  }, [activeTab, raw]);

  const periodRangeLabel = useMemo(
    () => (startDate === endDate ? formatDateID(startDate) : `${formatDateID(startDate)} - ${formatDateID(endDate)}`),
    [startDate, endDate],
  );

  // Export PDF & Excel 100% sesuai laporan_piutang_screen.dart mobile (6 kolom)
  const buildMobilePiutangExport = useCallback(
    (rows: PiutangRow[]): ExportReportPayload => {
      const uniqueCust = new Set(rows.map((r) => r.pelanggan.trim().toLowerCase())).size;
      const jtTotal = rows.filter((r) => r.isJatuhTempo).reduce((s, r) => s + r.sisaPiutang, 0);
      const bjtTotal = rows.filter((r) => !r.isJatuhTempo).reduce((s, r) => s + r.sisaPiutang, 0);

      return {
        filename: `piposmart-laporan-piutang-${startDate}_${endDate}`,
        title: "Laporan Piutang Pelanggan",
        outletName: activeOutlet?.name,
        periodLabel: periodRangeLabel,
        filterLabel: search || (activeTab === "jatuh_tempo" ? "Jatuh Tempo" : "Belum Jatuh Tempo"),
        summary: [
          { label: "Jumlah Pelanggan", value: `${formatNumber(uniqueCust)} pelanggan` },
          { label: "Jumlah Transaksi", value: `${formatNumber(rows.length)} transaksi` },
          { label: "Jatuh Tempo", value: formatRp(jtTotal || parsed.totalJatuhTempo) },
          { label: "Belum Jatuh Tempo", value: formatRp(bjtTotal || parsed.totalBelumJatuhTempo) },
        ],
        tableTitle: "Detail Piutang Pelanggan",
        tableSubtitle: "Status piutang pelanggan pada periode aktif.",
        leftAlignedColumns: [0, 1],
        headers: ["Pelanggan", "Nota", "Piutang", "Masuk", "Estimasi", "Sisa Piutang"],
        rows: rows.map((item) => [
          item.pelanggan,
          item.nota,
          item.isJatuhTempo ? "Tempo" : "Aktif",
          item.tanggalMasuk ? formatDateID(item.tanggalMasuk) : "—",
          item.tanggalEstimasi ? formatDateID(item.tanggalEstimasi) : "—",
          formatRp(item.sisaPiutang),
        ]),
      };
    },
    [
      activeOutlet?.name,
      activeTab,
      endDate,
      parsed.totalBelumJatuhTempo,
      parsed.totalJatuhTempo,
      periodRangeLabel,
      search,
      startDate,
    ],
  );

  const baseExportPayload = useMemo(
    () => buildMobilePiutangExport(parsed.visibleRows),
    [buildMobilePiutangExport, parsed.visibleRows],
  );

  const preparePiutangExportPayload = useCallback(async (): Promise<ExportReportPayload> => {
    const allRows: PiutangRow[] = [];
    for (let page = 1; page <= 20; page++) {
      const qs = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        status: activeTab,
        page: String(page),
        limit: "100",
      });
      if (search) qs.set("search", search);
      const res = await dashFetch<Record<string, unknown>>(`finance/report-piutang?${qs.toString()}`).catch(
        () => null,
      );
      if (!res) break;
      const arr =
        activeTab === "jatuh_tempo"
          ? ((res.jatuh_tempo as Record<string, unknown>[] | undefined) ?? [])
          : ((res.belum_jatuh_tempo as Record<string, unknown>[] | undefined) ?? []);
      const mapped = arr
        .map((r, i) => parsePiutangItem(r, activeTab === "jatuh_tempo", allRows.length + i))
        .filter((x) => x.sisaPiutang > 0);
      allRows.push(...mapped);
      if (arr.length === 0 || !res.has_more) break;
    }
    return buildMobilePiutangExport(allRows.length > 0 ? allRows : parsed.visibleRows);
  }, [activeTab, buildMobilePiutangExport, endDate, parsed.visibleRows, search, startDate]);

  const hasActiveFilter = Boolean(search || preset !== "week");

  function resetFilters() {
    const r = rangeFromPreset("week");
    setPreset("week");
    setStartDate(r.startDate);
    setEndDate(r.endDate);
    setSearchInput("");
    setSearch("");
  }

  return (
    <div className="space-y-6">
      {/* Header Clean */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Laporan Piutang Pelanggan
          </h1>
          {reportSwitcher}
        </div>

        <div className="flex items-center gap-2">
          <ExportMenuButton
            payload={baseExportPayload}
            preparePayload={preparePiutangExportPayload}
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
          <SlidingSegmentedControl
            layoutId="piutang-period-pill"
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

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200/85 bg-white h-9 px-3 text-xs font-bold text-slate-700 ${CARD_SHADOW_CLS}`}
            >
              <CalendarDays className="h-3.5 w-3.5 text-brand" />
              <span>{periodRangeLabel}</span>
            </span>
            <div className="relative min-w-[200px] sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari pelanggan / nomor nota..."
                className="w-full rounded-xl border border-slate-200 bg-white h-9 pl-8 pr-3 text-xs font-medium text-slate-900 shadow-2xs outline-none focus:border-brand"
              />
            </div>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white h-9 px-2.5 text-xs font-semibold text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand"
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
        <AnalyticsSkeleton cards={4} withChart={false} withTable />
      ) : (
        <>
          {/* BLOK 1: HERO TOTAL SISA PIUTANG (RAMPING lg:col-span-4, WATERMARK TENGAH KANAN) */}
          <section className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
            <MotionCard index={0} className="lg:col-span-4">
              <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#D91E3C] to-[#A3162D] p-4 text-white shadow-[0_10px_24px_-10px_rgba(201,28,57,0.42)]">
                <CreditCard
                  className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 text-white/14"
                  strokeWidth={1.4}
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/18">
                        <CreditCard className="h-3.5 w-3.5 text-white" />
                      </span>
                      Total Sisa Piutang
                    </span>
                    <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                      {formatNumber(parsed.totalTransaksi)} Nota
                    </span>
                  </div>
                  <div className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight tabular-nums text-white">
                    {formatRp(parsed.totalPiutang)}
                  </div>
                </div>

                <div className="relative z-10 mt-3 grid grid-cols-2 gap-3 border-t border-white/20 pt-2.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/16">
                      <AlertTriangle className="h-3.5 w-3.5 text-white" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-white/75">Jatuh Tempo</div>
                      <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                        {formatNumber(parsed.countJatuhTempo)} nota
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/16">
                      <Clock className="h-3.5 w-3.5 text-white" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-white/75">Belum Jatuh Tempo</div>
                      <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                        {formatNumber(parsed.countBelumJatuhTempo)} nota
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
                    variant="alert"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-18 w-18 select-none text-brand opacity-[0.06]"
                  />
                  <div className="relative z-10 flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <AlertTriangle className="h-5 w-5" strokeWidth={2.1} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-500">Piutang Jatuh Tempo</div>
                      <div className="mt-0.5 font-heading text-lg font-extrabold tabular-nums text-brand">
                        {formatRp(parsed.totalJatuhTempo)}
                      </div>
                    </div>
                  </div>
                  <div className="relative z-10 shrink-0 text-right">
                    <div className="font-heading text-sm font-extrabold tabular-nums text-slate-900">
                      {formatNumber(parsed.countJatuhTempo)} transaksi
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">Perlu segera ditagih</div>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={2}>
                <div className={`dash-card-interactive relative flex h-full min-h-[78px] items-center gap-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 ${CARD_SHADOW_CLS}`}>
                  <CardWatermark
                    variant="clock"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.045]"
                  />
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Clock className="h-4.5 w-4.5" strokeWidth={2.1} />
                  </span>
                  <div className="relative z-10 min-w-0">
                    <div className="text-xs font-bold text-slate-500">Belum Jatuh Tempo</div>
                    <div className="mt-0.5 truncate font-heading text-base font-extrabold tabular-nums text-emerald-600">
                      {formatRp(parsed.totalBelumJatuhTempo)}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {formatNumber(parsed.countBelumJatuhTempo)} transaksi aktif
                    </div>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={3}>
                <div className={`dash-card-interactive relative flex h-full min-h-[78px] items-center gap-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 ${CARD_SHADOW_CLS}`}>
                  <CardWatermark
                    variant="users"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.045]"
                  />
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Users className="h-4.5 w-4.5" strokeWidth={2.1} />
                  </span>
                  <div className="relative z-10 min-w-0">
                    <div className="text-xs font-bold text-slate-500">Pelanggan di Tab Ini</div>
                    <div className="mt-0.5 truncate font-heading text-base font-extrabold tabular-nums text-slate-900">
                      {formatNumber(parsed.uniqueCustomersVisible)} pelanggan
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {formatNumber(parsed.visibleRows.length)} nota belum lunas
                    </div>
                  </div>
                </div>
              </MotionCard>
            </div>
          </section>

          {/* BLOK 1.5: GRAFIK RINCIAN PIUTANG (SELARAS piutang_rincian_card.dart MOBILE) */}
          {(() => {
            const total = parsed.totalPiutang;
            const pctTempo = total > 0 ? Math.round((parsed.totalJatuhTempo / total) * 100) : 0;
            const pctBelum = total > 0 ? 100 - pctTempo : 0;
            const circ = 2 * Math.PI * 38;
            const offTempo = circ * (1 - pctTempo / 100);
            const offBelum = circ * (1 - pctBelum / 100);

            return (
              <MotionSection delay={0.07}>
                <section className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                        <PieChart className="h-4.5 w-4.5" strokeWidth={2.1} />
                      </span>
                      <div>
                        <h2 className="font-heading text-sm font-extrabold text-slate-900">
                          Grafik Rincian Piutang
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500">
                          Proporsi nilai piutang jatuh tempo vs belum jatuh tempo
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-slate-600">
                      Total {formatNumber(parsed.totalTransaksi)} nota
                    </span>
                  </div>

                  <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
                    {/* 2 Progress Ring Gauges (Mobile PiutangRingPainter style) */}
                    <div className="grid grid-cols-2 gap-3.5 md:col-span-6">
                      <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-slate-50/55 p-4 text-center">
                        <div className="relative h-24 w-24">
                          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                            <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="9" className="text-slate-200" />
                            <circle
                              cx="50"
                              cy="50"
                              r="38"
                              fill="none"
                              stroke="#E51418"
                              strokeWidth="9"
                              strokeLinecap="round"
                              strokeDasharray={circ}
                              strokeDashoffset={offTempo}
                              className="transition-all duration-500"
                            />
                          </svg>
                          <span className="absolute inset-0 flex items-center justify-center font-heading text-lg font-extrabold tabular-nums text-slate-900">
                            {pctTempo}%
                          </span>
                        </div>
                        <div className="mt-2 font-heading text-xs font-extrabold text-slate-900">
                          Jatuh Tempo
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">
                          {formatNumber(parsed.countJatuhTempo)} nota
                        </div>
                      </div>

                      <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-slate-50/55 p-4 text-center">
                        <div className="relative h-24 w-24">
                          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                            <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="9" className="text-slate-200" />
                            <circle
                              cx="50"
                              cy="50"
                              r="38"
                              fill="none"
                              stroke="#FF8A1F"
                              strokeWidth="9"
                              strokeLinecap="round"
                              strokeDasharray={circ}
                              strokeDashoffset={offBelum}
                              className="transition-all duration-500"
                            />
                          </svg>
                          <span className="absolute inset-0 flex items-center justify-center font-heading text-lg font-extrabold tabular-nums text-slate-900">
                            {pctBelum}%
                          </span>
                        </div>
                        <div className="mt-2 font-heading text-xs font-extrabold text-slate-900">
                          Belum Jatuh Tempo
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">
                          {formatNumber(parsed.countBelumJatuhTempo)} nota
                        </div>
                      </div>
                    </div>

                    {/* Bar Perbandingan Nominal */}
                    <div className="space-y-3.5 text-xs md:col-span-6">
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-bold text-slate-700">
                            <span className="h-2.5 w-2.5 rounded-full bg-brand" />
                            Jatuh Tempo
                          </span>
                          <span className="font-heading text-sm font-extrabold tabular-nums text-brand">
                            {formatRp(parsed.totalJatuhTempo)}
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                          <div
                            className="h-full rounded-full bg-brand transition-all duration-500"
                            style={{ width: `${Math.max(pctTempo > 0 ? 4 : 0, pctTempo)}%` }}
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-bold text-slate-700">
                            <span className="h-2.5 w-2.5 rounded-full bg-[#FF8A1F]" />
                            Belum Jatuh Tempo
                          </span>
                          <span className="font-heading text-sm font-extrabold tabular-nums text-[#D97706]">
                            {formatRp(parsed.totalBelumJatuhTempo)}
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                          <div
                            className="h-full rounded-full bg-[#FF8A1F] transition-all duration-500"
                            style={{ width: `${Math.max(pctBelum > 0 ? 4 : 0, pctBelum)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </MotionSection>
            );
          })()}

          {/* BLOK 2: TAB JATUH TEMPO / BELUM JATUH TEMPO + DAFTAR PIUTANG PELANGGAN */}
          <MotionSection delay={0.1} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SlidingSegmentedControl
                layoutId="piutang-status-tab"
                variant="white"
                options={PIUTANG_TABS}
                value={activeTab}
                onChange={setActiveTab}
              />
              <span className="text-xs font-semibold text-slate-500">
                Menampilkan {formatNumber(parsed.visibleRows.length)} tagihan
              </span>
            </div>

            <section className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
              {parsed.visibleRows.length === 0 ? (
                <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-10 text-center">
                  <div className="font-heading text-sm font-extrabold text-slate-800">
                    Tidak ada piutang {activeTab === "jatuh_tempo" ? "jatuh tempo" : "belum jatuh tempo"}
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-500">
                    Semua tagihan pada kategori dan periode ini sudah lunas atau belum ada catatan.
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                      <tr>
                        <th className="px-3.5 py-3 font-bold">Pelanggan</th>
                        <th className="px-3.5 py-3 font-bold">Nota</th>
                        <th className="px-3.5 py-3 font-bold">Status</th>
                        <th className="px-3.5 py-3 font-bold">Masuk</th>
                        <th className="px-3.5 py-3 font-bold">Estimasi</th>
                        <th className="px-3.5 py-3 font-bold">Total Nota</th>
                        <th className="px-3.5 py-3 font-bold">Sudah Bayar</th>
                        <th className="px-3.5 py-3 font-bold">Sisa Piutang</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {parsed.visibleRows.map((item) => (
                        <tr key={item.id} className="dash-row-hover">
                          <td className="px-3.5 py-3">
                            <div className="font-bold text-slate-900">{item.pelanggan}</div>
                            {item.phone && (
                              <div className="text-[11px] font-medium text-slate-400">{item.phone}</div>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 font-mono font-bold text-slate-700">
                            {item.nota}
                          </td>
                          <td className="px-3.5 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                item.isJatuhTempo
                                  ? "bg-rose-50 text-brand"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {item.isJatuhTempo ? "Tempo" : "Aktif"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 font-medium text-slate-600">
                            {item.tanggalMasuk ? formatDateID(item.tanggalMasuk) : "—"}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 font-semibold text-slate-700">
                            {item.tanggalEstimasi ? formatDateID(item.tanggalEstimasi) : "—"}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 font-semibold text-slate-600">
                            {formatRp(item.totalNota)}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 font-semibold text-emerald-600">
                            {formatRp(item.sudahBayar)}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 font-extrabold text-brand">
                            {formatRp(item.sisaPiutang)}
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
    </div>
  );
}
