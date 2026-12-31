"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CalendarDays, History, RefreshCw, Search } from "lucide-react";

import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import ExportMenuButton from "@/components/dashboard/charts/ExportMenuButton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { MotionSection, SlidingSegmentedControl } from "@/components/dashboard/DashboardMotion";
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

type Section = "stok" | "riwayat" | "penyesuaian" | "analitik";

const SECTIONS = [
  { id: "stok", label: "Stok Barang" },
  { id: "riwayat", label: "Riwayat Stok" },
  { id: "penyesuaian", label: "Penyesuaian" },
  { id: "analitik", label: "Analitik" },
] as const;

const PERIOD_PRESETS = [
  { id: "today", label: "Hari Ini" },
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "year", label: "Tahun Ini" },
  { id: "custom", label: "Rentang Tanggal" },
] as const;

type MovementFilter = "" | "in" | "out" | "adjust";

const MOVEMENT_TABS = [
  { id: "", label: "Semua" },
  { id: "in", label: "Stok Masuk" },
  { id: "out", label: "Stok Keluar" },
  { id: "adjust", label: "Penyesuaian" },
] as const;

const MOVEMENT_LABEL: Record<string, string> = {
  initial: "Stok Awal",
  in: "Stok Masuk",
  out: "Stok Keluar",
  set: "Penyesuaian",
  opname: "Penyesuaian",
};

function movementGroup(type: string): MovementFilter {
  if (type === "in" || type === "initial") return "in";
  return type === "out" ? "out" : "adjust";
}

type InvItem = {
  id: string;
  name: string;
  categoryName: string;
  iconKey: string;
  stock: number;
  unit: string;
  minimumStock: number;
  updatedAt: string;
};

type Row = Record<string, unknown>;

type StockStatus = "out" | "low" | "safe";

const toItem = (r: Row, i: number): InvItem => ({
  id: pickString(r, ["id"], `inv-${i}`),
  name: pickString(r, ["name", "nama"], `Barang ${i + 1}`),
  categoryName: pickString(r, ["category_name"], "Umum"),
  iconKey: pickString(r, ["category_icon_key"], ""),
  stock: pickNumber(r, ["stock"]),
  unit: pickString(r, ["unit"], "Unit"),
  minimumStock: pickNumber(r, ["minimum_stock"]),
  updatedAt: pickString(r, ["updated_at"], ""),
});

// Aturan status sama dengan app mobile.
const statusOf = (it: InvItem): StockStatus =>
  it.stock <= 0 ? "out" : it.stock <= it.minimumStock ? "low" : "safe";

const STATUS_PILL: Record<StockStatus, string> = {
  out: "bg-rose-100 text-brand",
  low: "bg-orange-100 text-orange-700",
  safe: "bg-emerald-100 text-emerald-700",
};

// Ikon kategori disalin dari aset app mobile.
function categoryIcon(it: InvItem): string {
  if (/^category_icon_\d+\.webp$/.test(it.iconKey) && it.iconKey !== "category_icon_22.webp") {
    return `/images/inventory/${it.iconKey}`;
  }
  const name = it.categoryName.toLowerCase();
  if (name.includes("packag") || name.includes("kemasan")) return "/images/inventory/packaging.webp";
  if (name.includes("pewangi") || name.includes("pelembut") || name.includes("parfum")) {
    return "/images/inventory/pewangi.webp";
  }
  if (name.includes("perlengkapan")) return "/images/inventory/perlengkapan.webp";
  return "/images/inventory/bahan.webp";
}

// Stok bisa pecahan (mis. 2,5 liter), jadi tidak dibulatkan.
const qty = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 3 });

type Cell = string | { text: string; cls: string };
type ReportTable = { title?: string; headers: string[]; rows: Cell[][]; empty: string };

const cellText = (c: Cell) => (typeof c === "string" ? c : c.text);

