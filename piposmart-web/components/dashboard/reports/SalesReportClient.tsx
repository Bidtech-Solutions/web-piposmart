"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  RefreshCw,
  Search,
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
import DateRangeBar from "@/components/dashboard/DateRangeBar";
import {
  CardWatermark,
  type WatermarkVariant,
} from "@/components/dashboard/LaundryWatermark";
import {
  dashFetch,
  extractList,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/dashboard/client";
import { CHART_COLORS, DONUT_PALETTE, formatShortDate } from "@/lib/dashboard/report-utils";

type DetailTab = "keuangan" | "transaksi" | "nota";
type NotaStatusChip = "semua" | "Lunas" | "Belum Lunas" | "DP" | "Batal";

type FilterOption = { value: string; label: string };

const STATUS_FILTER_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Status" },
  { value: "Lunas", label: "Lunas" },
  { value: "Belum Lunas", label: "Belum Lunas" },
  { value: "DP", label: "DP" },
];

const METODE_FILTER_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Metode" },
  { value: "Tunai", label: "Tunai" },
  { value: "QRIS", label: "QRIS" },
  { value: "Transfer", label: "Transfer Bank" },
  { value: "Deposit", label: "Deposit" },
];

const DETAIL_TABS = [
  { id: "keuangan", label: "Keuangan" },
  { id: "transaksi", label: "Transaksi & Layanan" },
  { id: "nota", label: "Riwayat Nota" },
] as const;

const NOTA_CHIPS: { id: NotaStatusChip; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "Lunas", label: "Lunas" },
  { id: "Belum Lunas", label: "Belum Lunas" },
  { id: "DP", label: "DP" },
  { id: "Batal", label: "Batal" },
];

