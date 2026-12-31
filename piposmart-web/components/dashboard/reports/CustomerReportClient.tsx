"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  MessageCircle,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  UserX,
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
  { id: "today", label: "Hari Ini" },
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "year", label: "Tahun Ini" },
  { id: "custom", label: "Rentang Tanggal" },
] as const;

const PAYMENT_TABS = [
  { id: "", label: "Semua" },
  { id: "Lunas", label: "Lunas" },
  { id: "DP", label: "DP" },
  { id: "Belum Lunas", label: "Belum Lunas" },
] as const;

type CoverageRow = {
  id: string;
  nama: string;
  noHp: string;
  kode: string;
  jumlahNota: number;
  totalNilai: number;
  lastTransaksi: string;
};

type CustomerTrxRow = {
  id: string;
  pelangganId: string;
  pelangganNama: string;
  pelangganNoHp: string;
  pelangganGender: string;
  statusOrder: string;
  statusPembayaran: string;
  payLabel: string;
  metodePembayaran: string;
  totalAkhir: number;
  createdAt: string;
};

function parseCoverageRow(row: Record<string, unknown>, idx: number): CoverageRow {
  return {
    id: pickString(row, ["pelanggan_id", "pl_id", "id"], `cov-${idx}`),
    nama: pickString(row, ["nama", "pl_nama", "name"], "Tanpa Nama"),
    noHp: pickString(row, ["no_hp", "pl_nohp", "phone"], ""),
    kode: pickString(row, ["kode", "pl_kode"], ""),
    jumlahNota: pickNumber(row, ["jumlah_nota", "total_order"]),
    totalNilai: pickNumber(row, ["total_nilai", "total_nominal"]),
    lastTransaksi: pickString(row, ["last_transaksi", "last_periode"], ""),
  };
}

function parseCustomerTrx(row: Record<string, unknown>, idx: number): CustomerTrxRow {
  const pel = (row.pelanggan ?? {}) as Record<string, unknown>;
  const statusPembayaran = pickString(row, ["status_pembayaran", "tr_status_pembayaran"], "Belum Lunas");
  const dpAmount = pickNumber(row, ["dp_amount", "dibayar"]);
  const payLabel =
    statusPembayaran.toLowerCase() === "lunas"
      ? "Lunas"
      : dpAmount > 0 || statusPembayaran.toUpperCase() === "DP"
        ? "DP"
        : "Belum Lunas";

  return {
    id: pickString(row, ["id", "tr_id", "trx_id"], `#${idx + 1}`),
    pelangganId: pickString(row, ["pelanggan_id"], "") || pickString(pel, ["id", "pl_id"], ""),
    pelangganNama:
      pickString(pel, ["nama", "pl_nama"], "") ||
      pickString(row, ["pelanggan_nama", "customer_name"], "Tanpa Nama"),
    pelangganNoHp:
      pickString(pel, ["no_hp", "pl_nohp"], "") || pickString(row, ["pelanggan_nohp", "no_hp"], ""),
    pelangganGender:
      pickString(pel, ["jenis_kelamin", "pl_jenis_kelamin"], "") ||
      pickString(row, ["pelanggan_gender", "customer_gender"], ""),
    statusOrder: pickString(row, ["status_order", "tr_status_order"], "—"),
    statusPembayaran,
    payLabel,
    metodePembayaran: pickString(row, ["metode_pembayaran", "metode"], "—"),
    totalAkhir: pickNumber(row, ["total_akhir", "tr_total", "total"]),
    createdAt: pickString(row, ["created_at", "tr_created", "tanggal"], ""),
  };
}

function genderCode(raw: string): "L" | "P" | "" {
  const v = raw.trim().toLowerCase();
  if (v === "p" || v.includes("wanita") || v.includes("perempuan")) return "P";
  if (v === "l" || v.includes("pria") || v.includes("laki")) return "L";
  return "";
}

