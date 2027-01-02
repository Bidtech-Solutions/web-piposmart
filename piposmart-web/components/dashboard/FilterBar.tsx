"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, RotateCcw, Search, SlidersHorizontal } from "lucide-react";

import { SlidingSegmentedControl } from "@/components/dashboard/DashboardMotion";
import PeriodDateButton from "@/components/dashboard/PeriodDateButton";
import { rangeFromPreset, type DatePreset } from "@/lib/dashboard/client";

/*
 * Baris filter dashboard. Susunannya sama di semua halaman:
 * pilihan periode → tanggal tepat di sampingnya → filter khusus halaman di kanan.
 * Semua kontrol tingginya 40px.
 */

const PERIOD_OPTIONS: readonly { id: DatePreset; label: string }[] = [
  { id: "today", label: "Hari Ini" },
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "year", label: "Tahun Ini" },
  { id: "custom", label: "Rentang Tanggal" },
];

const MENU_MOTION = {
  initial: { opacity: 0, y: -6, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -4, scale: 0.98 },
  transition: { duration: 0.15, ease: [0.16, 1, 0.3, 1] as const },
};

/** Menutup menu melayang saat klik di luar atau tombol Escape. */
function useDismissable(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) closeRef.current();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeRef.current();
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return ref;
}

/** Kiri: periode atau tab. Kanan (`children`): filter khusus halaman. */
export function FilterBar({ start, children }: { start: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      {start}
      {children && <div className="flex flex-wrap items-center gap-2 max-sm:w-full">{children}</div>}
    </div>
  );
}

/** Pilihan periode dan tanggalnya, selalu berdampingan. */
export function PeriodFilter({
  layoutId,
  preset,
  startDate,
  endDate,
  onChange,
  exclude,
}: {
  layoutId: string;
  preset: DatePreset;
  startDate: string;
  endDate: string;
  onChange: (preset: DatePreset, startDate: string, endDate: string) => void;
  /** Periode yang tidak tersedia di halaman ini. */
  exclude?: DatePreset;
}) {
  const options = PERIOD_OPTIONS.filter((o) => o.id !== exclude);
  return (
    <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
      <SlidingSegmentedControl
        layoutId={layoutId}
        variant="brand"
        className="[&>button]:min-w-20 max-sm:w-full"
        options={options}
        value={options.some((o) => o.id === preset) ? preset : "week"}
        onChange={(next) => {
          if (next === "custom") {
            onChange("custom", startDate, endDate);
          } else {
            const r = rangeFromPreset(next);
            onChange(next, r.startDate, r.endDate);
          }
        }}
      />
      <PeriodDateButton
        preset={preset}
        startDate={startDate}
        endDate={endDate}
        onRange={(from, to) => onChange("custom", from, to)}
      />
    </div>
  );
}

export type FilterOption<T extends string = string> = {
  id: T;
  label: string;
  /** Baris kecil di bawah label, misalnya nomor HP. Ikut dicari. */
  hint?: string;
  disabled?: boolean;
};

/**
 * Dropdown filter. Opsi pertama dianggap "semua"; selain itu tombolnya bergaris merah.
 * Lebarnya tetap supaya filter lain tidak bergeser saat pilihan berubah.
 */
