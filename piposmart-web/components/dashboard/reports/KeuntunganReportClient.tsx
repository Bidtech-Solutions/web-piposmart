"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CircleDollarSign,
  CreditCard,
  PieChart,
  Receipt,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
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
import { CHART_COLORS, DONUT_PALETTE } from "@/lib/dashboard/report-utils";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

const PERIOD_PRESETS = [
  { id: "today", label: "Hari Ini" },
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "year", label: "Tahun Ini" },
  { id: "custom", label: "Rentang Tanggal" },
] as const;

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function previousEqualRange(startYmd: string, endYmd: string): { prevStart: string; prevEnd: string } | null {
  const sParts = startYmd.split("-").map(Number);
  const eParts = endYmd.split("-").map(Number);
  if (sParts.length !== 3 || eParts.length !== 3) return null;
  const start = new Date(sParts[0], sParts[1] - 1, sParts[2]);
  const end = new Date(eParts[0], eParts[1] - 1, eParts[2]);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const msPerDay = 86_400_000;
  const spanDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / msPerDay) + 1);
  const prevEnd = new Date(start.getTime() - msPerDay);
  const prevStart = new Date(prevEnd.getTime() - (spanDays - 1) * msPerDay);
  return { prevStart: toYmd(prevStart), prevEnd: toYmd(prevEnd) };
}