function buildWaLink(nama: string, noHp: string): string {
  const digits = noHp.replace(/\D/g, "");
  if (!digits) return "";
  const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  const text = `Halo ${nama}, sudah lama tidak mampir. Yuk cuci lagi di tempat kami!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

function CustomerPickerPopover({
  selected,
  options,
  onSelect,
}: {
  selected: CoverageRow | null;
  options: CoverageRow[];
  onSelect: (next: CoverageRow | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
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
    const query = q.trim().toLowerCase();
    if (!query) return options.slice(0, 60);
    return options
      .filter(
        (c) =>
          c.nama.toLowerCase().includes(query) ||
          c.noHp.toLowerCase().includes(query) ||
          c.kode.toLowerCase().includes(query),
      )
      .slice(0, 60);
  }, [options, q]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border h-9 px-3 text-xs font-semibold transition ${
          open || selected
            ? "border-brand/45 bg-white text-slate-900 shadow-2xs ring-2 ring-brand/10"
            : "border-slate-200/90 bg-white text-slate-700 shadow-2xs hover:border-slate-300"
        }`}
      >
        <span className="font-medium text-slate-400">Pelanggan:</span>
        <span className="max-w-[140px] truncate">{selected ? selected.nama : "Semua Pelanggan"}</span>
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
            className="absolute right-0 top-full z-40 mt-1.5 w-64 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-2 shadow-xl shadow-slate-900/10"
          >
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari nama atau HP..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 h-9 pl-8 pr-2.5 text-xs outline-none focus:border-brand focus:bg-white"
              />
            </div>

            <div className="dash-scroll max-h-56 space-y-0.5 overflow-y-auto">
              <button
                type="button"
                role="option"
                aria-selected={!selected}
                onClick={() => {
                  setOpen(false);
                  onSelect(null);
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs ${
                  !selected
                    ? "bg-[#fef0f0] font-bold text-brand"
                    : "font-semibold text-slate-700 hover:bg-rose-50/60"
                }`}
              >
                <span>Semua Pelanggan</span>
                {!selected && <Check className="h-3.5 w-3.5 text-brand" />}
              </button>
              {filtered.map((c) => {
                const active = selected?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setOpen(false);
                      onSelect(c);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs ${
                      active
                        ? "bg-[#fef0f0] font-bold text-brand"
                        : "font-semibold text-slate-700 hover:bg-rose-50/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{c.nama}</div>
                      {c.noHp && <div className="text-[10.5px] font-normal text-slate-400">{c.noHp}</div>}
                    </div>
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

export default function CustomerReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  // Default Bulan Ini selaras customer_detail_report_screen.dart mobile
  const initialRange = rangeFromPreset("month");
  const [preset, setPreset] = useState<DatePreset>("month");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);

  const [selectedCustomer, setSelectedCustomer] = useState<CoverageRow | null>(null);
  const [genderById, setGenderById] = useState<Record<string, string>>({});
  const [payStatus, setPayStatus] = useState<string>("");
  const [coverageTab, setCoverageTab] = useState<"sudah" | "belum">("sudah");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [nonce, setNonce] = useState(0);

  const [growthRaw, setGrowthRaw] = useState<Record<string, unknown> | null>(null);
  const [coverageRaw, setCoverageRaw] = useState<Record<string, unknown> | null>(null);
  const [trxRaw, setTrxRaw] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let alive = true;
    const baseQs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;
    const trxSp = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
      page: "1",
      limit: "100",
    });
    if (selectedCustomer?.id) trxSp.set("customer_id", selectedCustomer.id);
    if (payStatus) trxSp.set("status_pembayaran", payStatus);
    if (search) trxSp.set("search", search);

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [growth, coverage, trx] = await Promise.all([
          dashFetch<Record<string, unknown>>(`report-customer/growth?${baseQs}`).catch(() => null),
          dashFetch<Record<string, unknown>>(`report-customer/coverage?${baseQs}`).catch(() => null),
          dashFetch<Record<string, unknown>>(`report/transactions?${trxSp.toString()}`),
        ]);
        if (!alive) return;
        setGrowthRaw(growth);
        setCoverageRaw(coverage);
        setTrxRaw(trx);
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Gagal memuat laporan pelanggan.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, selectedCustomer?.id, payStatus, search, nonce]);

  // Laporan cakupan tidak membawa gender, jadi diambil dari daftar pelanggan.
  useEffect(() => {
    let alive = true;
    dashFetch<unknown>("pelanggan")
      .then((res) => {
        if (!alive) return;
        const map: Record<string, string> = {};
        for (const row of extractList<Record<string, unknown>>(res)) {
          map[pickString(row, ["id", "pl_id"], "")] = pickString(row, ["jenis_kelamin", "pl_jenis_kelamin"], "");
        }
        setGenderById(map);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [nonce]);

  const parsed = useMemo(() => {
    const trxHdr = ((trxRaw?.header ?? {}) as Record<string, unknown>);
    const trxListRaw = Array.isArray(trxRaw?.data)
      ? (trxRaw.data as Record<string, unknown>[])
      : extractList<Record<string, unknown>>(trxRaw);
    const trxRows = trxListRaw.map((r, i) => parseCustomerTrx(r, i));

    const totalPenjualan = pickNumber(trxHdr, ["total_pendapatan"]) || pickNumber(growthRaw, ["total_nominal"]);
    const totalTransaksi = pickNumber(trxHdr, ["total_transaksi"]) || trxRows.length;
    const avgTransaksi = totalTransaksi > 0 ? totalPenjualan / totalTransaksi : 0;

    const transactingCustomers =
      pickNumber(growthRaw, ["total_transacting_customers"]) ||
      pickNumber(coverageRaw, ["sudah_count"]);
    const newCustomersList = Array.isArray(growthRaw?.new_customers)
      ? (growthRaw.new_customers as Record<string, unknown>[])
      : [];
    const newCustomersCount = newCustomersList.length || pickNumber(growthRaw, ["total_pelanggan"]);
    const totalPria = pickNumber(growthRaw, ["transacting_pria", "total_pria"]);
    const totalWanita = pickNumber(growthRaw, ["transacting_wanita", "total_wanita"]);

    const sudahRaw = Array.isArray(coverageRaw?.sudah)
      ? (coverageRaw.sudah as Record<string, unknown>[])
      : [];
    const belumRaw = Array.isArray(coverageRaw?.belum)
      ? (coverageRaw.belum as Record<string, unknown>[])
      : [];
    const sudahList = sudahRaw.map((r, i) => parseCoverageRow(r, i));
    const belumList = belumRaw.map((r, i) => parseCoverageRow(r, i));
    const totalPelangganOutlet =
      pickNumber(coverageRaw, ["total_pelanggan"]) || sudahList.length + belumList.length;
    const sudahCount = pickNumber(coverageRaw, ["sudah_count"]) || sudahList.length;
    const belumCount = pickNumber(coverageRaw, ["belum_count"]) || belumList.length;
    const coveragePct =
      totalPelangganOutlet > 0 ? Math.round((sudahCount / totalPelangganOutlet) * 100) : 0;

    const allCustomerOptions = [...sudahList, ...belumList].sort((a, b) =>
      a.nama.localeCompare(b.nama, "id"),
    );

    const q = search.toLowerCase();
    const activeCoverageRows = (coverageTab === "sudah" ? sudahList : belumList).filter(
      (c) =>
        !q ||
        c.nama.toLowerCase().includes(q) ||
        c.noHp.toLowerCase().includes(q) ||
        c.kode.toLowerCase().includes(q),
    );

    return {
      trxRows,
      totalPenjualan,
      totalTransaksi,
      avgTransaksi,
      transactingCustomers,
      newCustomersCount,
      totalPria,
      totalWanita,
      sudahList,
      belumList,
      totalPelangganOutlet,
      sudahCount,
      belumCount,
      coveragePct,
      allCustomerOptions,
      activeCoverageRows,
    };
  }, [coverageRaw, coverageTab, growthRaw, search, trxRaw]);

  const periodeLabel = useMemo(() => {
    if (startDate === endDate) return formatDateID(startDate);
    return `${formatDateID(startDate)} – ${formatDateID(endDate)}`;
  }, [startDate, endDate]);

  const filterLabel = useMemo(() => {
    const parts = [selectedCustomer ? selectedCustomer.nama : "Semua Pelanggan"];
    if (payStatus) parts.push(payStatus);
    return parts.join(" • ");
  }, [payStatus, selectedCustomer]);

  // Agregasi per pelanggan selaras customer_export_data.dart mobile
  const buildExportFromTrx = useCallback(
    (allTrx: CustomerTrxRow[]): ExportReportPayload => {
      type Agg = {
        id: string;
        nama: string;
        noHp: string;
        gender: "L" | "P" | "";
        jumlahTransaksi: number;
        totalPenjualan: number;
        jumlahBatal: number;
        totalBatal: number;
      };
      const map = new Map<string, Agg>();
      let jumlahTransaksi = 0;
      let totalPenjualan = 0;
      let jumlahBatal = 0;
      let totalBatal = 0;

      for (const r of allTrx) {
        const key = r.pelangganId || r.pelangganNama;
        const agg = map.get(key) ?? {
          id: key,
          nama: r.pelangganNama || "Tanpa Nama",
          noHp: r.pelangganNoHp,
          gender: genderCode(r.pelangganGender),
          jumlahTransaksi: 0,
          totalPenjualan: 0,
          jumlahBatal: 0,
          totalBatal: 0,
        };
        if (r.statusOrder.toLowerCase().includes("batal")) {
          agg.jumlahBatal += 1;
          agg.totalBatal += r.totalAkhir;
          jumlahBatal += 1;
          totalBatal += r.totalAkhir;
        } else {
          agg.jumlahTransaksi += 1;
          agg.totalPenjualan += r.totalAkhir;
          jumlahTransaksi += 1;
          totalPenjualan += r.totalAkhir;
        }
        map.set(key, agg);
      }

      const list = Array.from(map.values()).sort((a, b) => b.totalPenjualan - a.totalPenjualan);
      const totalPria = list.filter((x) => x.gender === "L").length;
      const totalWanita = list.filter((x) => x.gender === "P").length;
      const setia = list.length > 0 ? list[0].nama : "—";

      return {
        filename: `piposmart-laporan-pelanggan-${startDate}_${endDate}`,
        title: "Laporan Pelanggan",
        outletName: activeOutlet?.name,
        periodLabel: periodeLabel,
        filterLabel,
        summary: [
          { label: "Total Penjualan", value: formatRp(totalPenjualan) },
          { label: "Jumlah Transaksi", value: `${formatNumber(jumlahTransaksi)}` },
          { label: "Jumlah Transaksi Batal", value: `${formatNumber(jumlahBatal)}` },
          { label: "Pelanggan Baru", value: `${formatNumber(parsed.newCustomersCount)} Orang` },
        ],
        tableTitle: "Ringkasan",
        tableSubtitle: "Ringkasan pelanggan dan kontribusi transaksi pada periode terpilih.",
        leftAlignedColumns: [0],
        headers: ["Keterangan", "Nilai"],
        rows: [
          ["Laki-laki / Perempuan", `${totalPria} (L) / ${totalWanita} (P)`],
          ["Baru Mendaftar", `${formatNumber(parsed.newCustomersCount)} Orang`],
          ["Total Pelanggan", `${formatNumber(list.length)} Orang`],
          ["Pelanggan Setia", setia],
          ["Total Pembatalan", formatRp(totalBatal)],
        ],
        extraTables: [
          {
            title: "Daftar Pelanggan",
            subtitle: "Diurutkan dari total penjualan terbesar.",
            leftAlignedColumns: [1, 2, 3],
            headers: [
              "Nomor",
              "Nama Pelanggan",
              "Nomor Telepon",
              "Gender",
              "Jumlah Transaksi",
              "Total Harga Penjualan",
              "Jumlah Pembatalan",
              "Total Harga Pembatalan",
            ],
            rows: list.map((c, idx) => [
              idx + 1,
              c.nama,
              c.noHp || "-",
              c.gender === "P" ? "Perempuan" : c.gender === "L" ? "Laki-laki" : "-",
              c.jumlahTransaksi,
              formatRp(c.totalPenjualan),
              c.jumlahBatal,
              formatRp(c.totalBatal),
            ]),
          },
        ],
      };
    },
    [activeOutlet?.name, endDate, filterLabel, parsed.newCustomersCount, periodeLabel, startDate],
  );

  const exportPayload = useMemo(
    () => buildExportFromTrx(parsed.trxRows),
    [buildExportFromTrx, parsed.trxRows],
  );

  const prepareExportPayload = useCallback(async (): Promise<ExportReportPayload> => {
    const allTrx: CustomerTrxRow[] = [];
    let page = 1;
    while (page <= 20) {
      const sp = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        page: String(page),
        limit: "200",
      });
      if (selectedCustomer?.id) sp.set("customer_id", selectedCustomer.id);
      if (payStatus) sp.set("status_pembayaran", payStatus);

      const res = await dashFetch<Record<string, unknown>>(`report/transactions?${sp.toString()}`);
      const batchRaw = Array.isArray(res?.data)
        ? (res.data as Record<string, unknown>[])
        : extractList<Record<string, unknown>>(res);
      if (batchRaw.length === 0) break;
      allTrx.push(...batchRaw.map((r, i) => parseCustomerTrx(r, allTrx.length + i)));
      const total = pickNumber(res, ["total"]);
      if (allTrx.length >= total || batchRaw.length < 200) break;
      page += 1;
    }
    return buildExportFromTrx(allTrx.length > 0 ? allTrx : parsed.trxRows);
  }, [buildExportFromTrx, endDate, parsed.trxRows, payStatus, selectedCustomer, startDate]);

  const handlePresetChange = (next: DatePreset) => {
    setPreset(next);
    if (next !== "custom") {
      const r = rangeFromPreset(next);
      setStartDate(r.startDate);
      setEndDate(r.endDate);
    }
  };

  const hasFilters = Boolean(selectedCustomer || payStatus || searchInput.trim());

  return (
    <div className="space-y-5">
      {/* Header Clean */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Laporan Pelanggan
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

      {/* Bar Periode + Filter Pelanggan */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <SlidingSegmentedControl
            layoutId="cust-period-preset"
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
          <CustomerPickerPopover
            selected={selectedCustomer}
            options={parsed.allCustomerOptions}
            onSelect={setSelectedCustomer}
          />
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedCustomer(null);
                setPayStatus("");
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

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={4} withTable />
      ) : (
        <>
          {/* Hero Total Penjualan Pelanggan (ramping lg:col-span-4) + 2-Row Companion Grid */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <MotionCard index={0} className="lg:col-span-4">
              <div
                className={`relative h-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#be123c] via-[#d91c2b] to-[#b91c1c] p-4 text-white ${CARD_SHADOW_CLS}`}
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-black/10 blur-2xl" />
                <CardWatermark
                  variant="users"
                  className="pointer-events-none absolute top-[46%] right-4 h-16 w-16 -translate-y-1/2 select-none text-white opacity-[0.14]"
                />

                <div className="relative z-10 flex h-full flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-bold text-white/95">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                          <Users className="h-3.5 w-3.5" />
                        </span>
                        <span>Total Penjualan</span>
                      </div>

                      {selectedCustomer ? (
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(null)}
                          className="inline-flex max-w-[140px] cursor-pointer items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-xs hover:bg-white/30"
                        >
                          <span className="truncate">{selectedCustomer.nama}</span>
                          <X className="h-3 w-3 shrink-0" />
                        </button>
                      ) : (
                        <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                          {formatNumber(parsed.totalTransaksi)} Trx
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight tabular-nums">
                      {formatRp(parsed.totalPenjualan)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <Receipt className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-white/75">Transaksi</div>
                        <div className="font-heading text-xs font-extrabold tabular-nums">
                          {formatNumber(parsed.totalTransaksi)} nota
                        </div>
                      </div>
                    </div>

                    {selectedCustomer ? (
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                          <TrendingUp className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium text-white/75">Rata-rata</div>
                          <div className="truncate font-heading text-xs font-extrabold tabular-nums">
                            {formatRp(parsed.avgTransaksi)}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                          <UserCheck className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium text-white/75">Pelanggan Aktif</div>
                          <div className="font-heading text-xs font-extrabold tabular-nums">
                            {formatNumber(parsed.transactingCustomers)} orang
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </MotionCard>

            {/* Kanan: 2-row proporsional */}
            <div className="grid grid-cols-2 gap-3.5 lg:col-span-8">
              <MotionCard index={1} className="col-span-2">
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] flex-col justify-center gap-2 overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="done"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-18 w-18 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <UserCheck className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-500">
                          Cakupan Pelanggan Periode Ini
                        </div>
                        <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                          {formatNumber(parsed.sudahCount)} dari {formatNumber(parsed.totalPelangganOutlet)}{" "}
                          pelanggan sudah datang
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold tabular-nums text-emerald-700">
                      {parsed.coveragePct}%
                    </span>
                  </div>
                  <div className="relative z-10 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${Math.max(2, parsed.coveragePct)}%` }}
                    />
                  </div>
                </div>
              </MotionCard>

              <MotionCard index={2}>
                <div
                  className={`dash-card-interactive relative flex h-full min-h-[78px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="users"
                    className="dash-watermark pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 select-none text-slate-900 opacity-[0.04]"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <UserPlus className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {formatNumber(parsed.totalPria)} L · {formatNumber(parsed.totalWanita)} P
                    </span>
                  </div>
                  <div className="relative z-10 mt-2.5">
                    <div className="text-xs font-semibold text-slate-500">Pelanggan Baru</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-blue-600">
                      {formatNumber(parsed.newCustomersCount)} orang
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
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <UserX className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">Follow up WA</span>
                  </div>
                  <div className="relative z-10 mt-2.5">
                    <div className="text-xs font-semibold text-slate-500">Belum Transaksi</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tracking-tight tabular-nums text-brand">
                      {formatNumber(parsed.belumCount)} orang
                    </div>
                  </div>
                </div>
              </MotionCard>
            </div>
          </section>

          {/* Card Pelanggan Periode Ini: Bertransaksi vs Belum transaksi (selaras mobile) */}
          <MotionSection delay={0.08}>
            <section
              className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/laporan/pelanggan.webp" alt="" className="h-9 w-9 object-contain" />
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900">
                      Pelanggan Periode Ini
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      Pantau pelanggan yang sudah bertransaksi &amp; ajak kembali yang belum datang
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SlidingSegmentedControl
                    layoutId="cust-coverage-tab"
                    variant="white"
                    options={[
                      { id: "sudah", label: `Bertransaksi (${formatNumber(parsed.sudahCount)})` },
                      { id: "belum", label: `Belum transaksi (${formatNumber(parsed.belumCount)})` },
                    ]}
                    value={coverageTab}
                    onChange={setCoverageTab}
                  />
                  <div className="relative min-w-[200px] sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Cari nama, HP, atau nota..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 h-9 pl-8 pr-3 text-xs font-medium text-slate-900 outline-none focus:border-brand focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              {parsed.activeCoverageRows.length === 0 ? (
                <div className="p-8 text-center text-xs font-medium text-slate-500">
                  {coverageTab === "sudah"
                    ? "Belum ada pelanggan yang bertransaksi pada periode ini."
                    : "Semua pelanggan sudah bertransaksi pada periode ini."}
                </div>
              ) : (
                <div className="dash-scroll grid max-h-[340px] grid-cols-1 gap-2.5 overflow-y-auto p-4 md:grid-cols-2">
                  {parsed.activeCoverageRows.map((c) => {
                    const isSudah = coverageTab === "sudah";
                    const waUrl = !isSudah && c.noHp ? buildWaLink(c.nama, c.noHp) : "";
                    const isSelected = selectedCustomer?.id === c.id;
                    return (
                      <div
                        key={c.id}
                        className={`dash-row-hover flex items-center justify-between gap-3 rounded-xl border p-3 text-xs transition ${
                          isSelected
                            ? "border-brand/45 bg-rose-50/40"
                            : "border-slate-200/75 bg-slate-50/45"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <CustomerAvatar gender={genderById[c.id] ?? parsed.trxRows.find((t) => t.pelangganId === c.id)?.pelangganGender} className="h-9 w-9" />
                          <div className="min-w-0">
                            <div className="truncate font-heading text-sm font-extrabold text-slate-900">
                              {c.nama}
                            </div>
                            <div className="truncate text-[11px] font-medium text-slate-500">
                              {c.noHp ? `${c.noHp} · ` : ""}
                              {isSudah
                                ? `${formatNumber(c.jumlahNota)} nota · ${formatRp(c.totalNilai)}`
                                : c.lastTransaksi
                                  ? `Terakhir ${formatDateID(c.lastTransaksi)}`
                                  : "Belum pernah transaksi"}
                            </div>
                          </div>
                        </div>

                        {isSudah ? (
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(isSelected ? null : c)}
                            className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                              isSelected
                                ? "bg-brand text-white"
                                : "border border-slate-200 bg-white text-slate-700 hover:border-brand/40 hover:text-brand"
                            }`}
                          >
                            {isSelected ? "Terpilih" : "Filter Nota"}
                          </button>
                        ) : waUrl ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Ajak datang lagi via WhatsApp"
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#25D366]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#15803d] transition hover:bg-[#25D366]/25"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </MotionSection>

          {/* Card Transaksi Pelanggan */}
          <MotionSection delay={0.14}>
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
                      Transaksi Pelanggan
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      {formatNumber(parsed.trxRows.length)} nota ditampilkan
                      {selectedCustomer ? ` untuk ${selectedCustomer.nama}` : ""}
                    </p>
                  </div>
                </div>

                <SlidingSegmentedControl
                  layoutId="cust-trx-pay-status"
                  variant="white"
                  options={PAYMENT_TABS}
                  value={payStatus}
                  onChange={setPayStatus}
                />
              </div>

              {parsed.trxRows.length === 0 ? (
                <div className="p-10 text-center text-xs font-medium text-slate-500">
                  Belum ada transaksi pelanggan pada filter ini.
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
                        <th className="px-4 py-3 font-bold">Tanggal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {parsed.trxRows.map((row, idx) => (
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
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                row.statusOrder.toLowerCase().includes("batal")
                                  ? "bg-rose-50 text-brand"
                                  : row.statusOrder.toLowerCase() === "selesai"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-blue-50 text-blue-700"
                              }`}
                            >
                              {row.statusOrder}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                row.payLabel === "Lunas"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : row.payLabel === "DP"
                                    ? "bg-blue-50 text-blue-700"
                                    : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {row.payLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-600">
                            {row.metodePembayaran || "—"}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-slate-900">
                            {formatRp(row.totalAkhir)}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-500">
                            {row.createdAt ? formatDateTimeID(row.createdAt) : "—"}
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
