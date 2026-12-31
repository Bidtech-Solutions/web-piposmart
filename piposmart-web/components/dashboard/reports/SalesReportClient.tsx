"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  SlidersHorizontal,
  ArrowDownLeft,
  Ban,
  Bike,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  Percent,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  Shirt,
  Tag,
  TrendingUp,
  User,
  Wallet,
  X,
} from "lucide-react";

import AnalyticsAreaChart from "@/components/dashboard/charts/AnalyticsAreaChart";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import ExportMenuButton from "@/components/dashboard/charts/ExportMenuButton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import {
  MotionCard,
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import {
  CardWatermark,
  type WatermarkVariant,
} from "@/components/dashboard/LaundryWatermark";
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
import type { ExportPairedRow, ExportReportPayload } from "@/lib/dashboard/report-export";
import { CHART_COLORS, formatShortDate } from "@/lib/dashboard/report-utils";

type DetailTab = "keuangan" | "transaksi" | "nota";
type NotaStatusChip = "semua" | "Lunas" | "Belum Lunas" | "DP" | "Batal";

type FilterOption = { value: string; label: string; disabled?: boolean };
type CustomerOption = { id: string; name: string; phone?: string };
// Filter khusus Riwayat Nota (seperti filter di "Riwayat Transaksi" pada mobile).
type NotaFilter = {
  startDate: string;
  endDate: string;
  statusPesanan: string;
  metode: string;
  pelangganId: string;
  pelangganNama: string;
};

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

const PERIOD_PRESETS = [
  { id: "today", label: "Hari Ini" },
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "year", label: "Tahun Ini" },
  { id: "custom", label: "Rentang Tanggal" },
] as const;

// Selaras _statusBayarOptions di omset_filter_sheet.dart mobile
const STATUS_BAYAR_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Status" },
  { value: "Lunas", label: "Lunas" },
  { value: "Belum Lunas", label: "Belum Lunas" },
  { value: "DP", label: "DP" },
  { value: "Belum Lunas dan DP", label: "Belum Lunas & DP" },
];

// Selaras _statusPesananOptions di omset_filter_sheet.dart mobile
const STATUS_PESANAN_BASE = [
  "Diterima",
  "Diproses",
  "Siap Diambil",
  "Selesai",
  "Batal",
] as const;

const FALLBACK_METODE = ["Tunai", "QRIS", "Transfer", "Deposit"];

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

function FilterSelectPopover({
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
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border h-9 px-3 text-xs font-semibold transition ${
          open || value
            ? "border-brand/45 bg-white text-slate-900 shadow-2xs ring-2 ring-brand/10"
            : "border-slate-200/90 bg-white text-slate-700 shadow-2xs hover:border-slate-300 hover:text-slate-900"
        }`}
      >
        <span className="font-medium text-slate-400">{prefix}:</span>
        <span className="max-w-[130px] truncate">{activeOpt?.label ?? "Semua"}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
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
            className="absolute left-0 top-full z-40 mt-1.5 max-h-60 w-48 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
          >
            <div className="space-y-0.5">
              {options.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={`${opt.value}-${opt.label}`}
                    type="button"
                    role="option"
                    disabled={opt.disabled}
                    aria-selected={active}
                    onClick={() => {
                      if (opt.disabled) return;
                      setOpen(false);
                      onChange(opt.value);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                      opt.disabled
                        ? "cursor-not-allowed text-slate-300 line-through"
                        : active
                          ? "cursor-pointer bg-[#fef0f0] font-bold text-brand"
                          : "cursor-pointer font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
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

function CustomerSearchPopover({
  value,
  selectedName,
  customers,
  onChange,
}: {
  value: string;
  selectedName: string;
  customers: CustomerOption[];
  onChange: (id: string, name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement | null>(null);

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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers.slice(0, 60);
    return customers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.phone && c.phone.toLowerCase().includes(q)),
      )
      .slice(0, 60);
  }, [customers, query]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border h-9 px-3 text-xs font-semibold transition ${
          open || value
            ? "border-brand/45 bg-white text-slate-900 shadow-2xs ring-2 ring-brand/10"
            : "border-slate-200/90 bg-white text-slate-700 shadow-2xs hover:border-slate-300 hover:text-slate-900"
        }`}
      >
        <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span className="max-w-[130px] truncate">{selectedName || "Pelanggan"}</span>
        {value ? (
          <span
            role="button"
            tabIndex={0}
            aria-label="Hapus filter pelanggan"
            onClick={(e) => {
              e.stopPropagation();
              onChange("", "");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation();
                onChange("", "");
              }
            }}
            className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200/80 text-slate-600 hover:bg-brand hover:text-white"
          >
            <X className="h-2.5 w-2.5" />
          </span>
        ) : (
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
              open ? "rotate-180 text-brand" : ""
            }`}
          />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-full z-40 mt-1.5 w-60 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-2 shadow-xl shadow-slate-900/10"
          >
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama / HP pelanggan..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs font-medium text-slate-900 outline-none focus:border-brand focus:bg-white"
              />
            </div>

            <div className="dash-scroll max-h-52 space-y-0.5 overflow-y-auto">
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => {
                  setOpen(false);
                  onChange("", "");
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs ${
                  !value
                    ? "bg-[#fef0f0] font-bold text-brand"
                    : "font-semibold text-slate-700 hover:bg-rose-50/60"
                }`}
              >
                <span>Semua Pelanggan</span>
                {!value && <Check className="h-3.5 w-3.5 text-brand" />}
              </button>

              {filtered.length === 0 ? (
                <div className="px-2.5 py-4 text-center text-[11px] font-medium text-slate-400">
                  Pelanggan tidak ditemukan.
                </div>
              ) : (
                filtered.map((c) => {
                  const active = c.id === value;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setOpen(false);
                        onChange(c.id, c.name);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs ${
                        active
                          ? "bg-[#fef0f0] font-bold text-brand"
                          : "font-semibold text-slate-700 hover:bg-rose-50/60"
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{c.name}</span>
                        {c.phone && (
                          <span className="block truncate text-[10.5px] font-normal text-slate-400">
                            {c.phone}
                          </span>
                        )}
                      </span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
                    </button>
                  );
                })
              )}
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
  if (s === "lunas" || s === "selesai") return "bg-emerald-50 text-emerald-700";
  if (s === "dp" || s === "diproses" || s === "siap diambil") return "bg-blue-50 text-blue-700";
  if (s.includes("batal")) return "bg-red-50 text-brand";
  return "bg-amber-50 text-amber-700";
}