export default function KeuntunganReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  // Default Hari Ini selaras laporan_keuntungan_screen.dart mobile
  const initialRange = rangeFromPreset("today");
  const [preset, setPreset] = useState<DatePreset>("today");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [nonce, setNonce] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [periodRaw, setPeriodRaw] = useState<Record<string, unknown> | null>(null);
  const [plRaw, setPlRaw] = useState<Record<string, unknown> | null>(null);
  const [prevPlRaw, setPrevPlRaw] = useState<Record<string, unknown> | null>(null);
  const [detail, setDetail] = useState<FinanceDetailTarget | null>(null);
  const closeDetail = useCallback(() => setDetail(null), []);

  // Selaras keuntungan_data.dart mobile: gabungan period-summary + report-profit-loss + periode sebelumnya
  useEffect(() => {
    let alive = true;
    const qs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;
    const prevRange = previousEqualRange(startDate, endDate);
    const prevQs = prevRange
      ? `start_date=${encodeURIComponent(prevRange.prevStart)}&end_date=${encodeURIComponent(prevRange.prevEnd)}`
      : null;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [period, pl, prevPl] = await Promise.all([
          dashFetch<Record<string, unknown>>(`finance/report-omset/period-summary?${qs}`).catch(() => null),
          dashFetch<Record<string, unknown>>(`finance/report-profit-loss?${qs}`),
          prevQs
            ? dashFetch<Record<string, unknown>>(`finance/report-profit-loss?${prevQs}`).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (!alive) return;
        setPeriodRaw(period);
        setPlRaw(pl);
        setPrevPlRaw(prevPl);
      } catch (err) {
        if (alive) {
          setPeriodRaw(null);
          setPlRaw(null);
          setPrevPlRaw(null);
          setError(err instanceof Error ? err.message : "Gagal memuat laporan keuntungan.");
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
    const keu = ((periodRaw?.keuangan ?? {}) as Record<string, unknown>);
    const trx = ((periodRaw?.transaksi ?? {}) as Record<string, unknown>);
    const sum = ((plRaw?.summary ?? plRaw ?? {}) as Record<string, unknown>);

    // Prioritaskan key asli Go API (total_income, total_expense, total_deposit_topup, total_refund)
    const pendapatanKotor =
      pickNumber(sum, ["total_income", "total_pendapatan", "pendapatan_kotor"]) ||
      pickNumber(keu, ["pendapatan_kotor"]);
    const bebanOperasional = pickNumber(sum, [
      "total_expense",
      "beban_operasional",
      "total_pengeluaran",
      "pengeluaran",
    ]);
    // Nota batal sudah tidak dihitung dalam pendapatan kotor (total_income),
    // sehingga pendapatan bersih = pendapatan kotor - beban operasional
    const pendapatanBersih = pendapatanKotor - bebanOperasional;
    const marginPct =
      pendapatanKotor > 0 ? Number(((pendapatanBersih / pendapatanKotor) * 100).toFixed(1)) : 0;

    // Pembanding periode sebelumnya dengan panjang hari sama
    let prevNet: number | null = null;
    if (prevPlRaw) {
      const prevSum = ((prevPlRaw.summary ?? prevPlRaw) as Record<string, unknown>);
      const prevInc = pickNumber(prevSum, ["total_income", "total_pendapatan", "pendapatan_kotor"]);
      const prevExp = pickNumber(prevSum, [
        "total_expense",
        "beban_operasional",
        "total_pengeluaran",
        "pengeluaran",
      ]);
      prevNet = prevInc - prevExp;
    }
    const deltaNominal = prevNet !== null ? pendapatanBersih - prevNet : null;
    const deltaPct =
      prevNet !== null && prevNet !== 0
        ? Number((((pendapatanBersih - prevNet) / Math.abs(prevNet)) * 100).toFixed(1))
        : null;

    const piutangDp = pickNumber(keu, ["total_dp", "piutang_dp"]);
    const piutangBelumLunas = pickNumber(keu, ["total_belum_lunas", "piutang_belum_lunas"]);
    const piutangTotal = piutangDp + piutangBelumLunas;
    const topUpDeposit =
      pickNumber(sum, ["total_deposit_topup"]) || pickNumber(keu, ["top_up_deposit", "total_deposit"]);
    const pembatalan =
      pickNumber(sum, ["total_refund"]) ||
      pickNumber(keu, ["pembatalan", "total_batal", "total_batal_lunas"]);

    const totalTransaksi = pickNumber(trx, ["total"]) || pickNumber(sum, ["total_transaksi"]);
    const transaksiSelesai = pickNumber(trx, ["selesai", "lunas"]);
    const transaksiBelumLunas = pickNumber(trx, ["belum_lunas"]);

    // Sesuai keuntungan_data.dart: filter metode pembayaran yang mengandung "top up"
    // karena Top Up Deposit ditampilkan terpisah
    const metodeList = (
      Array.isArray(plRaw?.metode_pembayaran) ? (plRaw.metode_pembayaran as Record<string, unknown>[]) : []
    )
      .map((m, idx) => ({
        nama: pickString(m, ["nama", "metode_nama", "metode"], `Metode ${idx + 1}`),
        total: pickNumber(m, ["nominal", "total", "total_masuk"]),
      }))
      .filter((m) => !m.nama.toLowerCase().includes("top up"))
      .sort((a, b) => b.total - a.total);

    // Go API menggunakan detail_pengeluaran; fallback kategori_pengeluaran
    const katRaw = Array.isArray(plRaw?.detail_pengeluaran)
      ? (plRaw.detail_pengeluaran as Record<string, unknown>[])
      : Array.isArray(plRaw?.kategori_pengeluaran)
        ? (plRaw.kategori_pengeluaran as Record<string, unknown>[])
        : [];
    const kategoriList = katRaw
      .map((k, idx) => ({
        id: pickString(k, ["id", "id_kategori", "kategori_id"], `kat-${idx}`),
        nama: pickString(k, ["nama", "nama_kategori", "kategori", "category_name"], `Kategori ${idx + 1}`),
        total: pickNumber(k, ["nominal", "total", "total_biaya", "total_nominal"]),
      }))
      .sort((a, b) => b.total - a.total);

    // Go API menggunakan detail_pendapatan; fallback harian
    const harianRaw = Array.isArray(plRaw?.detail_pendapatan)
      ? (plRaw.detail_pendapatan as Record<string, unknown>[])
      : Array.isArray(plRaw?.harian)
        ? (plRaw.harian as Record<string, unknown>[])
        : [];
    const harianList = harianRaw
      .map((h, idx) => {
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
          pemasukan,
          pengeluaran,
          laba,
        };
      })
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

    const totalMetode = metodeList.reduce((acc, m) => acc + m.total, 0);
    const totalKat = kategoriList.reduce((acc, k) => acc + k.total, 0);

    return {
      pendapatanBersih,
      pendapatanKotor,
      bebanOperasional,
      marginPct,
      prevNet,
      deltaNominal,
      deltaPct,
      piutangDp,
      piutangBelumLunas,
      piutangTotal,
      topUpDeposit,
      pembatalan,
      totalTransaksi,
      transaksiSelesai,
      transaksiBelumLunas,
      metodeList,
      kategoriList,
      harianList,
      totalMetode,
      totalKat,
    };
  }, [periodRaw, plRaw, prevPlRaw]);

  const periodeLabel = useMemo(() => {
    if (startDate === endDate) return formatDateID(startDate);
    return `${formatDateID(startDate)} – ${formatDateID(endDate)}`;
  }, [startDate, endDate]);

  // Urutan baris export selaras laporan_keuntungan_screen.dart mobile
  const exportPayload: ExportReportPayload = useMemo(() => {
    const isUntung = parsed.pendapatanBersih >= 0;
    return {
      filename: `piposmart-laporan-keuntungan-${startDate}_${endDate}`,
      title: "Laporan Keuntungan",
      outletName: activeOutlet?.name,
      periodLabel: periodeLabel,
      tableTitle: "Rincian Keuntungan & Operasional",
      tableSubtitle:
        "Urutan transaksi, piutang, top up deposit, pendapatan per metode, kategori pengeluaran, dan hasil bersih.",
      summary: [
        { label: isUntung ? "Pendapatan Bersih" : "Kerugian Bersih", value: formatRp(parsed.pendapatanBersih) },
        { label: "Pendapatan Kotor", value: formatRp(parsed.pendapatanKotor) },
        { label: "Beban Operasional", value: formatRp(parsed.bebanOperasional) },
        { label: "Total Piutang", value: formatRp(parsed.piutangTotal) },
      ],
      conclusion: {
        title: "Kesimpulan",
        label: isUntung ? "Pendapatan Bersih" : "Kerugian Bersih",
        value: formatRp(parsed.pendapatanBersih),
        marginLabel: "Margin Keuntungan",
        marginValue: `${parsed.marginPct.toFixed(1)}%`,
      },
      leftAlignedColumns: [0, 1],
      headers: ["Kelompok", "Keterangan", "Nilai"],
      rows: [
        ["Transaksi", "Total Transaksi", `${formatNumber(parsed.totalTransaksi)} Transaksi`],
        ["Transaksi", "Transaksi Lunas", `${formatNumber(parsed.transaksiSelesai)} Transaksi`],
        ["Transaksi", "Transaksi Belum Lunas", `${formatNumber(parsed.transaksiBelumLunas)} Transaksi`],
        ["Piutang", "Piutang DP", formatRp(parsed.piutangDp)],
        ["Piutang", "Piutang Belum Lunas", formatRp(parsed.piutangBelumLunas)],
        ["Piutang", "Total Piutang", formatRp(parsed.piutangTotal)],
        ["Deposit", "Top Up Deposit", formatRp(parsed.topUpDeposit)],
        ...parsed.metodeList.map((m) => ["Pendapatan per Metode", m.nama, formatRp(m.total)]),
        ...parsed.kategoriList.map((k) => ["Kategori Pengeluaran", k.nama, formatRp(k.total)]),
        ["Ringkasan Hasil", "Pendapatan Kotor", formatRp(parsed.pendapatanKotor)],
        ["Ringkasan Hasil", "Beban Operasional", formatRp(parsed.bebanOperasional)],
        ["Ringkasan Hasil", "Pembatalan (Info)", formatRp(parsed.pembatalan)],
        [
          "Ringkasan Hasil",
          isUntung ? "Pendapatan Bersih" : "Kerugian Bersih",
          formatRp(parsed.pendapatanBersih),
        ],
      ],
    };
  }, [activeOutlet?.name, endDate, parsed, periodeLabel, startDate]);

  const donutSlices: DonutSlice[] = useMemo(() => {
    const out: DonutSlice[] = [];
    if (parsed.pendapatanBersih > 0) {
      out.push({ name: "Pendapatan Bersih", value: parsed.pendapatanBersih, color: CHART_COLORS.pendapatan });
    }
    if (parsed.bebanOperasional > 0) {
      out.push({ name: "Beban Operasional", value: parsed.bebanOperasional, color: CHART_COLORS.pengeluaran });
    }
    return out;
  }, [parsed.bebanOperasional, parsed.pendapatanBersih]);

  const handlePresetChange = (next: DatePreset) => {
    setPreset(next);
    if (next !== "custom") {
      const r = rangeFromPreset(next);
      setStartDate(r.startDate);
      setEndDate(r.endDate);
    }
  };

  const isUntung = parsed.pendapatanBersih >= 0;

  return (
    <div className="space-y-5">
      {/* Header Clean */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Laporan Keuntungan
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
            layoutId="keuntungan-period-preset"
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
          {/* Hero Pendapatan/Kerugian Bersih (ramping lg:col-span-4) + 2-Row Companion Grid Proporsional */}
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
                          <CircleDollarSign className="h-3.5 w-3.5" />
                        </span>
                        <span>{isUntung ? "Pendapatan Bersih" : "Kerugian Bersih"}</span>
                      </div>

                      {parsed.deltaPct !== null ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-white/18 px-2 py-0.5 text-[10.5px] font-bold backdrop-blur-xs">
                          {parsed.deltaPct >= 0 ? (
                            <ArrowUpRight className="h-3 w-3" />
                          ) : (
                            <ArrowDownRight className="h-3 w-3" />
                          )}
                          {parsed.deltaPct > 0 ? "+" : ""}
                          {parsed.deltaPct.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold backdrop-blur-xs">
                          {isUntung ? "Untung" : "Rugi"}
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight tabular-nums">
                      {formatRp(parsed.pendapatanBersih)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <TrendingUp className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-white/75">Margin Bersih</div>
                        <div className="font-heading text-xs font-extrabold tabular-nums">
                          {parsed.marginPct.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <Wallet className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-white/75">Periode Lalu</div>
                        <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                          {parsed.prevNet !== null ? formatRp(parsed.prevNet) : "—"}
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
                      <div className="text-xs font-semibold text-slate-500">Pendapatan Kotor</div>
                      <div className="mt-0.5 font-heading text-lg font-extrabold tracking-tight tabular-nums text-emerald-600">
                        {formatRp(parsed.pendapatanKotor)}
                      </div>
                    </div>
                  </div>
                  <div className="relative z-10 shrink-0 text-right">
                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                      Top Up Deposit: {formatRp(parsed.topUpDeposit)}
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
                    <div className="text-xs font-semibold text-slate-500">Beban Operasional</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-brand">
                      {formatRp(parsed.bebanOperasional)}
                    </div>
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={3}>
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="alert"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <AlertCircle className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">Info</span>
                  </div>
                  <div className="relative z-10 mt-2.5">
                    <div className="text-xs font-semibold text-slate-500">Pembatalan</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-amber-600">
                      {formatRp(parsed.pembatalan)}
                    </div>
                  </div>
                </div>
              </MotionCard>
            </div>
          </section>

          {/* Blok Tengah: Komposisi Untung & Beban + 2 Card Terpisah (Transaksi & Piutang) */}
          <MotionSection delay={0.08}>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div
                className={`rounded-2xl border border-slate-200/85 bg-white p-5 lg:col-span-5 ${CARD_SHADOW_CLS}`}
              >
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <PieChart className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Komposisi Untung &amp; Beban
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Pendapatan bersih dibandingkan beban operasional
                    </p>
                  </div>
                </div>

                <AnalyticsDonutChart
                  centerLabel="Bersih"
                  showLegend={false}
                  slices={donutSlices}
                />

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-xl bg-slate-50/75 px-3 py-2">
                    <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CHART_COLORS.pendapatan }}
                      />
                      {isUntung ? "Pendapatan Bersih" : "Kerugian Bersih"}
                    </span>
                    <span
                      className={`font-extrabold tabular-nums ${
                        isUntung ? "text-emerald-600" : "text-brand"
                      }`}
                    >
                      {formatRp(parsed.pendapatanBersih)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-slate-50/75 px-3 py-2">
                    <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CHART_COLORS.pengeluaran }}
                      />
                      Beban Operasional
                    </span>
                    <span className="font-extrabold tabular-nums text-brand">
                      {formatRp(parsed.bebanOperasional)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                {/* Card Transaksi & Deposit */}
                <div
                  className={`rounded-2xl border border-slate-200/85 bg-white p-5 ${CARD_SHADOW_CLS}`}
                >
                  <div className="mb-3 flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Receipt className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-extrabold text-slate-900">
                        Transaksi &amp; Deposit
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        Ringkasan aktivitas nota periode ini
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    {[
                      ["Total Transaksi", `${formatNumber(parsed.totalTransaksi)} Transaksi`, "text-slate-900"],
                      ["Transaksi Lunas", `${formatNumber(parsed.transaksiSelesai)} Transaksi`, "text-emerald-600"],
                      ["Transaksi Belum Lunas", `${formatNumber(parsed.transaksiBelumLunas)} Transaksi`, "text-amber-600"],
                      ["Top Up Deposit", formatRp(parsed.topUpDeposit), "text-blue-600"],
                    ].map(([lbl, val, cls]) => (
                      <div key={lbl} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5">
                        <span className="font-medium text-slate-500">{lbl}</span>
                        <span className={`font-extrabold tabular-nums ${cls}`}>{val}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card Piutang & Pembatalan */}
                <div
                  className={`rounded-2xl border border-slate-200/85 bg-white p-5 ${CARD_SHADOW_CLS}`}
                >
                  <div className="mb-3 flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <AlertCircle className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-extrabold text-slate-900">
                        Piutang &amp; Pembatalan
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        Tagihan belum terbayar &amp; info nota batal
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5">
                      <span className="font-medium text-slate-500">Piutang DP</span>
                      <span className="font-bold tabular-nums text-slate-900">{formatRp(parsed.piutangDp)}</span>
                    </div>
                    <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5">
                      <span className="font-medium text-slate-500">Piutang Belum Lunas</span>
                      <span className="font-bold tabular-nums text-slate-900">
                        {formatRp(parsed.piutangBelumLunas)}
                      </span>
                    </div>
                    <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5">
                      <span className="font-bold text-amber-700">Total Piutang</span>
                      <span className="font-extrabold tabular-nums text-amber-600">
                        {formatRp(parsed.piutangTotal)}
                      </span>
                    </div>
                    <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5">
                      <span className="font-medium text-slate-500">Pembatalan (Info)</span>
                      <span className="font-bold tabular-nums text-brand">{formatRp(parsed.pembatalan)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </MotionSection>

          {/* 2 Card Terpisah: Pendapatan per Metode & Kategori Pengeluaran */}
          <MotionSection delay={0.14}>
            <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
              <div
                className={`rounded-2xl border border-slate-200/85 bg-white p-5 ${CARD_SHADOW_CLS}`}
              >
                <div className="mb-3.5 flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <CreditCard className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Pendapatan per Metode
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Penerimaan kas non-top-up deposit
                    </p>
                  </div>
                </div>

                {parsed.metodeList.length === 0 ? (
                  <div className="py-6 text-center text-slate-400">
                    Belum ada rincian metode pembayaran pada periode ini.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {parsed.metodeList.map((m, idx) => {
                      const pct =
                        parsed.totalMetode > 0
                          ? Number(((m.total / parsed.totalMetode) * 100).toFixed(1))
                          : 0;
                      const color = DONUT_PALETTE[idx % DONUT_PALETTE.length];
                      return (
                        <div
                          key={`${m.nama}-${idx}`}
                          className="dash-row-hover rounded-xl border border-slate-200/75 bg-slate-50/45 px-3.5 py-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2.5 font-bold text-slate-800">
                              <PaymentMethodLogo name={m.nama} size="sm" />
                              <span>{m.nama}</span>
                            </span>
                            <span className="font-extrabold tabular-nums text-slate-900">
                              {formatRp(m.total)}{" "}
                              <span className="text-[11px] font-semibold text-slate-400">
                                ({pct.toFixed(1)}%)
                              </span>
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${Math.max(2, pct)}%`, backgroundColor: color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                className={`rounded-2xl border border-slate-200/85 bg-white p-5 ${CARD_SHADOW_CLS}`}
              >
                <div className="mb-3.5 flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-brand">
                    <TrendingDown className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Kategori Pengeluaran
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Klik kategori untuk melihat daftar pengeluarannya
                    </p>
                  </div>
                </div>

                {parsed.kategoriList.length === 0 ? (
                  <div className="py-6 text-center text-slate-400">
                    Belum ada rincian kategori pengeluaran pada periode ini.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {parsed.kategoriList.map((k, idx) => {
                      const pct =
                        parsed.totalKat > 0 ? Number(((k.total / parsed.totalKat) * 100).toFixed(1)) : 0;
                      const color = DONUT_PALETTE[idx % DONUT_PALETTE.length];
                      return (
                        <button
                          key={`${k.id}-${idx}`}
                          type="button"
                          onClick={() => setDetail({ kind: "expense", title: k.nama, startDate, endDate, kategoriId: k.id })}
                          className="dash-row-hover rounded-xl border border-slate-200/75 bg-slate-50/45 px-3.5 py-2.5 block w-full cursor-pointer text-left"
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: color }}
                              />
                              {k.nama}
                            </span>
                            <span className="font-extrabold tabular-nums text-brand">
                              {formatRp(k.total)}{" "}
                              <span className="text-[11px] font-semibold text-slate-400">
                                ({pct.toFixed(1)}%)
                              </span>
                            </span>
                          </span>
                          <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75">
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
            </div>
          </MotionSection>

          {/* Ringkasan Harian (jika ada data) */}
          {parsed.harianList.length > 0 && (
            <MotionSection delay={0.18}>
              <section
                className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}
              >
                <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-3.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <CalendarDays className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Ringkasan Harian
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Pendapatan, pengeluaran, dan selisih bersih harian
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                      <tr>
                        <th className="px-5 py-3 font-bold">Tanggal</th>
                        <th className="px-5 py-3 font-bold">Pendapatan</th>
                        <th className="px-5 py-3 font-bold">Pengeluaran</th>
                        <th className="px-5 py-3 font-bold">Bersih</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {parsed.harianList.map((h, idx) => (
                        <tr key={`${h.tanggal}-${idx}`} className="dash-row-hover">
                          <td className="px-5 py-3 font-semibold text-slate-800">
                            {formatDateID(h.tanggal)}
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
              </section>
            </MotionSection>
          )}
        </>
      )}
      <FinanceDetailDrawer target={detail} onClose={closeDetail} />
    </div>
  );
}