export function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  searchPlaceholder,
  block = false,
  narrow = false,
}: {
  label: string;
  value: T;
  options: readonly FilterOption<T>[];
  onChange: (next: T) => void;
  /** Diisi bila daftarnya panjang dan perlu kotak cari. */
  searchPlaceholder?: string;
  /** Selebar wadahnya, label di atas. Dipakai di dalam FilterMenu. */
  block?: boolean;
  /** Untuk pilihan berlabel pendek. */
  narrow?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useDismissable(open, () => setOpen(false));

  const current = options.find((o) => o.id === value) ?? options[0];
  const filled = Boolean(options[0]) && value !== options[0].id;
  const q = query.trim().toLowerCase();
  const visible = searchPlaceholder
    ? options
        .filter((o, i) => i === 0 || !q || o.label.toLowerCase().includes(q) || o.hint?.toLowerCase().includes(q))
        .slice(0, 61)
    : options;

  return (
    <div ref={ref} className={`relative ${block ? "w-full" : `${narrow ? "w-44" : "w-56"} max-sm:w-full`}`}>
      {block && <div className="mb-1 text-[11px] font-semibold text-slate-500">{label}</div>}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current?.label ?? "Semua"}`}
        onClick={() => {
          setQuery("");
          setOpen((v) => !v);
        }}
        className={`flex h-10 w-full cursor-pointer items-center gap-1.5 rounded-xl border bg-white px-3 text-left text-xs shadow-2xs transition-colors duration-150 hover:border-brand/50 ${
          open || filled ? "border-brand/50" : "border-slate-200/90"
        }`}
      >
        {!block && <span className="shrink-0 font-medium text-slate-500">{label}:</span>}
        <span className={`min-w-0 flex-1 truncate font-bold ${filled ? "text-brand" : "text-slate-700"}`}>
          {current?.label ?? "Semua"}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            {...MENU_MOTION}
            className="absolute top-full left-0 z-40 mt-1.5 w-full rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
          >
            {searchPlaceholder && (
              <div className="relative mb-1.5">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-2.5 pl-8 text-xs font-medium text-slate-900 outline-none focus:border-brand focus:bg-white"
                />
              </div>
            )}
            <div role="listbox" aria-label={label} className="dash-scroll max-h-60 space-y-0.5 overflow-y-auto">
              {visible.map((opt) => {
                const active = opt.id === value;
                return (
                  <button
                    key={`${opt.id}-${opt.label}`}
                    type="button"
                    role="option"
                    aria-selected={active}
                    disabled={opt.disabled}
                    onClick={() => {
                      setOpen(false);
                      onChange(opt.id);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                      opt.disabled
                        ? "cursor-not-allowed text-slate-300 line-through"
                        : active
                          ? "cursor-pointer bg-[#fef0f0] font-bold text-brand"
                          : "cursor-pointer font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900"
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{opt.label}</span>
                      {opt.hint && (
                        <span className="block truncate text-[11px] font-normal text-slate-500">{opt.hint}</span>
                      )}
                    </span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
                  </button>
                );
              })}
              {q && visible.length <= 1 && (
                <div className="px-2.5 py-4 text-center text-[11px] font-medium text-slate-500">Tidak ditemukan.</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Satu tombol "Filter" untuk halaman dengan banyak filter, supaya tetap satu baris. */
export function FilterMenu({ count, children }: { count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useDismissable(open, () => setOpen(false));
  return (
    <div ref={ref} className="relative max-sm:flex-1">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex h-10 cursor-pointer items-center gap-2 rounded-xl border bg-white px-3.5 text-xs font-bold shadow-2xs transition-colors duration-150 hover:border-brand/50 max-sm:w-full ${
          open || count > 0 ? "border-brand/50 text-brand" : "border-slate-200/90 text-slate-700"
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
        Filter
        {count > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] tabular-nums text-white">
            {count}
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 max-sm:ml-auto ${open ? "rotate-180" : ""}`}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            {...MENU_MOTION}
            role="dialog"
            aria-label="Filter laporan"
            className="absolute top-full right-0 z-40 mt-2 w-72 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/15 max-lg:right-auto max-lg:left-0 max-sm:w-[calc(100vw-2rem)]"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Tombol kecil untuk mengembalikan semua filter. Letakkan sebelum filter lain. */
export function FilterReset({ show, onClick }: { show: boolean; onClick: () => void }) {
  if (!show) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Reset filter"
      title="Reset filter"
      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
    >
      <RotateCcw className="h-4 w-4" />
    </button>
  );
}

/** Kotak cari di baris filter. */
export function FilterSearch({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative w-64 max-sm:w-full">
      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-xl border border-slate-200/90 bg-white pr-3 pl-8 text-xs font-medium text-slate-900 shadow-2xs outline-none focus:border-brand"
      />
    </div>
  );
}
