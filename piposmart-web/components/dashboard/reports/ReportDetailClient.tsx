"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Award,
  Banknote,
  BarChart3,
  Check,
  ChevronDown,
  CircleDollarSign,
  CreditCard,
  Lock,
  Receipt,
  RefreshCw,
  Scale,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

import AnalyticsAreaChart from "@/components/dashboard/charts/AnalyticsAreaChart";
import AnalyticsBarChart from "@/components/dashboard/charts/AnalyticsBarChart";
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
import AnalisaOmsetClient from "@/components/dashboard/reports/AnalisaOmsetClient";
import KeuntunganReportClient from "@/components/dashboard/reports/KeuntunganReportClient";
import ProfitLossReportClient from "@/components/dashboard/reports/ProfitLossReportClient";
import SalesReportClient from "@/components/dashboard/reports/SalesReportClient";
import TransactionsClient from "@/components/dashboard/TransactionsClient";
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
import {
  findReportCatalogItem,
  REPORT_CATALOG,
  type ReportSlug,
} from "@/lib/dashboard/reports-catalog";
import { CHART_COLORS, DONUT_PALETTE, formatShortDate } from "@/lib/dashboard/report-utils";

const FRIENDLY_LABELS: Record<string, string> = {
  total_omset: "Total Penjualan",
  rata_rata_nota: "Rata-rata Nota",
  total_order: "Jumlah Nota",
  pertumbuhan_persen: "Pertumbuhan",
  omset_bulan_ini: "Penjualan Bulan Ini",
  omset_bulan_lalu: "Bulan Lalu",
  rata_rata_bulanan: "Rata-rata / Bulan",
  total_pengeluaran: "Total Pengeluaran",
  jumlah_catatan: "Jumlah Catatan",
  rata_rata_per_hari: "Rata-rata / Hari",
  total_pendapatan: "Total Uang Masuk",
  tunai: "Tunai",
  qris: "QRIS",
  transfer_bank: "Transfer Bank",
  total_topup_deposit: "Total Top Up",
  total_pemakaian_deposit: "Dipakai Bayar",
  sisa_saldo_member: "Sisa Saldo",
  jumlah_aktivitas: "Jumlah Aktivitas",
  total_piutang: "Total Piutang",
  jumlah_nota_belum_lunas: "Nota Belum Lunas",
  rata_rata_piutang: "Rata-rata Piutang",
  laba_bersih: "Untung Bersih",
  margin_persen: "Margin Untung",
  total_layanan_aktif: "Jumlah Layanan",
  total_qty: "Total Qty",
  total_pelanggan: "Total Pelanggan",
  pelanggan_aktif_periode: "Sudah Transaksi",
  repeat_order_count: "Pelanggan Langganan",
  cakupan_persen: "Aktif Bertransaksi",
  pelanggan_baru_periode: "Pelanggan Baru",
  rata_rata_per_minggu: "Rata-rata / Minggu",
  total_belum_datang: "Belum Kembali",
  total_top_pelanggan: "Top Pelanggan",
  total_belanja_top5: "Total Belanja Top 5",
  pos_keuangan: "Keterangan",
  total_biaya: "Total Biaya",
  total_masuk: "Uang Masuk",
  jumlah_transaksi: "Transaksi",
  sisa_piutang: "Belum Dibayar",
  sudah_bayar: "Sudah Dibayar",
  total_nota: "Total Nota",
  nama_layanan: "Layanan",
  jumlah_order: "Jumlah Order",
  total_spent: "Total Belanja",
  no_hp: "No. HP",
  terakhir_transaksi: "Terakhir Datang",
  hari_tidak_aktif: "Lama Tidak Datang (Hari)",
  pl_nama: "Nama Pelanggan",
  pl_nohp: "No. HP",
  pl_alamat: "Alamat",
  deposit_balance: "Saldo Deposit",
};

