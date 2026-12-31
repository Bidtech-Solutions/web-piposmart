"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Download,
  ExternalLink,
  FileDown,
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
  X,
} from "lucide-react";

import { useDashboard } from "@/components/dashboard/DashboardContext";
import {
  createReportPdfBlob,
  exportReportToCsv,
  exportReportToExcel,
  type ExportReportPayload,
} from "@/lib/dashboard/report-export";

type ExportFormat = "excel" | "pdf" | "csv";

type PdfPreviewState = {
  url: string;
  filename: string;
  title: string;
};

export default function ExportMenuButton({
  payload,
  preparePayload,
  disabled = false,
  label = "Export",
}: {
  payload: ExportReportPayload;
  preparePayload?: () => Promise<ExportReportPayload>;
  disabled?: boolean;
  label?: string;
}) {
  const { activeOutlet } = useDashboard();
  const [open, setOpen] = useState(false);
  const [busyFormat, setBusyFormat] = useState<ExportFormat | null>(null);
  const [pdfPreview, setPdfPreview] = useState<PdfPreviewState | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const hasData =
    payload.rows.length > 0 || (payload.summary !== undefined && payload.summary.length > 0);
  const isDisabled = disabled || !hasData || busyFormat !== null;

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (!pdfPreview) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setPdfPreview(null);
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
    };
  }, [pdfPreview]);

  useEffect(() => {
    return () => {
      if (pdfPreview?.url) {
        URL.revokeObjectURL(pdfPreview.url);
      }
    };
  }, [pdfPreview]);

  function closePreview() {
    setPdfPreview((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  }

  function handlePrintPdf() {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.focus();
      win.print();
    }
  }

  function handleDownloadPdf() {
    if (!pdfPreview) return;
    const a = document.createElement("a");
    a.href = pdfPreview.url;
    a.download = pdfPreview.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  async function handleExport(format: ExportFormat) {
    setOpen(false);
    setBusyFormat(format);
    try {
      const resolvedPayload = preparePayload ? await preparePayload() : payload;
      const fullAddress = activeOutlet
        ? [activeOutlet.address, activeOutlet.district, activeOutlet.city, activeOutlet.province]
            .filter(Boolean)
            .join(", ")
        : "";
      const enrichedPayload: ExportReportPayload = {
        ...resolvedPayload,
        outletName: resolvedPayload.outletName || activeOutlet?.name || undefined,
        outletPhone: resolvedPayload.outletPhone || activeOutlet?.phone || undefined,
        outletAddress: resolvedPayload.outletAddress || fullAddress || undefined,
      };
      if (format === "excel") {
        await exportReportToExcel(enrichedPayload);
      } else if (format === "pdf") {
        const { blob, filename } = await createReportPdfBlob(enrichedPayload);
        const url = URL.createObjectURL(blob);
        setPdfPreview((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return { url, filename, title: enrichedPayload.title };
        });
      } else {
        exportReportToCsv(enrichedPayload);
      }
    } finally {
      setBusyFormat(null);
    }
  }

  return (
    <>
      <div ref={menuRef} className="relative inline-block">
        <button
          type="button"
          disabled={isDisabled}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
            open
              ? "border-brand/40 bg-white text-slate-900 shadow-2xs ring-2 ring-brand/10"
              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
          }`}
        >
          {busyFormat ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
          ) : (
            <Download className="h-3.5 w-3.5 text-slate-500" />
          )}
          <span>{busyFormat ? "Menyiapkan..." : label}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
              open ? "rotate-180 text-brand" : ""
            }`}
          />
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              role="menu"
              aria-label="Pilih format export"
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[85vw] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
            >
              <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                Pilih Format File
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleExport("excel")}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-rose-50/60"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <FileSpreadsheet className="h-4 w-4" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-xs font-bold text-slate-900">Excel (.xlsx)</span>
                    <span className="mt-0.5 block text-[11px] text-slate-400">Format Excel siap olah</span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleExport("pdf")}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-rose-50/60"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fef0f0] text-brand">
                    <FileText className="h-4 w-4" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-xs font-bold text-slate-900">PDF — Pratinjau &amp; Cetak</span>
                    <span className="mt-0.5 block text-[11px] text-slate-400">Lihat dulu, lalu cetak atau unduh</span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleExport("csv")}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-rose-50/60"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <FileDown className="h-4 w-4" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-xs font-bold text-slate-900">CSV (.csv)</span>
                    <span className="mt-0.5 block text-[11px] text-slate-400">Data tabel mentah</span>
                  </span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modal Pratinjau & Cetak PDF */}
      <AnimatePresence>
        {pdfPreview && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau PDF ${pdfPreview.title}`}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={closePreview}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
              aria-hidden="true"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <div className="truncate font-heading text-sm font-bold text-slate-900">
                    Pratinjau PDF — {pdfPreview.title}
                  </div>
                  <div className="truncate text-[11px] text-slate-400">{pdfPreview.filename}</div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrintPdf}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Cetak</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-500" />
                    <span className="hidden sm:inline">Unduh PDF</span>
                  </button>
                  <a
                    href={pdfPreview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Buka di tab baru"
                    aria-label="Buka di tab baru"
                    className="flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={closePreview}
                    aria-label="Tutup pratinjau"
                    className="flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-brand"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 bg-slate-100">
                <iframe
                  ref={iframeRef}
                  src={pdfPreview.url}
                  title={`Pratinjau PDF ${pdfPreview.title}`}
                  className="h-full w-full border-0"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
