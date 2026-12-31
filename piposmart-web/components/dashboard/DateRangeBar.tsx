"use client";

import { Calendar } from "lucide-react";

import { SlidingSegmentedControl } from "@/components/dashboard/DashboardMotion";
import {
  clampDateRangeMax2Years,
  getTodayYmd,
  getTwoYearsAgoYmd,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/dashboard/client";

const PRESETS = [
  { id: "today", label: "Hari Ini" },
  { id: "7d", label: "7 Hari" },
  { id: "month", label: "Bulan Ini" },
  { id: "custom", label: "Tanggal" },
] as const;

export default function DateRangeBar({
  preset,
  startDate,
  endDate,
  onChange,
}: {
  preset: DatePreset;
  startDate: string;
  endDate: string;
  onChange: (next: { preset: DatePreset; startDate: string; endDate: string }) => void;
}) {
  const normalizedPreset = preset === "30d" ? "month" : preset;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5">
      <SlidingSegmentedControl
        layoutId="report-date-pill"
        variant="brand"
        options={PRESETS}
        value={normalizedPreset}
        onChange={(p) => {
          if (p === "custom") {
            onChange({ preset: "custom", startDate, endDate });
          } else {
            const r = rangeFromPreset(p);
            onChange({ preset: p, startDate: r.startDate, endDate: r.endDate });
          }
        }}
      />

      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
        <Calendar className="h-3.5 w-3.5 text-slate-400" />
        <input
          type="date"
          aria-label="Tanggal mulai"
          value={startDate}
          min={getTwoYearsAgoYmd()}
          max={getTodayYmd()}
          onChange={(e) => {
            const clamped = clampDateRangeMax2Years(e.target.value, endDate, "start");
            onChange({ preset: "custom", startDate: clamped.startDate, endDate: clamped.endDate });
          }}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 outline-none transition focus:border-brand focus:bg-white"
        />
        <span className="text-slate-400">–</span>
        <input
          type="date"
          aria-label="Tanggal selesai"
          value={endDate}
          min={getTwoYearsAgoYmd()}
          max={getTodayYmd()}
          onChange={(e) => {
            const clamped = clampDateRangeMax2Years(startDate, e.target.value, "end");
            onChange({ preset: "custom", startDate: clamped.startDate, endDate: clamped.endDate });
          }}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 outline-none transition focus:border-brand focus:bg-white"
        />
      </div>
    </div>
  );
}