function labelFor(key: string): string {
  const lower = key.toLowerCase();
  if (FRIENDLY_LABELS[lower]) return FRIENDLY_LABELS[lower];
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCellValue(key: string, val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "number") {
    const k = key.toLowerCase();
    if (k.includes("persen") || k.includes("percent") || k.includes("margin")) {
      return `${val > 0 && k.includes("pertumbuhan") ? "+" : ""}${val.toFixed(1)}%`;
    }
    if (
      k.includes("count") ||
      k.includes("jumlah") ||
      k.includes("qty") ||
      k.includes("order") ||
      k.includes("hari") ||
      k.includes("rank") ||
      k.includes("transaksi") ||
      k.includes("pelanggan") ||
      k.includes("layanan_aktif") ||
      k.includes("belum_datang")
    ) {
      return formatNumber(val);
    }
    return formatRp(val);
  }
  return String(val);
}

function collectScalars(payload: unknown): [string, unknown][] {
  const out: [string, unknown][] = [];
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return out;
  for (const [k, v] of Object.entries(payload as Record<string, unknown>)) {
    if (typeof v === "number" || typeof v === "string") {
      out.push([k, v]);
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const [sk, sv] of Object.entries(v as Record<string, unknown>)) {
        if (typeof sv === "number" || typeof sv === "string") {
          out.push([sk, sv]);
        }
      }
    }
  }
  return out;
}

function reportIconForSlug(slug: ReportSlug, cls: string): ReactNode {
  switch (slug) {
    case "penjualan":
      return <TrendingUp className={cls} strokeWidth={1.85} />;
    case "analisa-omset":
      return <BarChart3 className={cls} strokeWidth={1.85} />;
    case "pendapatan":
      return <Wallet className={cls} strokeWidth={1.85} />;
    case "pengeluaran":
      return <TrendingDown className={cls} strokeWidth={1.85} />;
    case "deposit":
      return <Banknote className={cls} strokeWidth={1.85} />;
    case "piutang":
      return <CreditCard className={cls} strokeWidth={1.85} />;
    case "laba-rugi":
      return <Scale className={cls} strokeWidth={1.85} />;
    case "keuntungan":
      return <CircleDollarSign className={cls} strokeWidth={1.85} />;
    case "transaksi":
      return <Receipt className={cls} strokeWidth={1.85} />;
    case "layanan":
      return <Sparkles className={cls} strokeWidth={1.85} />;
    case "pelanggan":
      return <Users className={cls} strokeWidth={1.85} />;
    case "loyalitas":
      return <Award className={cls} strokeWidth={1.85} />;
  }
}

function watermarkForMetric(slug: ReportSlug, key: string, idx: number): WatermarkVariant {
  const k = key.toLowerCase();
  if (k.includes("order") || k.includes("nota") || k.includes("transaksi") || k.includes("catatan") || k.includes("aktivitas")) {
    return "receipt";
  }
  if (k.includes("pendapatan") || k.includes("tunai") || k.includes("qris") || k.includes("transfer") || k.includes("deposit") || k.includes("saldo") || k.includes("piutang") || k.includes("rata_rata")) {
    return "wallet";
  }
  if (k.includes("omset") || k.includes("penjualan") || k.includes("pertumbuhan") || k.includes("margin") || k.includes("laba") || k.includes("belanja")) {
    return "sales";
  }
  if (k.includes("selesai") || k.includes("layanan") || k.includes("aktif") || k.includes("pelanggan") || k.includes("repeat") || k.includes("cakupan") || k.includes("top")) {
    return "done";
  }
  if (slug === "penjualan" || slug === "analisa-omset") return idx % 2 === 0 ? "sales" : "receipt";
  if (slug === "pendapatan" || slug === "deposit" || slug === "piutang") return "wallet";
  if (slug === "layanan" || slug === "pelanggan" || slug === "loyalitas") return "done";
  const cycle: WatermarkVariant[] = ["sales", "wallet", "receipt", "done"];
  return cycle[idx % cycle.length];
}

type BundleData = {
  primary: unknown;
  secondary?: unknown;
};