function TableCard({ table }: { table: ReportTable }) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}>
      {table.title && (
        <h2 className="border-b border-slate-100 px-4 py-3 font-heading text-sm font-extrabold text-slate-900">{table.title}</h2>
      )}
      {table.rows.length === 0 ? (
        <div className="p-10 text-center text-xs font-medium text-slate-500">{table.empty}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
              <tr>
                {table.headers.map((h) => (
                  <th key={h} className="px-4 py-3 font-bold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {table.rows.map((row, i) => (
                <tr key={i} className="dash-row-hover">
                  {row.map((c, j) => (
                    <td
                      key={j}
                      className={`px-4 py-3 ${typeof c === "string" ? (j === 0 ? "font-bold text-slate-900" : "font-medium text-slate-600") : `font-bold ${c.cls}`}`}
                    >
                      {cellText(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function StatCard({ label, value, tone = "text-slate-900" }: { label: string; value: string; tone?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}>
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className={`mt-1 font-heading text-xl font-extrabold tabular-nums ${tone}`}>{value}</div>
    </div>
  );
}

function movementTable(rows: Row[], filter: MovementFilter, q: string): ReportTable {
  return {
    headers: ["Barang", "Jenis", "Jumlah", "Perubahan Stok", "Keterangan", "Oleh", "Tanggal"],
    empty: "Belum ada riwayat stok pada periode ini.",
    rows: rows
      .filter((r) => !filter || movementGroup(pickString(r, ["type"], "").toLowerCase()) === filter)
      .filter((r) => `${pickString(r, ["item_name"], "")} ${pickString(r, ["note"], "")}`.toLowerCase().includes(q))
      .map((r) => {
        const type = pickString(r, ["type"], "").toLowerCase();
        const before = pickNumber(r, ["stock_before"]);
        const after = pickNumber(r, ["stock_after"]);
        const created = pickString(r, ["created_at"], "");
        return [
          pickString(r, ["item_name"], "Barang"),
          MOVEMENT_LABEL[type] ?? type,
          {
            text: `${after >= before ? "+" : "-"}${qty(Math.abs(after - before))} ${pickString(r, ["item_unit", "unit"], "")}`.trim(),
            cls: after >= before ? "text-emerald-600" : "text-brand",
          },
          `${qty(before)} → ${qty(after)}`,
          pickString(r, ["note"], "—"),
          pickString(r, ["actor_name"], "Sistem"),
          created ? formatDateTimeID(created) : "—",
        ];
      }),
  };
}

function adjustmentTable(rows: Row[], start: string, end: string, q: string): ReportTable {
  return {
    headers: ["Referensi", "Alasan", "Diperiksa", "Disesuaikan", "Perubahan", "Oleh", "Tanggal"],
    empty: "Belum ada penyesuaian stok pada periode ini.",
    rows: rows
      .map((r) => {
        const created = pickString(r, ["created_at"], "");
        const changes = extractList<Row>(r.items)
          .map(
            (d) =>
              `${pickString(d, ["item_name"], "Barang")}: ${qty(pickNumber(d, ["stock_before"]))} → ${qty(pickNumber(d, ["stock_after"]))}`,
          )
          .join(", ");
        return {
          day: created ? new Date(created).toLocaleDateString("en-CA") : "",
          cells: [
            pickString(r, ["reference"], "—"),
            pickString(r, ["default_reason"], "—"),
            `${formatNumber(pickNumber(r, ["inspected_count"]))} barang`,
            `${formatNumber(pickNumber(r, ["adjusted_count"]))} barang`,
            changes || "—",
            pickString(r, ["actor_name"], "Sistem"),
            created ? formatDateTimeID(created) : "—",
          ],
        };
      })
      // API penyesuaian tidak punya filter tanggal, jadi disaring di sini.
      .filter((r) => r.day >= start && r.day <= end)
      .map((r) => r.cells)
      .filter((cells) => cells.join(" ").toLowerCase().includes(q)),
  };
}

function analyticsTables(root: Row): ReportTable[] {
  return [
    {
      title: "Barang Paling Sering Dipakai",
      headers: ["Barang", "Kategori", "Dipakai", "Jumlah Keluar"],
      empty: "Belum ada pemakaian stok pada periode ini.",
      rows: extractList<Row>(root.top_items).map((r) => [
        pickString(r, ["item_name"], "Barang"),
        pickString(r, ["category_name"], "—"),
        `${formatNumber(pickNumber(r, ["outgoing_count"]))} kali`,
        `${qty(pickNumber(r, ["outgoing_quantity"]))} ${pickString(r, ["unit"], "")}`,
      ]),
    },
    {
      title: "Aktivitas per Kategori dan Satuan",
      headers: ["Kategori", "Satuan", "Aktivitas", "Masuk", "Keluar"],
      empty: "Belum ada aktivitas pada periode ini.",
      rows: extractList<Row>(root.category_units).map((r) => [
        pickString(r, ["category_name"], "—"),
        pickString(r, ["unit"], "—"),
        formatNumber(pickNumber(r, ["activity_count"])),
        qty(pickNumber(r, ["incoming_quantity"])),
        qty(pickNumber(r, ["outgoing_quantity"])),
      ]),
    },
  ];
}

/** Inventory di web hanya laporan (baca saja); perubahan stok dilakukan di app mobile. */
export default function InventoryOperationalClient() {
  const { activeOutlet } = useDashboard();
  const initialRange = rangeFromPreset("month");
  const [section, setSection] = useState<Section>("stok");
  const [preset, setPreset] = useState<DatePreset>("month");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | StockStatus>("");
  const [movementType, setMovementType] = useState<MovementFilter>("");
  const [loaded, setLoaded] = useState<{ path: string; data: unknown } | null>(null);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);

  const range = `start_date=${startDate}&end_date=${endDate}`;
  const path = {
    stok: "inventory/items",
    riwayat: `inventory/movements?${range}&limit=300`,
    penyesuaian: "inventory/stock-adjustments",
    analitik: `inventory/analytics?${range}`,
  }[section];

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoaded(null);
      setError("");
      try {
        const data = await dashFetch<unknown>(path);
        if (alive) setLoaded({ path, data });
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : "Gagal memuat data inventory.");
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [path, nonce]);

  // Data dari tab sebelumnya tidak dipakai selagi tab baru dimuat.
  const ready = loaded?.path === path;
  const loading = !ready && !error;
  const data = ready ? loaded.data : null;
  const q = search.trim().toLowerCase();

  const items = useMemo(() => (section === "stok" ? extractList<Row>(data).map(toItem) : []), [data, section]);
  const visible = items.filter(
    (it) => (!status || statusOf(it) === status) && `${it.name} ${it.categoryName}`.toLowerCase().includes(q),
  );
  const count = (s: StockStatus) => items.filter((it) => statusOf(it) === s).length;
  const chips: { id: "" | StockStatus; label: string; total: number }[] = [
    { id: "", label: "Semua", total: items.length },
    { id: "out", label: "Habis", total: count("out") },
    { id: "low", label: "Hampir Habis", total: count("low") },
    { id: "safe", label: "Aman", total: count("safe") },
  ];

  const analytics = (section === "analitik" ? (data ?? {}) : {}) as Row;
  const tables: ReportTable[] =
    section === "riwayat"
      ? [movementTable(extractList<Row>(data), movementType, q)]
      : section === "penyesuaian"
        ? [adjustmentTable(extractList<Row>(data), startDate, endDate, q)]
        : section === "analitik"
          ? analyticsTables(analytics)
          : [];

  const sum = (analytics.summary ?? {}) as Row;
  const stats =
    section === "analitik"
      ? [
          { label: "Stok Masuk", value: formatNumber(pickNumber(sum, ["incoming"])), tone: "text-emerald-600" },
          { label: "Pemakaian", value: formatNumber(pickNumber(sum, ["outgoing"])), tone: "text-brand" },
          { label: "Penyesuaian", value: formatNumber(pickNumber(sum, ["adjustments"])) },
          { label: "Pembelian Stok", value: formatRp(pickNumber(sum, ["purchase_total"])) },
          { label: "Estimasi Nilai Stok", value: formatRp(pickNumber(analytics, ["inventory_value"])) },
        ]
      : [];

  const periodeLabel =
    startDate === endDate ? formatDateID(startDate) : `${formatDateID(startDate)} - ${formatDateID(endDate)}`;
  const sectionLabel = SECTIONS.find((s) => s.id === section)?.label ?? "Inventory";
  const isStok = section === "stok";
  const stokTable: ReportTable = {
    headers: ["Barang", "Kategori", "Stok", "Stok Minimum", "Status", "Diperbarui"],
    empty: "",
    rows: visible.map((it) => [
      it.name,
      it.categoryName,
      `${qty(it.stock)} ${it.unit}`,
      `${qty(it.minimumStock)} ${it.unit}`,
      { out: "Habis", low: "Hampir Habis", safe: "Aman" }[statusOf(it)],
      it.updatedAt ? formatDateTimeID(it.updatedAt) : "—",
    ]),
  };
  const [mainTable, ...extraTables] = isStok ? [stokTable] : tables;
  const exportPayload: ExportReportPayload = {
    filename: `piposmart-inventory-${section}-${isStok ? getTodayYmd() : `${startDate}_${endDate}`}`,
    title: `Laporan Inventory - ${sectionLabel}`,
    outletName: activeOutlet?.name,
    periodLabel: isStok ? formatDateID(getTodayYmd()) : periodeLabel,
    tableTitle: mainTable.title ?? sectionLabel,
    summary: isStok
      ? chips.map((c) => ({ label: c.id ? c.label : "Total Barang", value: formatNumber(c.total) }))
      : stats.map(({ label, value }) => ({ label, value })),
    headers: mainTable.headers,
    rows: mainTable.rows.map((r) => r.map(cellText)),
    leftAlignedColumns: mainTable.headers.map((_, i) => i),
    extraTables: extraTables.map((t) => ({
      title: t.title ?? "",
      headers: t.headers,
      rows: t.rows.map((r) => r.map(cellText)),
      leftAlignedColumns: t.headers.map((_, i) => i),
      emptyText: t.empty,
    })),
  };

  const dateInput = (label: string, value: string, side: "start" | "end"): ReactNode => (
    <input
      type="date"
      aria-label={label}
      value={value}
      min={getTwoYearsAgoYmd()}
      max={getTodayYmd()}
      onChange={(e) => {
        const next =
          side === "start"
            ? clampDateRangeMax2Years(e.target.value, endDate, "start")
            : clampDateRangeMax2Years(startDate, e.target.value, "end");
        setStartDate(next.startDate);
        setEndDate(next.endDate);
      }}
      className="bg-transparent font-semibold text-slate-800 outline-none"
    />
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">Inventory</h1>
        <div className="flex items-center gap-2">
          <ExportMenuButton payload={exportPayload} disabled={!ready} />
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            aria-label="Muat ulang"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <SlidingSegmentedControl
          layoutId="inventory-section"
          variant="white"
          options={SECTIONS}
          value={section}
          onChange={(next) => {
            setSection(next);
            setSearch("");
          }}
        />
        {section !== "analitik" && (
          <div className="relative min-w-[220px] sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isStok ? "Cari item" : "Cari nama barang atau keterangan"}
              className="h-9 w-full rounded-xl border border-slate-200/90 bg-white pl-8 pr-3 text-xs shadow-2xs outline-none focus:border-brand"
            />
          </div>
        )}
      </div>

      {isStok ? (
        <div className="flex flex-wrap gap-2">
          {chips.map((chip) => {
            const selected = status === chip.id;
            return (
              <button
                key={chip.label}
                type="button"
                aria-pressed={selected}
                onClick={() => setStatus(chip.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs shadow-2xs transition ${
                  selected ? "bg-brand font-bold text-white" : "bg-white font-medium text-slate-700 hover:text-brand"
                }`}
              >
                {chip.label}
                <span
                  className={`min-w-5 rounded-full px-1.5 text-[10px] font-bold ${
                    selected ? "bg-white text-brand" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {chip.total}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <SlidingSegmentedControl
            layoutId="inventory-period"
            variant="brand"
            options={PERIOD_PRESETS}
            value={preset}
            onChange={(next) => {
              setPreset(next);
              if (next !== "custom") {
                const r = rangeFromPreset(next);
                setStartDate(r.startDate);
                setEndDate(r.endDate);
              }
            }}
          />
          <span className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/85 bg-white px-3 text-xs font-bold text-slate-700 shadow-2xs">
            <CalendarDays className="h-3.5 w-3.5 text-brand" />
            {preset === "custom" ? (
              <>
                {dateInput("Tanggal mulai", startDate, "start")}
                <span className="text-slate-400">–</span>
                {dateInput("Tanggal selesai", endDate, "end")}
              </>
            ) : (
              periodeLabel
            )}
          </span>
          {section === "riwayat" && (
            <SlidingSegmentedControl
              layoutId="inventory-movement"
              variant="white"
              options={MOVEMENT_TABS}
              value={movementType}
              onChange={setMovementType}
            />
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {loading && <AnalyticsSkeleton cards={3} withChart={false} withTable={!isStok} />}

      {ready && isStok && (
          <MotionSection>
            {visible.length === 0 ? (
              <div className={`rounded-2xl border border-slate-200/85 bg-white p-10 text-center text-xs font-medium text-slate-500 ${CARD_SHADOW_CLS}`}>
                {items.length === 0 ? "Belum ada barang inventory." : "Barang tidak ditemukan."}
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {visible.map((it) => (
                  <li key={it.id} className={`rounded-2xl border border-slate-200/85 bg-white p-3.5 ${CARD_SHADOW_CLS}`}>
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={categoryIcon(it)} alt="" className="h-14 w-14 shrink-0 rounded-xl object-contain" />
                      <div className="min-w-0">
                        <div className="truncate font-heading text-sm font-bold text-slate-900">{it.name}</div>
                        <div className="truncate text-xs text-slate-500">{it.categoryName}</div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="inline-flex min-w-0 items-center gap-1 text-[11px] text-slate-500">
                        <History className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {it.updatedAt ? `Diperbarui ${formatDateTimeID(it.updatedAt)}` : "—"}
                        </span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_PILL[statusOf(it)]}`}>
                        Stok {qty(it.stock)} {it.unit}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </MotionSection>
      )}

      {ready && !isStok && (
        <MotionSection className="space-y-4">
          {stats.length > 0 && (
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              {stats.map((s) => (
                <StatCard key={s.label} {...s} />
              ))}
            </section>
          )}
          {tables.map((t, i) => (
            <TableCard key={t.title ?? i} table={t} />
          ))}
        </MotionSection>
      )}
    </div>
  );
}