function mapNotaExportRow(r: Record<string, unknown>): (string | number)[] {
  const invoice = pickString(r, ["tr_invoice", "no_nota", "trx_id", "invoice", "id"], "—");
  const rawDate = pickString(r, ["created_at", "tanggal_masuk", "trx_tgl_masuk", "tanggal"], "");
  const tanggal = rawDate ? formatDateID(rawDate) : "—";
  const pelanggan = pickString(r, ["pelanggan_nama", "nama_pelanggan", "customer_name"], "—");
  const statusOrder = pickString(r, ["status_order", "status_pesanan"], "—");
  const statusBayar = pickString(r, ["status_pembayaran", "status"], "—");
  const dpAmount = pickNumber(r, ["dp_amount", "dp"]);
  const diskon = pickNumber(r, ["potongan_diskon", "diskon"]);
  const totalAkhir = pickNumber(r, ["total_akhir", "total_harga", "trx_total", "total"]);
  const metode = pickString(r, ["metode_pembayaran", "metode"], "—");

  return [
    invoice,
    tanggal,
    pelanggan,
    statusOrder,
    statusBayar,
    formatRp(dpAmount),
    formatRp(diskon),
    formatRp(totalAkhir),
    metode,
  ];
}

export default function SalesReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  // Default Hari Ini selaras OmsetDayScreen mobile
  const initialRange = rangeFromPreset("today");
  const [preset, setPreset] = useState<DatePreset>("today");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);

  // 4 Filter Penjualan selaras OmsetFilterSheet mobile
  const [statusFilter, setStatusFilter] = useState("");
  const [statusPesananFilter, setStatusPesananFilter] = useState("");
  const [metodeFilter, setMetodeFilter] = useState("");
  const [pelangganId, setPelangganId] = useState("");
  const [pelangganNama, setPelangganNama] = useState("");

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
  const [customers, setCustomers] = useState<CustomerOption[]>([]);

  const [notaLoading, setNotaLoading] = useState(false);
  const [notaRows, setNotaRows] = useState<Record<string, unknown>[]>([]);

  // Aturan mobile: Status "Selesai" tidak berlaku untuk pesanan yang belum lunas / DP
  const selesaiDisabled =
    statusFilter.startsWith("Belum Lunas") || statusFilter === "DP";

  const handleStatusBayarChange = useCallback((next: string) => {
    setStatusFilter(next);
    if (next.startsWith("Belum Lunas") || next === "DP") {
      setStatusPesananFilter((prev) => (prev === "Selesai" ? "" : prev));
    }
  }, []);

  const statusPesananOptions: FilterOption[] = useMemo(
    () => [
      { value: "", label: "Semua Pesanan" },
      ...STATUS_PESANAN_BASE.map((st) => ({
        value: st,
        label: st,
        disabled: st === "Selesai" && selesaiDisabled,
      })),
    ],
    [selesaiDisabled],
  );

  // Muat daftar pelanggan sekali untuk dropdown filter pelanggan (selaras mobile)
  useEffect(() => {
    let alive = true;
    async function loadCustomers() {
      try {
        const res = await dashFetch<unknown>("pelanggan?limit=200");
        const list = extractList<Record<string, unknown>>(res);
        if (!alive) return;
        const mapped: CustomerOption[] = list
          .map((c) => ({
            id: pickString(c, ["pl_id", "id", "pelanggan_id"], ""),
            name: pickString(c, ["pl_nama", "nama", "name"], ""),
            phone: pickString(c, ["pl_nohp", "no_hp", "phone"], ""),
          }))
          .filter((c) => c.id !== "" && c.name !== "");
        setCustomers(mapped);
      } catch {
        // Jika akun tidak punya akses daftar pelanggan, biarkan kosong
      }
    }
    void loadCustomers();
    return () => {
      alive = false;
    };
  }, []);

  // Muat ringkasan penjualan, grafik, metode, antar jemput, dan pemakaian diskon
  useEffect(() => {
    let alive = true;
    const summaryQs = new URLSearchParams({ date: startDate, end_date: endDate });
    if (statusFilter) summaryQs.set("status_pembayaran", statusFilter);
    if (statusPesananFilter) summaryQs.set("status_pesanan", statusPesananFilter);
    if (metodeFilter) summaryQs.set("metode", metodeFilter);
    if (pelangganId) summaryQs.set("pelanggan_id", pelangganId);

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
  }, [startDate, endDate, statusFilter, statusPesananFilter, metodeFilter, pelangganId, nonce]);

  // Riwayat Nota awalnya mengikuti filter laporan; begitu diubah di tab ini, hanya
  // riwayat yang terpengaruh. Mengubah filter laporan mengembalikannya mengikuti.
  const pageFilterKey = [startDate, endDate, statusFilter, statusPesananFilter, metodeFilter, pelangganId].join("|");
  const [notaOverride, setNotaOverride] = useState<{ key: string; value: NotaFilter } | null>(null);
  const [notaFilterOpen, setNotaFilterOpen] = useState(false);
  const notaCustom = notaOverride?.key === pageFilterKey ? notaOverride.value : null;
  const notaStart = notaCustom?.startDate ?? startDate;
  const notaEnd = notaCustom?.endDate ?? endDate;
  const notaStatusPesanan = notaCustom?.statusPesanan ?? statusPesananFilter;
  const notaMetode = notaCustom?.metode ?? metodeFilter;
  const notaPelangganId = notaCustom?.pelangganId ?? pelangganId;
  const notaPelangganNama = notaCustom?.pelangganNama ?? pelangganNama;
  const hasNotaFilter = notaCustom !== null;

  function patchNotaFilter(patch: Partial<NotaFilter>) {
    setNotaOverride({
      key: pageFilterKey,
      value: {
        startDate: notaStart,
        endDate: notaEnd,
        statusPesanan: notaStatusPesanan,
        metode: notaMetode,
        pelangganId: notaPelangganId,
        pelangganNama: notaPelangganNama,
        ...patch,
      },
    });
  }

  // Muat Riwayat Nota saat tab Riwayat Nota dibuka atau filter berubah
  useEffect(() => {
    if (tab !== "nota") return;
    let alive = true;
    const qs = new URLSearchParams({ date: notaStart, end_date: notaEnd, page: "1", limit: "100" });

    if (notaChip === "Batal") {
      qs.set("status_pesanan", "Batal");
    } else {
      if (notaChip === "Belum Lunas") qs.set("status_pembayaran", "Belum Lunas dan DP");
      else if (notaChip !== "semua") qs.set("status_pembayaran", notaChip);
      else if (statusFilter && !hasNotaFilter) qs.set("status_pembayaran", statusFilter);
      if (notaStatusPesanan && (notaChip === "semua" || hasNotaFilter)) {
        qs.set("status_pesanan", notaStatusPesanan);
      }
    }
    if (notaMetode) qs.set("metode", notaMetode);
    if (notaPelangganId) qs.set("pelanggan_id", notaPelangganId);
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
  }, [
    tab,
    notaStart,
    notaEnd,
    notaChip,
    statusFilter,
    hasNotaFilter,
    notaStatusPesanan,
    notaMetode,
    notaPelangganId,
    notaSearch,
    nonce,
  ]);

  // Opsi metode dinamis dari API (fallback ke daftar baku jika API kosong)
  const metodeFilterOptions: FilterOption[] = useMemo(() => {
    const names = new Set<string>();
    if (Array.isArray(metodeRaw)) {
      for (const item of metodeRaw) {
        if (typeof item === "string" && item.trim()) {
          names.add(item.trim());
        } else if (item && typeof item === "object") {
          const n = pickString(item as Record<string, unknown>, ["metode", "nama", "name"], "");
          if (n) names.add(n);
        }
      }
    } else {
      for (const item of extractList<Record<string, unknown>>(metodeRaw)) {
        const n = pickString(item, ["metode", "nama", "name"], "");
        if (n) names.add(n);
      }
    }
    const list = names.size > 0 ? Array.from(names) : FALLBACK_METODE;
    return [
      { value: "", label: "Semua Metode" },
      ...list.map((m) => ({ value: m, label: m })),
    ];
  }, [metodeRaw]);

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
    const flatLayananRows: (string | number)[][] = [];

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
      flatLayananRows.push([kategori, nama, formatNumber(qty), satuan]);
    }

    const chartRows = extractList<Record<string, unknown>>(omsetRaw).map((r, i) => ({
      label: formatShortDate(pickString(r, ["tanggal", "date", "label"], `#${i + 1}`)),
      omset: pickNumber(r, ["total_omset", "omset", "total"]),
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
      flatLayananRows,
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
    };
  }, [summaryRaw, omsetRaw, antarJemputRaw, diskonRaw]);

  const filterLabelText = useMemo(() => {
    const parts = [
      statusFilter || "",
      statusPesananFilter ? `Pesanan: ${statusPesananFilter}` : "",
      metodeFilter ? `Metode: ${metodeFilter}` : "",
      pelangganNama ? `Pelanggan: ${pelangganNama}` : "",
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(" | ") : "Semua Status";
  }, [statusFilter, statusPesananFilter, metodeFilter, pelangganNama]);

  const hasActiveFilter = Boolean(
    statusFilter || statusPesananFilter || metodeFilter || pelangganId || preset !== "today",
  );

  function resetAllFilters() {
    const r = rangeFromPreset("today");
    setPreset("today");
    setStartDate(r.startDate);
    setEndDate(r.endDate);
    setStatusFilter("");
    setStatusPesananFilter("");
    setMetodeFilter("");
    setPelangganId("");
    setPelangganNama("");
    setNotaChip("semua");
    setNotaSearch("");
    setNotaOverride(null);
  }

  // Susun dokumen Export Laporan Penjualan 100% sesuai sales_export_data.dart & sales_report_pdf_builder.dart mobile
  const buildMobileSalesExportPayload = useCallback(
    (allTransactions: Record<string, unknown>[]): ExportReportPayload => {
      const k = parsed.keuangan;
      const t = parsed.transaksi;

      // 3 Metrik Utama di Kartu Hero Merah (persis mobile)
      const summary = [
        { label: "Total Penjualan", value: formatRp(k.totalPenjualan) },
        { label: "Total Pendapatan Kotor", value: formatRp(k.pendapatanKotor) },
        { label: "Total Transaksi", value: formatNumber(t.total) },
      ];

      // 8 Baris Ringkasan 2 Kolom (persis mobile)
      const pairedSummary: ExportPairedRow[] = [
        ["Total Diskon", formatRp(k.totalDiskon), "Transaksi Diskon", `${formatNumber(t.diskon)} Transaksi`],
        ["Total Pembulatan", formatRp(k.totalPembulatan), "", ""],
        ["DP Diterima", formatRp(k.totalDp), "Transaksi DP", `${formatNumber(t.dp)} Transaksi`],
        ["Total Lunas", formatRp(k.totalLunas), "Transaksi Lunas", `${formatNumber(t.lunas)} Transaksi`],
        ["Total Belum Lunas", formatRp(k.totalBelumLunas), "Transaksi Belum Lunas", `${formatNumber(t.belumLunas)} Transaksi`],
        ["Deposit", formatRp(k.totalDeposit), "Transaksi Deposit", `${formatNumber(t.deposit)} Transaksi`],
        ["Total Batal Lunas (Refund)", formatRp(k.totalBatalLunas), "Batal Lunas", `${formatNumber(t.batalLunas)} Transaksi`],
        ["Total Batal Belum Lunas", formatRp(k.totalBatalBelumLunas), "Batal Belum Lunas", `${formatNumber(t.batalBelumLunas)} Transaksi`],
      ];

      return {
        filename: `piposmart-laporan-penjualan-${startDate}_${endDate}`,
        title: "Laporan Penjualan",
        outletName: activeOutlet?.name,
        periodLabel: startDate === endDate ? formatDateID(startDate) : `${formatDateID(startDate)} - ${formatDateID(endDate)}`,
        filterLabel: filterLabelText,
        summary,
        pairedSummary,
        tableTitle: "Daftar Transaksi",
        tableSubtitle: "Seluruh nota penjualan sesuai periode dan filter aktif.",
        leftAlignedColumns: [0, 2],
        headers: [
          "Nomor Transaksi",
          "Tanggal Transaksi",
          "Pelanggan",
          "Status Pesanan",
          "Status Pembayaran",
          "DP",
          "Diskon",
          "Harga Penjualan",
          "Metode Bayar",
        ],
        rows: allTransactions.map(mapNotaExportRow),
        extraTables: [
          {
            title: "Kategori Layanan",
            headers: ["Kategori", "Layanan", "Qty", "Satuan"],
            rows: parsed.flatLayananRows,
            leftAlignedColumns: [0, 1],
            emptyText: "Belum ada rincian layanan pada periode ini",
          },
        ],
      };
    },
    [activeOutlet?.name, endDate, filterLabelText, parsed, startDate],
  );

  // Fallback payload untuk status tombol enabled/disabled
  const baseExportPayload = useMemo(
    () => buildMobileSalesExportPayload(notaRows),
    [buildMobileSalesExportPayload, notaRows],
  );

  // Tarik seluruh halaman nota dari API saat user klik Export PDF / Excel (persis loadSalesExportData mobile)
  const prepareSalesExportPayload = useCallback(async (): Promise<ExportReportPayload> => {
    const allRows: Record<string, unknown>[] = [];
    const maxPages = 50;
    for (let page = 1; page <= maxPages; page++) {
      const qs = new URLSearchParams({
        date: startDate,
        end_date: endDate,
        page: String(page),
        limit: "100",
      });
      if (statusFilter) qs.set("status_pembayaran", statusFilter);
      if (statusPesananFilter) qs.set("status_pesanan", statusPesananFilter);
      if (metodeFilter) qs.set("metode", metodeFilter);
      if (pelangganId) qs.set("pelanggan_id", pelangganId);

      const res = await dashFetch<Record<string, unknown>>(
        `finance/report-omset/detail?${qs.toString()}`,
      ).catch(() => null);
      if (!res) break;

      const list = extractList<Record<string, unknown>>(res);
      allRows.push(...list);
      const total = Number(res.total ?? 0) || 0;
      if (list.length === 0 || list.length < 100 || (total > 0 && allRows.length >= total)) {
        break;
      }
    }
    return buildMobileSalesExportPayload(allRows);
  }, [
    buildMobileSalesExportPayload,
    endDate,
    metodeFilter,
    pelangganId,
    startDate,
    statusFilter,
    statusPesananFilter,
  ]);

  const periodBadgeLabel =
    startDate === endDate ? formatDateID(startDate) : `${formatDateID(startDate)} – ${formatDateID(endDate)}`;

  const topCards: {
    label: string;
    value: string;
    gradient: string;
    icon: ReactNode;
    watermark: WatermarkVariant;
  }[] = [
    {
      label: "Total Penjualan",
      value: formatRp(parsed.keuangan.totalPenjualan),
      gradient: "from-[#3B82F6] to-[#1D4ED8]",
      icon: <TrendingUp className="h-4.5 w-4.5" strokeWidth={2.2} />,
      watermark: "sales",
    },
    {
      label: "Total Pendapatan Kotor",
      value: formatRp(parsed.keuangan.pendapatanKotor),
      gradient: "from-[#0EA5E9] to-[#0369A1]",
      icon: <Wallet className="h-4.5 w-4.5" strokeWidth={2.2} />,
      watermark: "wallet",
    },
    {
      label: "Lunas",
      value: formatRp(parsed.keuangan.totalLunas),
      gradient: "from-[#10B981] to-[#047857]",
      icon: <CheckCircle2 className="h-4.5 w-4.5" strokeWidth={2.2} />,
      watermark: "done",
    },
    {
      label: "Total Transaksi",
      value: formatNumber(parsed.transaksi.total),
      gradient: "from-[#6366F1] to-[#4338CA]",
      icon: <Receipt className="h-4.5 w-4.5" strokeWidth={2.2} />,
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
          <ExportMenuButton
            payload={baseExportPayload}
            preparePayload={prepareSalesExportPayload}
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

      {/* Bar Filter Simpel Seperti Dashboard: Periode Kiri + Tanggal & Dropdown Filter Kanan */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <SlidingSegmentedControl
              layoutId="sales-period-pill"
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
              <span>{periodBadgeLabel}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FilterSelectPopover
              prefix="Bayar"
              value={statusFilter}
              options={STATUS_BAYAR_OPTIONS}
              onChange={handleStatusBayarChange}
            />
            <FilterSelectPopover
              prefix="Pesanan"
              value={statusPesananFilter}
              options={statusPesananOptions}
              onChange={setStatusPesananFilter}
            />
            <FilterSelectPopover
              prefix="Metode"
              value={metodeFilter}
              options={metodeFilterOptions}
              onChange={setMetodeFilter}
            />
            <CustomerSearchPopover
              value={pelangganId}
              selectedName={pelangganNama}
              customers={customers}
              onChange={(id, name) => {
                setPelangganId(id);
                setPelangganNama(name);
              }}
            />
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                title="Reset semua filter"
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
        <AnalyticsSkeleton cards={4} withChart withTable />
      ) : (
        <>
          {/* BLOK 1: 4 KARTU UTAMA BERWARNA + BERIKON + WATERMARK SUDUT KANAN BAWAH */}
          <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {topCards.map((card, idx) => (
              <MotionCard key={card.label} index={idx}>
                <div
                  className={`relative flex h-full min-h-[114px] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-white shadow-[0_6px_18px_-8px_rgba(15,23,42,0.28)] transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-10px_rgba(15,23,42,0.34)] ${card.gradient}`}
                >
                  <CardWatermark
                    variant={card.watermark}
                    className="pointer-events-none absolute -right-5 -bottom-5 h-20 w-20 select-none text-white opacity-[0.16]"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">
                      {card.icon}
                    </span>
                  </div>
                  <div className="relative z-10 mt-3">
                    <div className="text-xs font-bold text-white/90">{card.label}</div>
                    <div className="mt-0.5 font-heading text-lg font-extrabold tracking-tight tabular-nums text-white sm:text-xl">
                      {card.value}
                    </div>
                  </div>
                </div>
              </MotionCard>
            ))}
          </section>

          {/* BLOK 2: GRAFIK PENJUALAN PENUH (TANPA KOTAK DONUT KOSONG) */}
          <MotionSection delay={0.08}>
            <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
              <h2 className="mb-3 font-heading text-sm font-extrabold text-slate-900">Grafik Penjualan</h2>
              <AnalyticsAreaChart
                data={parsed.chartRows}
                xKey="label"
                height={230}
                series={[{ key: "omset", label: "Penjualan", color: CHART_COLORS.penjualan }]}
              />
            </div>
          </MotionSection>

          {/* BLOK 3: TAB STRIP + MASING-MASING CARD PUTIH BERIKON SEPERTI MOBILE */}
          <MotionSection delay={0.14} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SlidingSegmentedControl
                layoutId="sales-report-tab"
                variant="white"
                options={DETAIL_TABS}
                value={tab}
                onChange={setTab}
              />
              <span className="text-xs font-semibold text-slate-500">
                Periode {tab === "nota" ? notaStart : startDate} s/d {tab === "nota" ? notaEnd : endDate}
              </span>
            </div>

            <AnimatePresence mode="wait">
              {tab === "keuangan" && (
                <motion.div
                  key="keuangan"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-4 text-xs"
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Card 1: Pemasukan (ikon hijau seperti mobile) */}
                    <div className={`flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                      <div>
                        <div className="mb-3 flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                            <ArrowDownLeft className="h-4.5 w-4.5" strokeWidth={2.2} />
                          </span>
                          <span className="font-heading text-sm font-extrabold text-slate-900">
                            Pemasukan
                          </span>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {[
                            ["Total Penjualan", parsed.keuangan.totalPenjualan, "text-blue-600"],
                            ["Total Pelunasan", parsed.keuangan.totalLunas, "text-cyan-700"],
                            ["Total Deposit", parsed.keuangan.totalDeposit, "text-violet-700"],
                            ["Total DP", parsed.keuangan.totalDp, "text-amber-600"],
                          ].map(([lbl, val, cls]) => (
                            <div key={String(lbl)} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5">
                              <span className="font-medium text-slate-600">{lbl}</span>
                              <span className={`font-bold tabular-nums ${cls}`}>{formatRp(val)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-3 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2.5">
                        <div className="flex justify-between gap-3 text-sm font-extrabold text-emerald-700">
                          <span>Total Pendapatan Kotor</span>
                          <span className="tabular-nums">{formatRp(parsed.keuangan.pendapatanKotor)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Card 2: Potongan & Pembatalan (ikon merah seperti mobile) */}
                    <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                      <div className="mb-3 flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                          <Ban className="h-4.5 w-4.5" strokeWidth={2.2} />
                        </span>
                        <span className="font-heading text-sm font-extrabold text-slate-900">
                          Potongan &amp; Pembatalan
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {[
                          ["Total Diskon", parsed.keuangan.totalDiskon, "text-amber-600"],
                          ["Total Pembulatan", parsed.keuangan.totalPembulatan, "text-sky-600"],
                          ["Total Batal", parsed.keuangan.totalBatal, "text-brand"],
                          ["Total Batal Lunas (Refund)", parsed.keuangan.totalBatalLunas, "text-pink-600"],
                          ["Total Batal Belum Lunas", parsed.keuangan.totalBatalBelumLunas, "text-orange-600"],
                        ].map(([lbl, val, cls]) => (
                          <div key={String(lbl)} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5">
                            <span className="font-medium text-slate-600">{lbl}</span>
                            <span className={`font-bold tabular-nums ${cls}`}>{formatRp(val)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Sorotan Total Pendapatan Kotor (persis kartu bawah Tab Keuangan mobile) */}
                  <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-brand">
                        <Wallet className="h-5 w-5" strokeWidth={2.1} />
                      </span>
                      <div>
                        <div className="text-xs font-bold text-slate-500">Total Pendapatan Kotor</div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-slate-500">
                          Uang masuk periode ini, belum dipotong biaya operasional.
                        </div>
                      </div>
                    </div>
                    <div className="font-heading text-2xl font-extrabold tracking-tight tabular-nums text-slate-900">
                      {formatRp(parsed.keuangan.pendapatanKotor)}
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
                  className="grid grid-cols-1 items-stretch gap-4 text-xs md:grid-cols-2 xl:grid-cols-3"
                >
                  {/* Kolom kiri: status pembayaran, diskon/batal/deposit, pemakaian diskon */}
                  <div className="flex flex-col gap-4">
                    <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                      <div className="mb-3 flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                          <Receipt className="h-4.5 w-4.5" strokeWidth={2.1} />
                        </span>
                        <span className="font-heading text-sm font-extrabold text-slate-900">
                          Status Pembayaran
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {[
                          ["Total Transaksi", `${formatNumber(parsed.transaksi.total)} Transaksi`],
                          ["Transaksi Lunas", `${formatNumber(parsed.transaksi.lunas)} Transaksi`],
                          ["Transaksi Belum Lunas", `${formatNumber(parsed.transaksi.belumLunas)} Transaksi`],
                          ["DP (info)", `${formatNumber(parsed.transaksi.dp)} nota`],
                          ["Bayar Langsung", `${formatNumber(parsed.transaksi.bayarLangsung)} Transaksi`],
                        ].map(([lbl, val]) => (
                          <div key={lbl} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="font-medium text-slate-600">{lbl}</span>
                            <span className="font-bold tabular-nums text-slate-900">{val}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                      <div className="mb-3 flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                          <Tag className="h-4.5 w-4.5" strokeWidth={2.1} />
                        </span>
                        <span className="font-heading text-sm font-extrabold text-slate-900">
                          Diskon, Batal &amp; Deposit
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {[
                          ["Transaksi Diskon", `${formatNumber(parsed.transaksi.diskon)} Transaksi`],
                          ["Batal Lunas", `${formatNumber(parsed.transaksi.batalLunas)} Transaksi`],
                          ["Batal Belum Lunas", `${formatNumber(parsed.transaksi.batalBelumLunas)} Transaksi`],
                          ["Transaksi Deposit", `${formatNumber(parsed.transaksi.deposit)} Transaksi`],
                        ].map(([lbl, val]) => (
                          <div key={lbl} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                            <span className="font-medium text-slate-600">{lbl}</span>
                            <span className="font-bold tabular-nums text-slate-900">{val}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className={`flex-1 rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                            <Percent className="h-4.5 w-4.5" strokeWidth={2.1} />
                          </span>
                          <span className="font-heading text-sm font-extrabold text-slate-900">
                            Pemakaian Diskon
                          </span>
                        </div>
                        {parsed.diskon && (
                          <span className="font-heading text-xs font-extrabold tabular-nums text-brand">
                            - {formatRp(parsed.diskon.totalPotongan)}
                          </span>
                        )}
                      </div>
                      {!parsed.diskon ? (
                        <div className="py-4 text-center font-medium text-slate-400">
                          Tidak ada data diskon.
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-1.5">
                            <span className="font-medium text-slate-600">Nota Berdiskon</span>
                            <span className="font-bold tabular-nums text-slate-900">
                              {formatNumber(parsed.diskon.notaBerdiskon)} / {formatNumber(parsed.diskon.totalNota)}
                            </span>
                          </div>
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-1.5">
                            <span className="font-medium text-slate-600">Nasabah Berdiskon</span>
                            <span className="font-bold tabular-nums text-slate-900">
                              {formatNumber(parsed.diskon.nasabahBerdiskon)} nasabah
                            </span>
                          </div>
                          {parsed.diskon.rows.length > 0 && (
                            <div className="dash-scroll max-h-36 divide-y divide-slate-100 overflow-y-auto pt-1 pr-1">
                              {parsed.diskon.rows.map((r, idx) => (
                                <div key={idx} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-1.5">
                                  <span className="truncate font-medium text-slate-600">
                                    {pickString(r, ["nama", "pelanggan_nama"], "Nasabah")}
                                  </span>
                                  <span className="shrink-0 font-bold tabular-nums text-brand">
                                    - {formatRp(pickNumber(r, ["potongan", "total_potongan"]))}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Kolom tengah: daftar panjang digulir, tidak memanjangkan baris */}
                  <div className="relative">
                    <div className={`flex flex-col xl:absolute xl:inset-0 rounded-2xl border border-slate-200/80 bg-white p-5 ${CARD_SHADOW_CLS}`}>
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                            <Shirt className="h-4.5 w-4.5" strokeWidth={2.1} />
                          </span>
                          <span className="font-heading text-sm font-extrabold text-slate-900">
                            Layanan Terjual
                          </span>
                        </div>
                        {parsed.unitTotals.length > 0 && (
                          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-brand">
                            {parsed.unitTotals.map((u) => `${formatNumber(u.qty)} ${u.label}`).join(" • ")}
                          </span>
                        )}
                      </div>
                      {parsed.groupedLayanan.length === 0 ? (
                        <div className="py-6 text-center font-medium text-slate-400">
                          Belum ada rincian layanan pada periode ini.
                        </div>
                      ) : (
                        <div className="dash-scroll max-h-80 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 xl:max-h-none">
                          {parsed.groupedLayanan.map(([kategori, items]) => (
                            <div key={kategori}>
                              <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                {kategori}
                              </div>
                              <div className="divide-y divide-slate-100">
                                {items.map((item, idx) => (
                                  <div key={`${item.nama}-${idx}`} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                                    <span className="truncate font-medium text-slate-700">{item.nama}</span>
                                    <span className="shrink-0 font-bold tabular-nums text-slate-900">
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
                  </div>

                  {/* Kolom kanan: pendapatan antar jemput */}
                  <div className="relative md:col-span-2 xl:col-span-1">
                    <div className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 xl:absolute xl:inset-0 ${CARD_SHADOW_CLS}`}>
                      <div className="mb-3 flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
                          <Bike className="h-4.5 w-4.5" strokeWidth={2.1} />
                        </span>
                        <span className="font-heading text-sm font-extrabold text-slate-900">
                          Pendapatan Antar Jemput
                        </span>
                      </div>
                      {!parsed.antarJemput ? (
                        <div className="py-3 text-center font-medium text-slate-400">
                          Tidak ada data antar jemput.
                        </div>
                      ) : (
                        <div className="flex min-h-0 flex-1 flex-col divide-y divide-slate-100">
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2 font-extrabold">
                            <span className="text-slate-700">Total Antar Jemput</span>
                            <span className="tabular-nums text-slate-900">{formatRp(parsed.antarJemput.total)}</span>
                          </div>
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-1.5">
                            <span className="font-medium text-slate-600">Jemput</span>
                            <span className="font-bold tabular-nums text-slate-900">{formatRp(parsed.antarJemput.jemput)}</span>
                          </div>
                          <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-1.5">
                            <span className="font-medium text-slate-600">Antar</span>
                            <span className="font-bold tabular-nums text-slate-900">{formatRp(parsed.antarJemput.antar)}</span>
                          </div>
                          {parsed.antarJemput.rows.length > 0 && (
                            <div className="dash-scroll max-h-48 min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto pt-1 pr-1 xl:max-h-none">
                              {parsed.antarJemput.rows.map((r, idx) => (
                                <div key={idx} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-1.5">
                                  <span className="truncate font-medium text-slate-600">
                                    {pickString(r, ["nama", "pelanggan_nama"], "Nasabah")}
                                  </span>
                                  <span className="shrink-0 font-bold tabular-nums text-slate-900">
                                    {formatRp(pickNumber(r, ["total", "biaya"]))}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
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
                  className={`space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 text-xs ${CARD_SHADOW_CLS}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <FileText className="h-4.5 w-4.5" strokeWidth={2.1} />
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {NOTA_CHIPS.map((c) => {
                          const active = notaChip === c.id;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setNotaChip(c.id)}
                              className={`cursor-pointer rounded-full px-3.5 py-1.5 font-bold transition ${
                                active
                                  ? "bg-brand text-white shadow-2xs"
                                  : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                              }`}
                            >
                              {c.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative min-w-[200px] sm:w-64">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="search"
                          value={notaSearch}
                          onChange={(e) => setNotaSearch(e.target.value)}
                          placeholder="Cari no. nota / pelanggan..."
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 h-9 pl-8 pr-3 text-xs font-medium text-slate-900 outline-none focus:border-brand focus:bg-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setNotaFilterOpen((v) => !v)}
                        aria-expanded={notaFilterOpen}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border h-9 px-3 text-xs font-bold transition active:scale-[0.98] ${
                          notaFilterOpen || hasNotaFilter
                            ? "border-brand/40 bg-rose-50 text-brand"
                            : "border-slate-200 bg-white text-slate-700 hover:border-brand/40 hover:text-brand"
                        }`}
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Filter Riwayat
                        {hasNotaFilter && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
                      </button>
                    </div>
                  </div>

                  {notaFilterOpen && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
                      <input
                        type="date"
                        aria-label="Riwayat: tanggal mulai"
                        min={getTwoYearsAgoYmd()}
                        max={getTodayYmd()}
                        value={notaStart}
                        onChange={(e) => {
                          const c = clampDateRangeMax2Years(e.target.value, notaEnd, "start");
                          patchNotaFilter({ startDate: c.startDate, endDate: c.endDate });
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-brand"
                      />
                      <span className="font-semibold text-slate-400">s/d</span>
                      <input
                        type="date"
                        aria-label="Riwayat: tanggal selesai"
                        min={getTwoYearsAgoYmd()}
                        max={getTodayYmd()}
                        value={notaEnd}
                        onChange={(e) => {
                          const c = clampDateRangeMax2Years(notaStart, e.target.value, "end");
                          patchNotaFilter({ startDate: c.startDate, endDate: c.endDate });
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-brand"
                      />
                      <FilterSelectPopover
                        prefix="Pesanan"
                        value={notaStatusPesanan}
                        options={statusPesananOptions}
                        onChange={(v) => patchNotaFilter({ statusPesanan: v })}
                      />
                      <FilterSelectPopover
                        prefix="Metode"
                        value={notaMetode}
                        options={metodeFilterOptions}
                        onChange={(v) => patchNotaFilter({ metode: v })}
                      />
                      <CustomerSearchPopover
                        value={notaPelangganId}
                        selectedName={notaPelangganNama}
                        customers={customers}
                        onChange={(id, name) => patchNotaFilter({ pelangganId: id, pelangganNama: name })}
                      />
                      {hasNotaFilter && (
                        <button
                          type="button"
                          onClick={() => setNotaOverride(null)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white h-9 px-2.5 text-xs font-semibold text-slate-600 transition hover:border-brand/40 hover:text-brand"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset
                        </button>
                      )}
                    </div>
                  )}

                  {notaLoading ? (
                    <div className="h-44 animate-pulse rounded-xl bg-slate-100" />
                  ) : notaRows.length === 0 ? (
                    <div className="rounded-xl border border-slate-200/75 bg-slate-50/45 p-10 text-center font-medium text-slate-500">
                      Belum ada nota penjualan pada filter ini.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                          <tr>
                            <th className="px-3.5 py-3 font-bold">Nomor Transaksi</th>
                            <th className="px-3.5 py-3 font-bold">Tanggal</th>
                            <th className="px-3.5 py-3 font-bold">Pelanggan</th>
                            <th className="px-3.5 py-3 font-bold">Status Pesanan</th>
                            <th className="px-3.5 py-3 font-bold">Status Pembayaran</th>
                            <th className="px-3.5 py-3 font-bold">DP</th>
                            <th className="px-3.5 py-3 font-bold">Diskon</th>
                            <th className="px-3.5 py-3 font-bold">Harga Penjualan</th>
                            <th className="px-3.5 py-3 font-bold">Metode Bayar</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 tabular-nums">
                          {notaRows.map((row, idx) => {
                            const noNota = pickString(row, ["tr_invoice", "no_nota", "trx_id", "invoice", "id"], `#${idx + 1}`);
                            const rawTgl = pickString(row, ["created_at", "tanggal_masuk", "trx_tgl_masuk", "tanggal"], "");
                            const tgl = rawTgl ? formatDateID(rawTgl) : "—";
                            const nama = pickString(row, ["pelanggan_nama", "nama_pelanggan", "customer_name"], "—");
                            const stPesanan = pickString(row, ["status_order", "status_pesanan"], "—");
                            const stBayar = pickString(row, ["status_pembayaran", "status"], "—");
                            const dpAmt = pickNumber(row, ["dp_amount", "dp"]);
                            const discAmt = pickNumber(row, ["potongan_diskon", "diskon"]);
                            const total = pickNumber(row, ["total_akhir", "total_harga", "trx_total", "total"]);
                            const metode = pickString(row, ["metode_pembayaran", "metode"], "—");
                            return (
                              <tr key={`${noNota}-${idx}`} className="dash-row-hover">
                                <td className="px-3.5 py-3 font-mono font-bold text-slate-900">{noNota}</td>
                                <td className="px-3.5 py-3 font-medium text-slate-600">{tgl}</td>
                                <td className="px-3.5 py-3 font-bold text-slate-800">{nama}</td>
                                <td className="px-3.5 py-3">
                                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadgeCls(stPesanan)}`}>
                                    {stPesanan}
                                  </span>
                                </td>
                                <td className="px-3.5 py-3">
                                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadgeCls(stBayar)}`}>
                                    {stBayar}
                                  </span>
                                </td>
                                <td className="px-3.5 py-3 font-semibold text-slate-700">
                                  {formatRp(dpAmt)}
                                </td>
                                <td className="px-3.5 py-3 font-semibold text-slate-700">
                                  {formatRp(discAmt)}
                                </td>
                                <td className="px-3.5 py-3 font-extrabold text-slate-900">
                                  {formatRp(total)}
                                </td>
                                <td className="px-3.5 py-3 font-semibold text-slate-600">{metode}</td>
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
          </MotionSection>
        </>
      )}
    </div>
  );
}