export default function ReportDetailClient({ slug }: { slug: ReportSlug }) {
  const router = useRouter();
  const { user, activeOutlet } = useDashboard();
  const meta = findReportCatalogItem(slug);
  const allowedReports = useMemo(() => REPORT_CATALOG.filter((r) => r.allowed(user)), [user]);

  const initialRange = rangeFromPreset("30d");
  const [preset, setPreset] = useState<DatePreset>("month");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [search, setSearch] = useState("");
  const [subTab, setSubTab] = useState<string>("utama");
  const [nonce, setNonce] = useState(0);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!switcherOpen) return;
    function handleOutside(e: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSwitcherOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [switcherOpen]);

  const [bundle, setBundle] = useState<BundleData>({ primary: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const allowed = meta ? meta.allowed(user) : false;

  useEffect(() => {
    if (
      !allowed ||
      slug === "transaksi" ||
      slug === "penjualan" ||
      slug === "analisa-omset" ||
      slug === "laba-rugi" ||
      slug === "keuntungan"
    ) {
      return;
    }
    let alive = true;
    const qs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;

    async function load() {
      setLoading(true);
      setError("");
      try {
        let result: BundleData = { primary: null };
        switch (slug) {
          case "penjualan": {
            const [main, metode] = await Promise.all([
              dashFetch<unknown>(`finance/report-omset?${qs}`),
              dashFetch<unknown>(`finance/report-omset/metode?${qs}`).catch(() => null),
            ]);
            result = { primary: main, secondary: metode };
            break;
          }
          case "analisa-omset": {
            result = { primary: await dashFetch<unknown>(`finance/omset-growth?${qs}`) };
            break;
          }
          case "pengeluaran": {
            const [main, cat] = await Promise.all([
              dashFetch<unknown>(`finance/report-expense?${qs}`),
              dashFetch<unknown>(`finance/report-expense/category?${qs}`).catch(() => null),
            ]);
            result = { primary: main, secondary: cat };
            break;
          }
          case "pendapatan": {
            const [main, methods] = await Promise.all([
              dashFetch<unknown>(`finance/report-income?${qs}`),
              dashFetch<unknown>(`finance/report-income/methods?${qs}`).catch(() => null),
            ]);
            result = { primary: main, secondary: methods };
            break;
          }
          case "deposit": {
            const [main, analytics] = await Promise.all([
              dashFetch<unknown>(`finance/report-deposit?${qs}`),
              dashFetch<unknown>(`finance/report-deposit/analytics?${qs}`).catch(() => null),
            ]);
            result = { primary: main, secondary: analytics };
            break;
          }
          case "piutang": {
            result = { primary: await dashFetch<unknown>(`finance/report-piutang?${qs}`) };
            break;
          }
          case "laba-rugi":
          case "keuntungan": {
            const [pl, metode] = await Promise.all([
              dashFetch<unknown>(`finance/report-profit-loss?${qs}`),
              dashFetch<unknown>(`finance/report-profit-loss/detail-metode?${qs}`).catch(() => null),
            ]);
            result = { primary: pl, secondary: metode };
            break;
          }
          case "layanan": {
            result = { primary: await dashFetch<unknown>(`report/services?${qs}`) };
            break;
          }
          case "pelanggan": {
            const tabKey =
              subTab === "growth" || subTab === "inactive" || subTab === "summary" ? subTab : "coverage";
            result = { primary: await dashFetch<unknown>(`report-customer/${tabKey}?${qs}`) };
            break;
          }
          case "loyalitas": {
            result = { primary: await dashFetch<unknown>(`report-customer/top?${qs}`) };
            break;
          }
        }
        if (alive) setBundle(result);
      } catch (err) {
        if (alive) {
          setBundle({ primary: null });
          setError(err instanceof Error ? err.message : "Gagal memuat data.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [slug, startDate, endDate, subTab, nonce, allowed]);

  const rawRows = useMemo(() => extractList<Record<string, unknown>>(bundle.primary), [bundle.primary]);
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rawRows;
    return rawRows.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }, [rawRows, search]);

  const columns = useMemo(() => {
    if (filteredRows.length === 0) return [];
    return Object.keys(filteredRows[0])
      .filter((k) => typeof filteredRows[0][k] !== "object")
      .slice(0, 6);
  }, [filteredRows]);

  const scalars = useMemo(() => collectScalars(bundle.primary).slice(0, 4), [bundle.primary]);

  const chartBlock = useMemo(() => {
    if (slug === "penjualan") {
      const seriesData = rawRows.map((r, i) => ({
        label: formatShortDate(pickString(r, ["tanggal", "date", "label"], `#${i + 1}`)),
        omset: pickNumber(r, ["total_omset", "omset", "total"]),
      }));
      const metodeList = extractList<Record<string, unknown>>(bundle.secondary);
      const donutSlices: DonutSlice[] = metodeList.map((m, idx) => ({
        name: pickString(m, ["metode", "nama", "name"], `Metode ${idx + 1}`),
        value: pickNumber(m, ["total", "total_omset", "nominal"]),
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
      }));
      return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-8">
            <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Grafik Penjualan</h2>
            <AnalyticsAreaChart
              data={seriesData}
              xKey="label"
              height={230}
              series={[{ key: "omset", label: "Penjualan", color: CHART_COLORS.penjualan }]}
            />
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-4">
            <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Metode Bayar</h2>
            <AnalyticsDonutChart slices={donutSlices} centerLabel="Total" />
          </div>
        </div>
      );
    }

    if (slug === "analisa-omset") {
      const bars = rawRows.map((r, i) => ({
        label: pickString(r, ["bulan", "month", "period", "label"], `Bln ${i + 1}`),
        omset: pickNumber(r, ["omset", "total_omset", "nilai"]),
      }));
      return (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Omset Per Bulan</h2>
          <AnalyticsBarChart
            data={bars}
            xKey="label"
            height={240}
            series={[{ key: "omset", label: "Penjualan", color: CHART_COLORS.penjualan }]}
          />
        </div>
      );
    }

    if (slug === "pengeluaran") {
      const catList = extractList<Record<string, unknown>>(bundle.secondary);
      const source = catList.length > 0 ? catList : rawRows;
      const slices: DonutSlice[] = source.map((r, i) => ({
        name: pickString(r, ["kategori", "category_name", "kexp_nama", "nama"], `Pos ${i + 1}`),
        value: pickNumber(r, ["total_biaya", "total", "nominal"]),
        color: DONUT_PALETTE[i % DONUT_PALETTE.length],
      }));
      return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
            <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Biaya Terbesar</h2>
            <AnalyticsBarChart
              data={slices.map((s) => ({ kategori: s.name, total: s.value }))}
              xKey="kategori"
              layout="vertical"
              height={230}
              series={[{ key: "total", label: "Pengeluaran", color: CHART_COLORS.pengeluaran }]}
            />
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5">
            <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Porsi Biaya</h2>
            <AnalyticsDonutChart slices={slices} centerLabel="Biaya" />
          </div>
        </div>
      );
    }

    if (slug === "pendapatan") {
      const mList = extractList<Record<string, unknown>>(bundle.secondary);
      const src = mList.length > 0 ? mList : rawRows;
      const slices: DonutSlice[] = src.map((r, i) => ({
        name: pickString(r, ["metode", "method_name", "nama"], `Metode ${i + 1}`),
        value: pickNumber(r, ["total_masuk", "total", "nominal"]),
        color: DONUT_PALETTE[i % DONUT_PALETTE.length],
      }));
      return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
            <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Uang Masuk per Metode Bayar</h2>
            <AnalyticsBarChart
              data={slices.map((s) => ({ metode: s.name, total: s.value }))}
              xKey="metode"
              layout="vertical"
              height={230}
              series={[{ key: "total", label: "Uang Masuk", color: CHART_COLORS.pendapatan }]}
            />
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5">
            <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Porsi Metode Bayar</h2>
            <AnalyticsDonutChart slices={slices} centerLabel="Masuk" />
          </div>
        </div>
      );
    }

    if (slug === "deposit") {
      const topup = pickNumber(bundle.primary, ["total_topup_deposit", "total_topup"]);
      const pakai = pickNumber(bundle.primary, ["total_pemakaian_deposit", "pemakaian"]);
      const trend = extractList<Record<string, unknown>>(bundle.secondary).map((r, i) => ({
        label: pickString(r, ["label", "tanggal", "bulan"], `P${i + 1}`),
        topup: pickNumber(r, ["topup", "total_topup"]),
        pemakaian: pickNumber(r, ["pemakaian", "used"]),
      }));
      return (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Top Up vs Pemakaian Deposit</h2>
          <AnalyticsBarChart
            data={trend.length > 0 ? trend : [{ label: "Periode Ini", topup, pemakaian: pakai }]}
            xKey="label"
            height={230}
            series={[
              { key: "topup", label: "Top Up", color: CHART_COLORS.pendapatan },
              { key: "pemakaian", label: "Dipakai", color: CHART_COLORS.piutang },
            ]}
          />
        </div>
      );
    }

    if (slug === "piutang") {
      const totalPiutang = pickNumber(bundle.primary, ["total_piutang", "sisa_piutang"]);
      const sudahBayar = rawRows.reduce((acc, r) => acc + pickNumber(r, ["sudah_bayar", "dp"]), 0);
      const topTagihan = [...rawRows]
        .map((r, idx) => ({
          pelanggan: pickString(r, ["pelanggan", "pl_nama", "nama"], `Pelanggan ${idx + 1}`),
          nota: pickString(r, ["nota", "no_nota", "trx_id"], ""),
          sisa: pickNumber(r, ["sisa_piutang", "total_piutang", "sisa"]),
          total: pickNumber(r, ["total_nota", "total_harga", "total"]),
        }))
        .filter((x) => x.sisa > 0)
        .sort((a, b) => b.sisa - a.sisa)
        .slice(0, 5);
      const maxSisa = topTagihan[0]?.sisa ?? 1;

      return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5">
            <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">
              Sudah Dibayar vs Belum Dibayar
            </h2>
            <AnalyticsDonutChart
              centerLabel="Tagihan"
              slices={[
                { name: "Belum Dibayar", value: totalPiutang, color: CHART_COLORS.pengeluaran },
                { name: "Sudah Dibayar", value: sudahBayar, color: CHART_COLORS.pendapatan },
              ]}
            />
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-sm font-bold text-slate-900">Tagihan Terbesar</h2>
              <span className="text-[11px] text-slate-400">Urut sisa belum dibayar</span>
            </div>
            {topTagihan.length === 0 ? (
              <div className="flex h-40 items-center justify-center text-xs text-slate-400">
                Tidak ada tagihan piutang pada periode ini.
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                {topTagihan.map((item, idx) => {
                  const pct = Math.max(6, Math.round((item.sisa / maxSisa) * 100));
                  return (
                    <div key={`${item.nota}-${idx}`} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 truncate">
                          <span className="font-semibold text-slate-800">{item.pelanggan}</span>
                          {item.nota && (
                            <span className="ml-2 text-[11px] text-slate-400">{item.nota}</span>
                          )}
                        </div>
                        <span className="shrink-0 font-bold tabular-nums text-brand">
                          {formatRp(item.sisa)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-brand/80" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      );
    }

    if (slug === "laba-rugi" || slug === "keuntungan") {
      const pend = pickNumber(bundle.primary, ["total_pendapatan", "pendapatan"]);
      const peng = pickNumber(bundle.primary, ["total_pengeluaran", "pengeluaran"]);
      const laba = pickNumber(bundle.primary, ["laba_bersih", "net_profit"]) || pend - peng;
      const daily = extractList<Record<string, unknown>>(bundle.secondary).map((r, i) => ({
        label: pickString(r, ["tanggal", "label"], `P${i + 1}`),
        pemasukan: pickNumber(r, ["pemasukan", "pendapatan"]),
        pengeluaran: pickNumber(r, ["pengeluaran", "total_biaya"]),
      }));
      return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
            <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Pemasukan vs Pengeluaran</h2>
            <AnalyticsBarChart
              data={
                daily.length > 0
                  ? daily
                  : [
                      { label: "Masuk", pemasukan: pend, pengeluaran: 0 },
                      { label: "Keluar", pemasukan: 0, pengeluaran: peng },
                      { label: "Untung", pemasukan: Math.max(0, laba), pengeluaran: 0 },
                    ]
              }
              xKey="label"
              height={230}
              series={[
                { key: "pemasukan", label: "Uang Masuk", color: CHART_COLORS.pendapatan },
                { key: "pengeluaran", label: "Biaya Keluar", color: CHART_COLORS.pengeluaran },
              ]}
            />
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5">
            <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Porsi Untung &amp; Biaya</h2>
            <AnalyticsDonutChart
              centerLabel="Hasil"
              slices={[
                { name: "Untung Bersih", value: Math.max(0, laba), color: CHART_COLORS.pendapatan },
                { name: "Total Biaya", value: peng, color: CHART_COLORS.pengeluaran },
              ]}
            />
          </div>
        </div>
      );
    }

    if (slug === "layanan") {
      const bars = rawRows.slice(0, 8).map((r, i) => ({
        layanan: pickString(r, ["nama_layanan", "layanan", "nama"], `Layanan ${i + 1}`),
        omset: pickNumber(r, ["total_omset", "omset", "total"]),
      }));
      return (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Layanan Paling Laris</h2>
          <AnalyticsBarChart
            data={bars}
            xKey="layanan"
            layout="vertical"
            height={250}
            series={[{ key: "omset", label: "Penjualan", color: CHART_COLORS.penjualan }]}
          />
        </div>
      );
    }

    if (slug === "pelanggan" && (subTab === "utama" || subTab === "growth")) {
      if (subTab === "growth") {
        const bars = rawRows.map((r, i) => ({
          periode: pickString(r, ["periode", "tanggal", "label"], `P${i + 1}`),
          baru: pickNumber(r, ["pelanggan_baru", "baru"]),
          kembali: pickNumber(r, ["pelanggan_kembali", "lama"]),
        }));
        return (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
            <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Pelanggan Baru vs Kembali</h2>
            <AnalyticsBarChart
              data={bars}
              xKey="periode"
              valueType="number"
              height={230}
              series={[
                { key: "baru", label: "Baru", color: CHART_COLORS.pendapatan },
                { key: "kembali", label: "Langganan", color: CHART_COLORS.penjualan },
              ]}
            />
          </div>
        );
      }
      const total = pickNumber(bundle.primary, ["total_pelanggan", "total"]);
      const aktif = pickNumber(bundle.primary, ["pelanggan_aktif_periode", "active"]);
      return (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">Pelanggan Aktif Periode Ini</h2>
          <AnalyticsDonutChart
            centerLabel="Pelanggan"
            valueType="number"
            slices={[
              { name: "Sudah Transaksi", value: aktif, color: CHART_COLORS.pendapatan },
              { name: "Belum Kembali", value: Math.max(0, total - aktif), color: CHART_COLORS.slate },
            ]}
          />
        </div>
      );
    }

    if (slug === "loyalitas") {
      const top3 = rawRows.slice(0, 3);
      return top3.length > 0 ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {top3.map((c, idx) => {
            const styles = [
              "border-amber-300/80 bg-gradient-to-br from-amber-50/80 to-white",
              "border-slate-300/80 bg-gradient-to-br from-slate-50 to-white",
              "border-orange-200/80 bg-gradient-to-br from-orange-50/70 to-white",
            ][idx];
            const nama = pickString(c, ["nama", "pl_nama", "name"], `#${idx + 1}`);
            const hp = pickString(c, ["no_hp", "pl_nohp", "phone"], "—");
            const orders = pickNumber(c, ["jumlah_order", "total_order"]);
            const spent = pickNumber(c, ["total_spent", "total_belanja", "omset"]);
            return (
              <MotionCard key={`${nama}-${idx}`} index={idx}>
                <article className={`dash-card-interactive h-full rounded-2xl border p-4.5 ${styles}`}>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-slate-800 shadow-2xs">
                      <Award className="h-3.5 w-3.5 text-amber-600" />
                      Juara #{idx + 1}
                    </span>
                    <span className="tabular-nums text-slate-600">{formatNumber(orders)}x cuci</span>
                  </div>
                  <div className="mt-3 font-heading text-base font-extrabold text-slate-900">{nama}</div>
                  <div className="text-xs text-slate-500">{hp}</div>
                  <div className="mt-2.5 font-heading text-xl font-extrabold tabular-nums text-slate-900">
                    {formatRp(spent)}
                  </div>
                </article>
              </MotionCard>
            );
          })}
        </div>
      ) : null;
    }

    return null;
  }, [slug, rawRows, bundle, subTab]);

  if (!meta) return null;

  if (!allowed) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <div className="flex items-center gap-2 font-bold">
          <Lock className="h-4 w-4" />
          Akses {meta.title} Terkunci
        </div>
        <p className="mt-1 text-xs text-amber-800">
          Role akun Anda tidak memiliki izin untuk membuka laporan ini.
        </p>
      </div>
    );
  }

  const keuanganReports = allowedReports.filter((r) => r.group === "keuangan");
  const trxPelangganReports = allowedReports.filter((r) => r.group === "transaksi_pelanggan");

  // Dropdown cepat pindah laporan — Custom Animated Popover Dropdown
  const reportSwitcher = (
    <div ref={switcherRef} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={switcherOpen}
        aria-label="Pilih jenis laporan"
        onClick={() => setSwitcherOpen((v) => !v)}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
          switcherOpen
            ? "border-brand/40 bg-white text-slate-900 shadow-2xs ring-2 ring-brand/10"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900"
        }`}
      >
        {reportIconForSlug(slug, "h-3.5 w-3.5 shrink-0 text-brand")}
        <span>{meta.shortLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
            switcherOpen ? "rotate-180 text-brand" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {switcherOpen && (
          <motion.div
            role="listbox"
            aria-label="Daftar jenis laporan"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 top-full z-50 mt-2 w-64 max-w-[85vw] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
          >
            <div className="dash-scroll max-h-80 space-y-1.5 overflow-y-auto">
              {keuanganReports.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Laporan Usaha · Keuangan
                  </div>
                  <div className="space-y-0.5">
                    {keuanganReports.map((r) => {
                      const active = r.slug === slug;
                      return (
                        <button
                          key={r.slug}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setSwitcherOpen(false);
                            if (!active) router.push(`/dashboard/laporan/${r.slug}`);
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                            active
                              ? "bg-[#fef0f0] font-semibold text-brand"
                              : "font-medium text-slate-700 hover:bg-rose-50/60 hover:text-slate-900"
                          }`}
                        >
                          {reportIconForSlug(
                            r.slug,
                            `h-[15px] w-[15px] shrink-0 ${active ? "text-brand" : "text-slate-400"}`,
                          )}
                          <span className="flex-1 truncate">{r.shortLabel}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {trxPelangganReports.length > 0 && (
                <div className={keuanganReports.length > 0 ? "border-t border-slate-100 pt-1.5" : ""}>
                  <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Laporan Usaha · Transaksi &amp; Pelanggan
                  </div>
                  <div className="space-y-0.5">
                    {trxPelangganReports.map((r) => {
                      const active = r.slug === slug;
                      return (
                        <button
                          key={r.slug}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setSwitcherOpen(false);
                            if (!active) router.push(`/dashboard/laporan/${r.slug}`);
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                            active
                              ? "bg-[#fef0f0] font-semibold text-brand"
                              : "font-medium text-slate-700 hover:bg-rose-50/60 hover:text-slate-900"
                          }`}
                        >
                          {reportIconForSlug(
                            r.slug,
                            `h-[15px] w-[15px] shrink-0 ${active ? "text-brand" : "text-slate-400"}`,
                          )}
                          <span className="flex-1 truncate">{r.shortLabel}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  if (slug === "penjualan") {
    return <SalesReportClient reportSwitcher={reportSwitcher} />;
  }

  if (slug === "analisa-omset") {
    return <AnalisaOmsetClient reportSwitcher={reportSwitcher} />;
  }

  if (slug === "laba-rugi") {
    return <ProfitLossReportClient reportSwitcher={reportSwitcher} />;
  }

  if (slug === "keuntungan") {
    return <KeuntunganReportClient reportSwitcher={reportSwitcher} />;
  }

  if (slug === "transaksi") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
              {meta.title}
            </h1>
            {reportSwitcher}
          </div>
        </div>
        <TransactionsClient />
      </div>
    );
  }

  const exportPayload = {
    filename: `piposmart-${slug}-${startDate}_${endDate}`,
    title: meta.title,
    outletName: activeOutlet?.name,
    periodLabel: `${startDate} s/d ${endDate}`,
    summary: scalars.map(([key, val]) => ({
      label: labelFor(key),
      value: formatCellValue(key, val),
    })),
    headers: columns.map(labelFor),
    rows: filteredRows.map((r) => columns.map((c) => formatCellValue(c, r[c]))),
  };

  return (
    <div className="space-y-5">
      {/* Header Clean: Judul + Dropdown Pindah Laporan + Export Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            {meta.title}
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

      {slug === "pelanggan" && (
        <SlidingSegmentedControl
          layoutId="report-customer-subtab"
          variant="white"
          options={[
            { id: "utama", label: "Aktif" },
            { id: "growth", label: "Pertumbuhan" },
            { id: "inactive", label: "Belum Kembali" },
            { id: "summary", label: "Semua Pelanggan" },
          ]}
          value={subTab}
          onChange={setSubTab}
        />
      )}

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={4} withChart withTable />
      ) : (
        <>
          {/* Kartu Angka Adaptif (1–4 kolom penuh sesuai jumlah metrik) */}
          {scalars.length > 0 && (() => {
            const isSpacious = scalars.length <= 3;
            const gridCols =
              scalars.length === 1
                ? "grid-cols-1"
                : scalars.length === 2
                  ? "grid-cols-1 sm:grid-cols-2"
                  : scalars.length === 3
                    ? "grid-cols-1 sm:grid-cols-3"
                    : "grid-cols-2 lg:grid-cols-4";
            return (
              <section className={`grid gap-3.5 ${gridCols}`}>
                {scalars.map(([key, val], idx) => (
                  <MotionCard key={`${key}-${idx}`} index={idx}>
                    <div
                      className={`dash-card-interactive h-full rounded-2xl border border-slate-200/80 bg-white ${
                        isSpacious ? "p-5" : "p-4.5"
                      }`}
                    >
                      <CardWatermark
                        variant={watermarkForMetric(slug, key, idx)}
                        className={`dash-watermark pointer-events-none absolute -bottom-3 -right-3 select-none text-slate-900 opacity-[0.045] ${
                          isSpacious ? "h-24 w-24" : "h-22 w-22"
                        }`}
                      />
                      <div className="relative z-10">
                        <div className="text-xs text-slate-500">{labelFor(key)}</div>
                        <div
                          className={`mt-2 font-heading font-extrabold tracking-tight tabular-nums text-slate-900 ${
                            isSpacious ? "text-2xl" : "text-xl"
                          }`}
                        >
                          {formatCellValue(key, val)}
                        </div>
                      </div>
                    </div>
                  </MotionCard>
                ))}
              </section>
            );
          })()}

          <MotionSection delay={0.1}>{chartBlock}</MotionSection>

          {/* Tabel Bersih */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
              <h2 className="font-heading text-sm font-bold text-slate-900">Rincian</h2>
              {rawRows.length > 0 && (
                <div className="relative min-w-[200px] sm:w-60">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-brand focus:bg-white"
                  />
                </div>
              )}
            </div>

            {filteredRows.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                Belum ada rincian tambahan pada periode ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-500">
                    <tr>
                      {columns.map((col) => (
                        <th key={col} className="px-5 py-3 font-semibold">
                          {labelFor(col)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {filteredRows.map((row, idx) => (
                      <tr key={idx} className="dash-row-hover">
                        {columns.map((col) => (
                          <td key={col} className="px-5 py-3 text-slate-700">
                            {formatCellValue(col, row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
