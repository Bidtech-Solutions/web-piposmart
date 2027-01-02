"use client";

import { useEffect, useMemo, useState } from "react";
import { History, RefreshCw } from "lucide-react";

import { FilterBar, FilterSearch, FilterSelect, PeriodFilter } from "@/components/dashboard/FilterBar";
import PageHeader from "@/components/dashboard/PageHeader";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import ExportMenuButton from "@/components/dashboard/charts/ExportMenuButton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { MotionSection, SlidingSegmentedControl } from "@/components/dashboard/DashboardMotion";
import {
  dashFetch,
  extractList,
  formatDateID,
  formatDateTimeID,
  formatNumber,
  formatRp,
  getTodayYmd,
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
  supplier: string;
  averageCost: number;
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
  supplier: pickString(r, ["supplier"], ""),
  averageCost: pickNumber(r, ["average_unit_cost"]),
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

const typeOf = (r: Row) => pickString(r, ["type"], "").toLowerCase();

const filterMovements = (rows: Row[], filter: MovementFilter, q: string) =>
  rows
    .filter((r) => !filter || movementGroup(typeOf(r)) === filter)
    .filter((r) => `${pickString(r, ["item_name"], "")} ${pickString(r, ["note"], "")}`.toLowerCase().includes(q));

// API penyesuaian tidak punya filter tanggal, jadi disaring di sini.
const filterSessions = (rows: Row[], start: string, end: string, q: string) =>
  rows.filter((r) => {
    const created = pickString(r, ["created_at"], "");
    const day = created ? new Date(created).toLocaleDateString("en-CA") : "";
    const names = extractList<Row>(r.items).map((d) => pickString(d, ["item_name"], ""));
    const text = [pickString(r, ["reference"], ""), pickString(r, ["default_reason"], ""), pickString(r, ["actor_name"], ""), ...names];
    return day >= start && day <= end && text.join(" ").toLowerCase().includes(q);
  });

// ---- Isi file PDF/Excel, kolomnya sama dengan ekspor inventory di app mobile ----
type ExportBody = Omit<ExportReportPayload, "filename" | "outletName" | "periodLabel">;

function stockExport(items: InvItem[], visible: InvItem[], statusLabel: string): ExportBody {
  const count = (s: StockStatus) => items.filter((it) => statusOf(it) === s).length;
  const [out, low, safe] = [count("out"), count("low"), count("safe")];
  const nilai = items.reduce((acc, it) => acc + it.stock * it.averageCost, 0);
  return {
    title: "Laporan Inventory",
    filterLabel: visible.length === items.length ? "Semua Barang" : `Status: ${statusLabel}`,
    summary: [
      { label: "Total Stok", value: `${formatNumber(items.length)} Barang` },
      { label: "Stok Habis", value: formatNumber(out) },
      { label: "Stok Sedikit", value: formatNumber(low) },
    ],
    pairedSummary: [
      ["Total Barang", formatNumber(items.length), "Stok Aman", formatNumber(safe)],
      ["Stok Sedikit", formatNumber(low), "Stok Habis", formatNumber(out)],
      ["Kategori", formatNumber(new Set(items.map((it) => it.categoryName)).size), "Nilai Stok", formatRp(nilai)],
    ],
    tableTitle: "Daftar Barang",
    tableSubtitle: `${formatNumber(visible.length)} barang`,
    leftAlignedColumns: [1, 2, 3],
    headers: ["No", "Nama Barang", "Kategori", "Supplier", "Stok", "Satuan", "Min.", "Status", "Diperbarui"],
    rows: visible.map((it, i) => [
      i + 1,
      it.name,
      it.categoryName,
      it.supplier || "-",
      qty(it.stock),
      it.unit,
      qty(it.minimumStock),
      { out: "Habis", low: "Hampir Habis", safe: "Aman" }[statusOf(it)],
      it.updatedAt ? formatDateID(it.updatedAt) : "-",
    ]),
  };
}

function movementExport(rows: Row[], filterLabel: string): ExportBody {
  const total = (g: MovementFilter) => formatNumber(rows.filter((r) => movementGroup(typeOf(r)) === g).length);
  const showPurchase = rows.some((r) => pickNumber(r, ["purchase_total"]) > 0);
  return {
    title: "Riwayat Inventory",
    filterLabel,
    landscape: true,
    summary: [
      { label: "Total Aktivitas", value: `${formatNumber(rows.length)} Aktivitas` },
      { label: "Stok Masuk", value: total("in") },
      { label: "Stok Keluar", value: total("out") },
      { label: "Penyesuaian", value: total("adjust") },
    ],
    tableTitle: "Aktivitas Stok",
    tableSubtitle: `${formatNumber(rows.length)} aktivitas diexport`,
    leftAlignedColumns: [0, 1, 2],
    headers: [
      "Tanggal",
      "Barang",
      "Kategori",
      "Aktivitas",
      "Stok Sebelum",
      "Perubahan",
      "Stok Sesudah",
      ...(showPurchase ? ["Harga Pembelian"] : []),
      "Petugas",
      "Catatan",
    ],
    rows: rows.map((r) => {
      const type = typeOf(r);
      const unit = pickString(r, ["item_unit", "unit"], "");
      const before = pickNumber(r, ["stock_before"]);
      const after = pickNumber(r, ["stock_after"]);
      const input = pickNumber(r, ["input_quantity"]);
      const inputUnit = pickString(r, ["input_unit"], "");
      const delta = after - before;
      const purchase = pickNumber(r, ["purchase_total"]);
      const created = pickString(r, ["created_at"], "");
      return [
        created ? formatDateTimeID(created) : "-",
        pickString(r, ["item_name"], "Barang"),
        pickString(r, ["category_name"], "Tanpa kategori"),
        MOVEMENT_LABEL[type] ?? type,
        `${qty(before)} ${unit}`.trim(),
        input > 0 && inputUnit
          ? `${type === "out" ? "-" : "+"}${qty(input)} ${inputUnit}`
          : `${delta > 0 ? "+" : ""}${qty(delta)} ${unit}`.trim(),
        `${qty(after)} ${unit}`.trim(),
        ...(showPurchase ? [purchase > 0 ? formatRp(purchase) : "-"] : []),
        pickString(r, ["actor_name"], "Sistem"),
        pickString(r, ["note"], "-"),
      ];
    }),
  };
}

function adjustmentExport(sessions: Row[]): ExportBody {
  const sum = (key: string) => sessions.reduce((acc, r) => acc + pickNumber(r, [key]), 0);
  const inspected = sum("inspected_count");
  const adjusted = sum("adjusted_count");
  const rows = sessions.flatMap((r) =>
    extractList<Row>(r.items).map((d) => {
      const unit = pickString(d, ["item_unit", "unit"], "");
      const before = pickNumber(d, ["stock_before"]);
      const after = pickNumber(d, ["stock_after"]);
      const created = pickString(r, ["created_at"], "");
      return [
        created ? formatDateTimeID(created) : "-",
        pickString(r, ["reference"], "-"),
        pickString(d, ["item_name"], "-"),
        `${qty(before)} ${unit}`.trim(),
        `${qty(after)} ${unit}`.trim(),
        `${after > before ? "+" : ""}${qty(after - before)} ${unit}`.trim(),
        pickString(r, ["actor_name"], "Sistem"),
        pickString(d, ["specific_reason"], "") || pickString(r, ["default_reason"], "-"),
      ];
    }),
  );
  return {
    title: "Riwayat Penyesuaian Stok",
    landscape: true,
    summary: [
      { label: "Total Kegiatan", value: `${formatNumber(sessions.length)} Kegiatan` },
      { label: "Barang Diperiksa", value: formatNumber(inspected) },
      { label: "Sesuai", value: formatNumber(inspected - adjusted) },
      { label: "Disesuaikan", value: formatNumber(adjusted) },
    ],
    tableTitle: "Detail Penyesuaian",
    tableSubtitle: `${formatNumber(rows.length)} barang diperiksa`,
    leftAlignedColumns: [0, 1, 2],
    headers: ["Tanggal", "Referensi", "Barang", "Stok Sistem", "Stok Fisik", "Selisih", "Petugas", "Alasan"],
    rows,
  };
}

function analyticsExport(root: Row, stats: { label: string; value: string }[]): ExportBody {
  const summary = (root.summary ?? {}) as Row;
  const total =
    pickNumber(summary, ["total"]) ||
    pickNumber(summary, ["incoming"]) + pickNumber(summary, ["outgoing"]) + pickNumber(summary, ["adjustments"]);
  return {
    title: "Analitik Inventory",
    landscape: true,
    summary: [
      { label: "Total Aktivitas Stok", value: `${formatNumber(total)} Aktivitas` },
      ...stats.map(({ label, value }) => ({ label, value })),
    ],
    tableTitle: "Aktivitas per Kategori dan Satuan",
    leftAlignedColumns: [0, 1],
    headers: ["Kategori", "Satuan", "Aktivitas", "Masuk", "Dipakai", "Disesuaikan"],
    rows: extractList<Row>(root.category_units).map((r) => [
      pickString(r, ["category_name"], "-"),
      pickString(r, ["unit"], "-"),
      pickNumber(r, ["activity_count"]),
      pickNumber(r, ["incoming_count"]),
      pickNumber(r, ["outgoing_count"]),
      pickNumber(r, ["adjustment_count"]),
    ]),
    extraTables: [
      {
        title: "Barang Paling Sering Dipakai",
        leftAlignedColumns: [0, 2],
        headers: ["Barang", "Status", "Kategori", "Frekuensi", "Jumlah Dipakai"],
        rows: extractList<Row>(root.top_items).map((r) => [
          pickString(r, ["item_name"], "-"),
          pickNumber(r, ["item_status"]) === 1 ? "Aktif" : "Diarsipkan",
          pickString(r, ["category_name"], "-"),
          pickNumber(r, ["outgoing_count"]),
          `${qty(pickNumber(r, ["outgoing_quantity"]))} ${pickString(r, ["unit"], "")}`.trim(),
        ]),
      },
    ],
  };
}

function movementTable(rows: Row[], filter: MovementFilter, q: string): ReportTable {
  return {
    headers: ["Barang", "Jenis", "Jumlah", "Perubahan Stok", "Keterangan", "Oleh", "Tanggal"],
    empty: "Belum ada riwayat stok pada periode ini.",
    rows: filterMovements(rows, filter, q).map((r) => {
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
  const isStok = section === "stok";
  const exportBase = {
    filename: `piposmart-inventory-${section}-${isStok ? getTodayYmd() : `${startDate}_${endDate}`}`,
    outletName: activeOutlet?.name,
    periodLabel: isStok ? `Posisi stok ${formatDateID(getTodayYmd())}` : periodeLabel,
  };
  const exportPayload: ExportReportPayload = {
    ...exportBase,
    ...(section === "stok"
      ? stockExport(items, visible, chips.find((c) => c.id === status)?.label ?? "Semua")
      : section === "riwayat"
        ? movementExport(
            filterMovements(extractList<Row>(data), movementType, q),
            MOVEMENT_TABS.find((t) => t.id === movementType)?.label ?? "Semua",
          )
        : section === "penyesuaian"
          ? adjustmentExport(filterSessions(extractList<Row>(data), startDate, endDate, q))
          : analyticsExport(analytics, stats)),
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inventory"
        subtitle="Stok barang, riwayat keluar masuk, dan penyesuaian stok outlet."
      >
        <ExportMenuButton payload={exportPayload} disabled={!ready} />
        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          aria-label="Muat ulang"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </PageHeader>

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
          <FilterSearch
            value={search}
            onChange={setSearch}
            placeholder={isStok ? "Cari item" : "Cari nama barang atau keterangan"}
          />
        )}
      </div>

      {isStok ? (
        <SlidingSegmentedControl
          layoutId="inventory-status"
          variant="brand"
          options={chips.map((c) => ({ id: c.id, label: `${c.label} (${c.total})` }))}
          value={status}
          onChange={setStatus}
        />
      ) : (
        <FilterBar
          start={
            <PeriodFilter
              layoutId="inventory-period"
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
          {section === "riwayat" && (
            <FilterSelect label="Jenis" value={movementType} options={MOVEMENT_TABS} onChange={setMovementType} />
          )}
        </FilterBar>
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