function CompactFilterPopover({
  prefix,
  value,
  options,
  onChange,
}: {
  prefix: string;
  value: string;
  options: FilterOption[];
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const activeOpt = options.find((o) => o.value === value) ?? options[0];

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
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
          open || value
            ? "border-brand/40 bg-white text-slate-900 shadow-2xs ring-2 ring-brand/10"
            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
        }`}
      >
        <span className="text-slate-400">{prefix}:</span>
        <span>{activeOpt.label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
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
            className="absolute right-0 top-full z-40 mt-1.5 w-44 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
          >
            <div className="space-y-0.5">
              {options.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setOpen(false);
                      onChange(opt.value);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                      active
                        ? "bg-[#fef0f0] font-semibold text-brand"
                        : "font-medium text-slate-700 hover:bg-rose-50/60 hover:text-slate-900"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <Check className="h-3.5 w-3.5 text-brand" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const UNIT_ORDER = ["pcs", "kg", "m"];

function orderUnits(units: string[]): string[] {
  return [...units].sort((a, b) => {
    const ia = UNIT_ORDER.indexOf(a.toLowerCase());
    const ib = UNIT_ORDER.indexOf(b.toLowerCase());
    const ra = ia === -1 ? UNIT_ORDER.length : ia;
    const rb = ib === -1 ? UNIT_ORDER.length : ib;
    return ra !== rb ? ra - rb : a.localeCompare(b);
  });
}

function statusBadgeCls(status: string): string {
  const s = status.toLowerCase();
  if (s === "lunas") return "bg-emerald-50 text-emerald-700";
  if (s === "dp") return "bg-blue-50 text-blue-700";
  if (s.includes("batal")) return "bg-red-50 text-brand";
  return "bg-amber-50 text-amber-700";
}

export default function SalesReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  const initialRange = rangeFromPreset("7d");
  const [preset, setPreset] = useState<DatePreset>("7d");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);

  const [statusFilter, setStatusFilter] = useState("");
  const [metodeFilter, setMetodeFilter] = useState("");
  const [tab, setTab] = useState<DetailTab>("keuangan");
  const [notaChip, setNotaChip] = useState<NotaStatusChip>("semua");
  const [notaSearch, setNotaSearch] = useState("");
  const [nonce, setNonce] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summaryRaw, setSummaryRaw] = useState<Record<string, unknown> | null>(null);
  const [omsetRaw, setOmsetRaw] = useState<unknown>(null);
  const [metodeRaw, setMetodeRaw] = useState<unknown>(null);
  const [antarJemputRaw, setAntarJemputRaw] = useState<Record<string, unknown> | null>(null);
  const [diskonRaw, setDiskonRaw] = useState<Record<string, unknown> | null>(null);

  const [notaLoading, setNotaLoading] = useState(false);
  const [notaRows, setNotaRows] = useState<Record<string, unknown>[]>([]);

  // Muat ringkasan penjualan, grafik, metode, antar jemput, dan pemakaian diskon
  useEffect(() => {
    let alive = true;
    const summaryQs = new URLSearchParams({ date: startDate, end_date: endDate });
    if (statusFilter) summaryQs.set("status_pembayaran", statusFilter);
    if (metodeFilter) summaryQs.set("metode", metodeFilter);

    const rangeQs = new URLSearchParams({ start_date: startDate, end_date: endDate });

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [summary, omset, metode, antarJemput, diskon] = await Promise.all([
          dashFetch<Record<string, unknown>>(`finance/report-omset/summary?${summaryQs.toString()}`),
          dashFetch<unknown>(`finance/report-omset?${rangeQs.toString()}`).catch(() => null),
          dashFetch<unknown>(`finance/report-omset/metode?${rangeQs.toString()}`).catch(() => null),
          dashFetch<Record<string, unknown>>(`finance/antar-jemput?${rangeQs.toString()}`).catch(() => null),
          dashFetch<Record<string, unknown>>(`finance/diskon-usage?${rangeQs.toString()}`).catch(() => null),
        ]);
        if (!alive) return;
        setSummaryRaw(summary);
        setOmsetRaw(omset);
        setMetodeRaw(metode);
        setAntarJemputRaw(antarJemput);
        setDiskonRaw(diskon);
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Gagal memuat laporan penjualan.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, statusFilter, metodeFilter, nonce]);

  // Muat Riwayat Nota saat tab Riwayat Nota dibuka atau filter berubah
  useEffect(() => {
    if (tab !== "nota") return;
    let alive = true;
    const qs = new URLSearchParams({ date: startDate, end_date: endDate });
    if (notaChip === "Batal") {
      qs.set("status_pesanan", "Batal");
    } else if (notaChip === "Belum Lunas") {
      qs.set("status_pembayaran", "Belum Lunas dan DP");
    } else if (notaChip !== "semua") {
      qs.set("status_pembayaran", notaChip);
    } else if (statusFilter) {
      qs.set("status_pembayaran", statusFilter);
    }
    if (metodeFilter) qs.set("metode", metodeFilter);
    if (notaSearch.trim()) qs.set("search", notaSearch.trim());

    async function loadNotas() {
      setNotaLoading(true);
      try {
        const res = await dashFetch<unknown>(`finance/report-omset/detail?${qs.toString()}`);
        if (alive) setNotaRows(extractList<Record<string, unknown>>(res));
      } catch {
        if (alive) setNotaRows([]);
      } finally {
        if (alive) setNotaLoading(false);
      }
    }

    const timer = setTimeout(() => void loadNotas(), notaSearch.trim() ? 300 : 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [tab, startDate, endDate, notaChip, statusFilter, metodeFilter, notaSearch, nonce]);

  // Parse data summary selaras OmsetDayScreen mobile
  const parsed = useMemo(() => {
    const keu = ((summaryRaw?.keuangan ?? {}) as Record<string, unknown>);
    const trx = ((summaryRaw?.transaksi ?? {}) as Record<string, unknown>);
    const layananList = Array.isArray(summaryRaw?.layanan)
      ? (summaryRaw.layanan as Record<string, unknown>[])
      : [];

    const totalPenjualan =
      pickNumber(keu, ["total_penjualan", "total_omset"]) ||
      pickNumber(omsetRaw, ["total_omset", "total_penjualan"]);

    const groupedLayanan = new Map<string, { nama: string; qty: number; satuan: string }[]>();
    const unitTotals = new Map<string, number>();

    for (const row of layananList) {
      const kategori = pickString(row, ["kategori", "category"], "Lainnya");
      const nama = pickString(row, ["nama", "nama_layanan"], "Layanan");
      const qty = pickNumber(row, ["qty", "jumlah"]);
      const satuan = pickString(row, ["satuan", "unit"], "Pcs");
      const arr = groupedLayanan.get(kategori) ?? [];
      arr.push({ nama, qty, satuan });
      groupedLayanan.set(kategori, arr);
      const unitKey = satuan.toLowerCase();
      unitTotals.set(unitKey, (unitTotals.get(unitKey) ?? 0) + qty);
    }

    const chartRows = extractList<Record<string, unknown>>(omsetRaw).map((r, i) => ({
      label: formatShortDate(pickString(r, ["tanggal", "date", "label"], `#${i + 1}`)),
      omset: pickNumber(r, ["total_omset", "omset", "total"]),
    }));

    const metodeSlices: DonutSlice[] = extractList<Record<string, unknown>>(metodeRaw).map((m, idx) => ({
      name: pickString(m, ["metode", "nama", "name"], `Metode ${idx + 1}`),
      value: pickNumber(m, ["total", "total_omset", "nominal"]),
      color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
    }));

    const ajRows = Array.isArray(antarJemputRaw?.rows)
      ? (antarJemputRaw.rows as Record<string, unknown>[])
      : [];
    const diskonRows = Array.isArray(diskonRaw?.rows)
      ? (diskonRaw.rows as Record<string, unknown>[])
      : [];

    return {
      keuangan: {
        totalPenjualan,
        totalLunas: pickNumber(keu, ["total_lunas"]),
        totalBelumLunas: pickNumber(keu, ["total_belum_lunas"]),
        totalDeposit: pickNumber(keu, ["total_deposit"]),
        totalDp: pickNumber(keu, ["total_dp"]),
        pendapatanKotor: pickNumber(keu, ["pendapatan_kotor"]),
        totalDiskon: pickNumber(keu, ["total_diskon"]),
        totalPembulatan: pickNumber(keu, ["total_pembulatan"]),
        totalBatal: pickNumber(keu, ["total_batal"]),
        totalBatalLunas: pickNumber(keu, ["total_batal_lunas"]),
        totalBatalBelumLunas: pickNumber(keu, ["total_batal_belum_lunas"]),
      },
      transaksi: {
        total: pickNumber(trx, ["total"]) || pickNumber(omsetRaw, ["total_order"]),
        lunas: pickNumber(trx, ["lunas"]),
        belumLunas: pickNumber(trx, ["belum_lunas"]),
        dp: pickNumber(trx, ["dp"]),
        bayarLangsung: pickNumber(trx, ["bayar_langsung"]),
        diskon: pickNumber(trx, ["diskon"]),
        batalLunas: pickNumber(trx, ["batal_lunas"]),
        batalBelumLunas: pickNumber(trx, ["batal_belum_lunas"]),
        deposit: pickNumber(trx, ["deposit"]),
      },
      groupedLayanan: Array.from(groupedLayanan.entries()),
      unitTotals: orderUnits(Array.from(unitTotals.keys())).map((u) => ({
        unit: u,
        label: u === "pcs" ? "Pcs" : u === "kg" ? "Kg" : u === "m" ? "M" : u,
        qty: unitTotals.get(u) ?? 0,
      })),
      antarJemput: antarJemputRaw
        ? {
            total: pickNumber(antarJemputRaw, ["total"]),
            jemput: pickNumber(antarJemputRaw, ["jemput"]),
            antar: pickNumber(antarJemputRaw, ["antar"]),
            rows: ajRows,
          }
        : null,
      diskon: diskonRaw
        ? {
            notaBerdiskon: pickNumber(diskonRaw, ["nota_berdiskon"]),
            totalNota: pickNumber(diskonRaw, ["total_nota"]),
            nasabahBerdiskon: pickNumber(diskonRaw, ["nasabah_berdiskon"]),
            totalPotongan: pickNumber(diskonRaw, ["total_potongan"]),
            rows: diskonRows,
          }
        : null,
      chartRows,
      metodeSlices,
    };
  }, [summaryRaw, omsetRaw, metodeRaw, antarJemputRaw, diskonRaw]);

  // Payload Export lengkap (Excel, PDF Pratinjau & Cetak, CSV)
  const exportPayload = useMemo(() => {
    const k = parsed.keuangan;
    const t = parsed.transaksi;
    const summary = [
      { label: "Total Penjualan", value: formatRp(k.totalPenjualan) },
      { label: "Lunas", value: formatRp(k.totalLunas) },
      { label: "Belum Lunas", value: formatRp(k.totalBelumLunas) },
      { label: "Total Transaksi", value: `${formatNumber(t.total)} Transaksi` },
    ];

    if (tab === "nota" && notaRows.length > 0) {
      return {
        filename: `piposmart-riwayat-penjualan-${startDate}_${endDate}`,
        title: "Laporan Penjualan — Riwayat Nota",
        outletName: activeOutlet?.name,
        periodLabel: `${startDate} s/d ${endDate}`,
        summary,
        headers: ["No. Nota", "Tanggal", "Pelanggan", "Layanan", "Metode", "Status", "Total"],
        rows: notaRows.map((n) => [
          pickString(n, ["no_nota", "trx_id", "invoice"], "—"),
          pickString(n, ["tanggal_masuk", "trx_tgl_masuk", "tanggal"], "—"),
          pickString(n, ["pelanggan_nama", "nama_pelanggan", "customer_name"], "—"),
          pickString(n, ["layanan", "nama_layanan", "service_name"], "—"),
          pickString(n, ["metode", "metode_pembayaran"], "—"),
          pickString(n, ["status_pembayaran", "status"], "—"),
          formatRp(pickNumber(n, ["total_harga", "trx_total", "total"])),
        ]),
      };
    }

    const rows: (string | number)[][] = [
      ["Pemasukan", "Total Penjualan", formatRp(k.totalPenjualan)],
      ["Pemasukan", "Total Pelunasan", formatRp(k.totalLunas)],
      ["Pemasukan", "Total Deposit", formatRp(k.totalDeposit)],
      ["Pemasukan", "Total DP", formatRp(k.totalDp)],
      ["Pemasukan", "Total Pendapatan Kotor", formatRp(k.pendapatanKotor)],
      ["Potongan & Pembatalan", "Total Diskon", formatRp(k.totalDiskon)],
      ["Potongan & Pembatalan", "Total Pembulatan", formatRp(k.totalPembulatan)],
      ["Potongan & Pembatalan", "Total Batal", formatRp(k.totalBatal)],
      ["Potongan & Pembatalan", "Total Batal Lunas (Refund)", formatRp(k.totalBatalLunas)],
      ["Potongan & Pembatalan", "Total Batal Belum Lunas", formatRp(k.totalBatalBelumLunas)],
      ["Status Pembayaran", "Total Transaksi", `${formatNumber(t.total)} Transaksi`],
      ["Status Pembayaran", "Transaksi Lunas", `${formatNumber(t.lunas)} Transaksi`],
      ["Status Pembayaran", "Transaksi Belum Lunas", `${formatNumber(t.belumLunas)} Transaksi`],
      ["Status Pembayaran", "DP (info)", `${formatNumber(t.dp)} nota`],
      ["Status Pembayaran", "Bayar Langsung", `${formatNumber(t.bayarLangsung)} Transaksi`],
      ["Diskon, Batal & Deposit", "Transaksi Diskon", `${formatNumber(t.diskon)} Transaksi`],
      ["Diskon, Batal & Deposit", "Batal Lunas", `${formatNumber(t.batalLunas)} Transaksi`],
      ["Diskon, Batal & Deposit", "Batal Belum Lunas", `${formatNumber(t.batalBelumLunas)} Transaksi`],
      ["Diskon, Batal & Deposit", "Transaksi Deposit", `${formatNumber(t.deposit)} Transaksi`],
    ];
    for (const u of parsed.unitTotals) {
      rows.push(["Total Layanan", `Total ${u.label}`, `${formatNumber(u.qty)} ${u.unit}`]);
    }
    if (parsed.antarJemput) {
      rows.push(["Antar Jemput", "Total Antar Jemput", formatRp(parsed.antarJemput.total)]);
    }
    if (parsed.diskon) {
      rows.push(["Pemakaian Diskon", "Total Potongan Diskon", formatRp(parsed.diskon.totalPotongan)]);
    }

    return {
      filename: `piposmart-laporan-penjualan-${startDate}_${endDate}`,
      title: "Laporan Penjualan",
      outletName: activeOutlet?.name,
      periodLabel: `${startDate} s/d ${endDate}`,
      summary,
      headers: ["Kelompok", "Keterangan", "Nilai"],
      rows,
    };
  }, [activeOutlet?.name, endDate, notaRows, parsed, startDate, tab]);

  const topCards: { label: string; value: string; valueCls: string; watermark: WatermarkVariant }[] = [
    {
      label: "Total Penjualan",
      value: formatRp(parsed.keuangan.totalPenjualan),
      valueCls: "text-slate-900",
      watermark: "sales",
    },
    {
      label: "Lunas",
      value: formatRp(parsed.keuangan.totalLunas),
      valueCls: "text-emerald-600",
      watermark: "done",
    },
    {
      label: "Belum Lunas",
      value: formatRp(parsed.keuangan.totalBelumLunas),
      valueCls: "text-amber-600",
      watermark: "wallet",
    },
    {
      label: "Total Transaksi",
      value: formatNumber(parsed.transaksi.total),
      valueCls: "text-blue-600",
      watermark: "receipt",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Clean: Judul + Dropdown Pindah Laporan + Export Dropdown + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Laporan Penjualan
          </h1>
          {reportSwitcher}
        </div>

        <div className="flex items-center gap-2">
          <ExportMenuButton payload={exportPayload} disabled={loading} />
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            aria-label="Muat ulang"
            className="flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-brand/40 hover:text-brand active:scale-95"
          >
            <RefreshCw className={`h-3.5 w-3.5 transition-transform duration-300 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Bar Filter Periode + Filter Lanjutan (Status & Metode) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DateRangeBar
          preset={preset}
          startDate={startDate}
          endDate={endDate}
          onChange={({ preset: p, startDate: s, endDate: e }) => {
            setPreset(p);
            setStartDate(s);
            setEndDate(e);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <CompactFilterPopover
            prefix="Status"
            value={statusFilter}
            options={STATUS_FILTER_OPTIONS}
            onChange={setStatusFilter}
          />
          <CompactFilterPopover
            prefix="Metode"
            value={metodeFilter}
            options={METODE_FILTER_OPTIONS}
            onChange={setMetodeFilter}
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={4} withChart withTable />
      ) : (
        <>
          {/* BLOK 1: 4 KARTU UTAMA (SELARAS HERO MOBILE) */}
          <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {topCards.map((card, idx) => (
              <MotionCard key={card.label} index={idx}>
                <div className="dash-card-interactive h-full rounded-2xl border border-slate-200/80 bg-white p-4.5">
                  <CardWatermark
                    variant={card.watermark}
                    className="dash-watermark pointer-events-none absolute -bottom-3 -right-3 h-22 w-22 select-none text-slate-900 opacity-[0.045]"
                  />
                  <div className="relative z-10">
                    <div className="text-xs text-slate-500">{card.label}</div>
                    <div className={`mt-2 font-heading text-xl font-extrabold tracking-tight tabular-nums ${card.valueCls}`}>
                      {card.value}
                    </div>
                  </div>
                </div>
              </MotionCard>
            ))}
          </section>

          {/* BLOK 2: GRAFIK PENJUALAN + METODE BAYAR */}
          <MotionSection delay={0.08}>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-8">
                <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Grafik Penjualan</h2>
                <AnalyticsAreaChart
                  data={parsed.chartRows}
                  xKey="label"
                  height={230}
                  series={[{ key: "omset", label: "Penjualan", color: CHART_COLORS.penjualan }]}
                />
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-4">
                <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Metode Bayar</h2>
                <AnalyticsDonutChart slices={parsed.metodeSlices} centerLabel="Total" />
              </div>
            </div>
          </MotionSection>

          {/* BLOK 3: KARTU RINCIAN 3-TAB (KEUANGAN | TRANSAKSI & LAYANAN | RIWAYAT NOTA) */}
          <MotionSection delay={0.14}>
            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                <SlidingSegmentedControl
                  layoutId="sales-report-tab"
                  variant="white"
                  options={DETAIL_TABS}
                  value={tab}
                  onChange={setTab}
                />
                <span className="text-xs text-slate-400">
                  Periode {startDate} s/d {endDate}
                </span>
              </div>

              <div className="p-5">
                <AnimatePresence mode="wait">
                  {tab === "keuangan" && (
                    <motion.div
                      key="keuangan"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2"
                    >
                      {/* Kiri: Pemasukan */}
                      <div className="flex flex-col justify-between rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                        <div>
                          <div className="mb-2 font-heading text-sm font-bold text-slate-900">Pemasukan</div>
                          <div className="divide-y divide-slate-200/60">
                            {[
                              ["Total Penjualan", parsed.keuangan.totalPenjualan, "text-blue-600"],
                              ["Total Pelunasan", parsed.keuangan.totalLunas, "text-cyan-700"],
                              ["Total Deposit", parsed.keuangan.totalDeposit, "text-violet-700"],
                              ["Total DP", parsed.keuangan.totalDp, "text-amber-600"],
                            ].map(([lbl, val, cls]) => (
                              <div key={String(lbl)} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5">
                                <span className="text-slate-500">{lbl}</span>
                                <span className={`font-semibold tabular-nums ${cls}`}>{formatRp(val)}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-3 rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-3">
                          <div className="flex justify-between gap-3 text-sm font-bold text-emerald-700">
                            <span>Total Pendapatan Kotor</span>
                            <span className="tabular-nums">{formatRp(parsed.keuangan.pendapatanKotor)}</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-emerald-700/80">
                            Uang masuk periode ini, belum dipotong biaya operasional.
                          </p>
                        </div>
                      </div>

                      {/* Kanan: Potongan & Pembatalan */}
                      <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                        <div className="mb-2 font-heading text-sm font-bold text-slate-900">
                          Potongan &amp; Pembatalan
                        </div>
                        <div className="divide-y divide-slate-200/60">
                          {[
                            ["Total Diskon", parsed.keuangan.totalDiskon, "text-amber-600"],
                            ["Total Pembulatan", parsed.keuangan.totalPembulatan, "text-sky-600"],
                            ["Total Batal", parsed.keuangan.totalBatal, "text-brand"],
                            ["Total Batal Lunas (Refund)", parsed.keuangan.totalBatalLunas, "text-pink-600"],
                            ["Total Batal Belum Lunas", parsed.keuangan.totalBatalBelumLunas, "text-orange-600"],
                          ].map(([lbl, val, cls]) => (
                            <div key={String(lbl)} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5">
                              <span className="text-slate-500">{lbl}</span>
                              <span className={`font-semibold tabular-nums ${cls}`}>{formatRp(val)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {tab === "transaksi" && (
                    <motion.div
                      key="transaksi"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2"
                    >
                      {/* Kiri: Status Pembayaran + Diskon, Batal & Deposit */}
                      <div className="space-y-4">
                        <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                          <div className="mb-2 font-heading text-sm font-bold text-slate-900">
                            Status Pembayaran
                          </div>
                          <div className="divide-y divide-slate-200/60">
                            {[
                              ["Total Transaksi", `${formatNumber(parsed.transaksi.total)} Transaksi`],
                              ["Transaksi Lunas", `${formatNumber(parsed.transaksi.lunas)} Transaksi`],
                              ["Transaksi Belum Lunas", `${formatNumber(parsed.transaksi.belumLunas)} Transaksi`],
                              ["DP (info, bukan transaksi baru)", `${formatNumber(parsed.transaksi.dp)} nota`],
                              ["Bayar Langsung", `${formatNumber(parsed.transaksi.bayarLangsung)} Transaksi`],
                            ].map(([lbl, val]) => (
                              <div key={lbl} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                                <span className="text-slate-500">{lbl}</span>
                                <span className="font-semibold tabular-nums text-slate-900">{val}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                          <div className="mb-2 font-heading text-sm font-bold text-slate-900">
                            Diskon, Batal &amp; Deposit
                          </div>
                          <div className="divide-y divide-slate-200/60">
                            {[
                              ["Transaksi Diskon", `${formatNumber(parsed.transaksi.diskon)} Transaksi`],
                              ["Batal Lunas", `${formatNumber(parsed.transaksi.batalLunas)} Transaksi`],
                              ["Batal Belum Lunas", `${formatNumber(parsed.transaksi.batalBelumLunas)} Transaksi`],
                              ["Transaksi Deposit", `${formatNumber(parsed.transaksi.deposit)} Transaksi`],
                            ].map(([lbl, val]) => (
                              <div key={lbl} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                                <span className="text-slate-500">{lbl}</span>
                                <span className="font-semibold tabular-nums text-slate-900">{val}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Kanan: Layanan Terjual + Antar Jemput + Pemakaian Diskon */}
                      <div className="space-y-4">
                        <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-heading text-sm font-bold text-slate-900">
                              Layanan Terjual &amp; Total Satuan
                            </span>
                            {parsed.unitTotals.length > 0 && (
                              <span className="font-bold tabular-nums text-brand">
                                {parsed.unitTotals.map((u) => `${formatNumber(u.qty)} ${u.label}`).join(" • ")}
                              </span>
                            )}
                          </div>
                          {parsed.groupedLayanan.length === 0 ? (
                            <div className="py-4 text-center text-slate-400">
                              Belum ada rincian layanan pada periode ini.
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {parsed.groupedLayanan.map(([kategori, items]) => (
                                <div key={kategori}>
                                  <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    {kategori}
                                  </div>
                                  <div className="divide-y divide-slate-200/60">
                                    {items.map((item, idx) => (
                                      <div key={`${item.nama}-${idx}`} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-1.5">
                                        <span className="text-slate-600">{item.nama}</span>
                                        <span className="font-semibold tabular-nums text-slate-900">
                                          {formatNumber(item.qty)} {item.satuan}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {parsed.antarJemput && (
                          <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                            <div className="mb-2 font-heading text-sm font-bold text-slate-900">
                              Pendapatan Antar Jemput
                            </div>
                            <div className="divide-y divide-slate-200/60">
                              <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2 font-bold">
                                <span className="text-slate-700">Total Antar Jemput</span>
                                <span className="tabular-nums text-slate-900">{formatRp(parsed.antarJemput.total)}</span>
                              </div>
                              <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                                <span className="text-slate-500">Jemput</span>
                                <span className="font-semibold tabular-nums text-slate-900">{formatRp(parsed.antarJemput.jemput)}</span>
                              </div>
                              <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                                <span className="text-slate-500">Antar</span>
                                <span className="font-semibold tabular-nums text-slate-900">{formatRp(parsed.antarJemput.antar)}</span>
                              </div>
                              {parsed.antarJemput.rows.slice(0, 5).map((r, idx) => (
                                <div key={idx} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-1.5">
                                  <span className="truncate text-slate-500">
                                    {pickString(r, ["nama", "pelanggan_nama"], "Nasabah")}
                                    {pickString(r, ["tanggal"]) ? ` · ${pickString(r, ["tanggal"])}` : ""}
                                  </span>
                                  <span className="font-semibold tabular-nums text-slate-900">
                                    {formatRp(pickNumber(r, ["total", "biaya"]))}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {parsed.diskon && (
                          <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-4">
                            <div className="mb-2 font-heading text-sm font-bold text-slate-900">
                              Pemakaian Diskon
                            </div>
                            <div className="divide-y divide-slate-200/60">
                              <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                                <span className="text-slate-500">Nota Berdiskon</span>
                                <span className="font-semibold tabular-nums text-slate-900">
                                  {formatNumber(parsed.diskon.notaBerdiskon)} dari {formatNumber(parsed.diskon.totalNota)} nota
                                </span>
                              </div>
                              <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                                <span className="text-slate-500">Nasabah Berdiskon</span>
                                <span className="font-semibold tabular-nums text-slate-900">
                                  {formatNumber(parsed.diskon.nasabahBerdiskon)} nasabah
                                </span>
                              </div>
                              <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2 font-bold">
                                <span className="text-slate-700">Total Potongan</span>
                                <span className="tabular-nums text-brand">
                                  - {formatRp(parsed.diskon.totalPotongan)}
                                </span>
                              </div>
                              {parsed.diskon.rows.slice(0, 5).map((r, idx) => (
                                <div key={idx} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-1.5">
                                  <span className="truncate text-slate-500">
                                    {pickString(r, ["nama", "pelanggan_nama"], "Nasabah")}
                                    {pickString(r, ["diskon_nama"]) ? ` · ${pickString(r, ["diskon_nama"])}` : ""}
                                  </span>
                                  <span className="font-semibold tabular-nums text-brand">
                                    - {formatRp(pickNumber(r, ["potongan", "total_potongan"]))}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {tab === "nota" && (
                    <motion.div
                      key="nota"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {NOTA_CHIPS.map((c) => {
                            const active = notaChip === c.id;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setNotaChip(c.id)}
                                className={`cursor-pointer rounded-full px-3 py-1 font-semibold transition ${
                                  active
                                    ? "bg-brand text-white"
                                    : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                                }`}
                              >
                                {c.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="relative min-w-[200px] sm:w-64">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="search"
                            value={notaSearch}
                            onChange={(e) => setNotaSearch(e.target.value)}
                            placeholder="Cari no. nota / pelanggan..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-brand focus:bg-white"
                          />
                        </div>
                      </div>

                      {notaLoading ? (
                        <div className="h-44 animate-pulse rounded-xl bg-slate-100" />
                      ) : notaRows.length === 0 ? (
                        <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-10 text-center text-slate-500">
                          Belum ada nota penjualan pada filter ini.
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-500">
                              <tr>
                                <th className="px-4 py-3 font-semibold">No. Nota</th>
                                <th className="px-4 py-3 font-semibold">Tanggal</th>
                                <th className="px-4 py-3 font-semibold">Pelanggan</th>
                                <th className="px-4 py-3 font-semibold">Layanan</th>
                                <th className="px-4 py-3 font-semibold">Metode</th>
                                <th className="px-4 py-3 font-semibold">Status</th>
                                <th className="px-4 py-3 text-right font-semibold">Total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 tabular-nums">
                              {notaRows.map((row, idx) => {
                                const noNota = pickString(row, ["no_nota", "trx_id", "invoice"], `#${idx + 1}`);
                                const tgl = pickString(row, ["tanggal_masuk", "trx_tgl_masuk", "tanggal"], "—");
                                const nama = pickString(row, ["pelanggan_nama", "nama_pelanggan", "customer_name"], "—");
                                const layanan = pickString(row, ["layanan", "nama_layanan", "service_name"], "—");
                                const metode = pickString(row, ["metode", "metode_pembayaran"], "—");
                                const stBayar = pickString(row, ["status_pembayaran", "status"], "—");
                                const stPesanan = pickString(row, ["status_pesanan"], "");
                                const badgeLabel = stPesanan.toLowerCase() === "batal" ? "Batal" : stBayar;
                                const total = pickNumber(row, ["total_harga", "trx_total", "total"]);
                                return (
                                  <tr key={`${noNota}-${idx}`} className="dash-row-hover">
                                    <td className="px-4 py-3 font-semibold text-slate-900">{noNota}</td>
                                    <td className="px-4 py-3 text-slate-500">{tgl}</td>
                                    <td className="px-4 py-3 font-medium text-slate-800">{nama}</td>
                                    <td className="px-4 py-3 text-slate-600">{layanan}</td>
                                    <td className="px-4 py-3 text-slate-500">{metode}</td>
                                    <td className="px-4 py-3">
                                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeCls(badgeLabel)}`}>
                                        {badgeLabel}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                                      {formatRp(total)}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>
          </MotionSection>
        </>
      )}
    </div>
  );
}
