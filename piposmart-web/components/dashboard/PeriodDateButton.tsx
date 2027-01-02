"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";

import {
  clampDateRangeMax2Years,
  formatDateID,
  getTodayYmd,
  getTwoYearsAgoYmd,
  type DatePreset,
} from "@/lib/dashboard/client";

const INPUT_CLS =
  "mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-brand focus:bg-white";

function periodLabel(start: string, end: string): string {
  if (start === end) return formatDateID(start);
  const from = formatDateID(start);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return `${sameYear ? from.replace(` ${start.slice(0, 4)}`, "") : from} – ${formatDateID(end)}`;
}

/**
 * Tanggal periode yang sedang dipakai. Lebarnya tetap dan pilihan rentang muncul
 * melayang, jadi isi halaman tidak bergeser saat filter diganti.
 */
export default function PeriodDateButton({
  preset,
  startDate,
  endDate,
  onRange,
}: {
  preset: DatePreset;
  startDate: string;
  endDate: string;
  onRange: (startDate: string, endDate: string) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [lastPreset, setLastPreset] = useState(preset);

  // Memilih "Rentang Tanggal" langsung membuka pilihan tanggal; pilihan lain menutupnya.
  if (preset !== lastPreset) {
    setLastPreset(preset);
    setOpen(preset === "custom");
  }

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function change(nextStart: string, nextEnd: string, side: "start" | "end") {
    if (!nextStart || !nextEnd) return;
    const r = clampDateRangeMax2Years(nextStart, nextEnd, side);
    onRange(r.startDate, r.endDate);
  }

  const label = periodLabel(startDate, endDate);

  return (
    <div ref={ref} className="relative z-20 max-sm:w-full">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Pilih rentang tanggal"
        className={`flex h-10 w-56 cursor-pointer items-center gap-2 rounded-xl border bg-white px-3 text-left shadow-2xs transition-colors duration-150 hover:border-brand/50 max-sm:w-full ${
          open ? "border-brand/50" : "border-slate-200/90"
        }`}
      >
        <CalendarDays className="h-4 w-4 shrink-0 text-brand" />
        <span className="min-w-0 flex-1 truncate text-xs font-bold tabular-nums text-slate-700">{label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Pilih rentang tanggal"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-full left-0 mt-2 w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/15"
          >
            <div className="text-xs font-extrabold text-slate-900">Rentang tanggal</div>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <label className="block text-[11px] font-semibold text-slate-500">
                Dari
                <input
                  type="date"
                  aria-label="Tanggal mulai"
                  value={startDate}
                  min={getTwoYearsAgoYmd()}
                  max={getTodayYmd()}
                  onChange={(e) => change(e.target.value, endDate, "start")}
                  className={INPUT_CLS}
                />
              </label>
              <label className="block text-[11px] font-semibold text-slate-500">
                Sampai
                <input
                  type="date"
                  aria-label="Tanggal selesai"
                  value={endDate}
                  min={getTwoYearsAgoYmd()}
                  max={getTodayYmd()}
                  onChange={(e) => change(startDate, e.target.value, "end")}
                  className={INPUT_CLS}
                />
              </label>
            </div>
            <p className="mt-2.5 text-[11px] font-medium text-slate-500">Paling lama 2 tahun ke belakang.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
