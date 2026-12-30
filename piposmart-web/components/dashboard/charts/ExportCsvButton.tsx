"use client";

import { Download } from "lucide-react";

import { exportRowsToCsv } from "@/lib/dashboard/report-utils";

export default function ExportCsvButton({
  filename,
  headers,
  rows,
  label = "Ekspor CSV",
}: {
  filename: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
  label?: string;
}) {
  const disabled = rows.length === 0;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => exportRowsToCsv(filename, headers, rows)}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Download className="h-3.5 w-3.5 text-slate-500" />
      <span>{label}</span>
    </button>
  );
}
