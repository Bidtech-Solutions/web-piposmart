"use client";

import type ExcelJSType from "exceljs";

import { exportRowsToCsv } from "@/lib/dashboard/report-utils";

export type ExportSummaryItem = {
  label: string;
  value: string;
};

export type ExportReportPayload = {
  filename: string;
  title: string;
  outletName?: string;
  periodLabel?: string;
  summary?: ExportSummaryItem[];
  headers: string[];
  rows: (string | number | null | undefined)[][];
};

function stripExt(name: string): string {
  return name.replace(/\.(csv|xlsx|pdf)$/i, "").trim() || "piposmart-laporan";
}

function sanitizeSheetName(name: string): string {
  const cleaned = name.replace(/[\\/*?:[\]]/g, " ").trim();
  return (cleaned || "Laporan").slice(0, 31);
}

function formatPrintedAt(): string {
  return new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportReportToCsv(payload: ExportReportPayload) {
  const base = stripExt(payload.filename);
  const hasTable = payload.headers.length > 0 && payload.rows.length > 0;
  if (hasTable) {
    exportRowsToCsv(`${base}.csv`, payload.headers, payload.rows);
    return;
  }
  const summaryRows = (payload.summary ?? []).map((item) => [item.label, item.value]);
  exportRowsToCsv(`${base}.csv`, ["Keterangan", "Nilai"], summaryRows);
}

export async function exportReportToExcel(payload: ExportReportPayload) {
  const mod = (await import(
    // @ts-expect-error exceljs browser bundle has no separate .d.ts entry
    "exceljs/dist/exceljs.min.js"
  )) as { default?: typeof ExcelJSType } & typeof ExcelJSType;
  const ExcelJS = mod.default ?? mod;
  const base = stripExt(payload.filename);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Piposmart Pro";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sanitizeSheetName(payload.title));

  // Kop Laporan
  const titleRow = sheet.addRow([payload.title]);
  titleRow.font = { bold: true, size: 14, color: { argb: "FF0F172A" } };
  titleRow.height = 24;

  const metaParts = [
    payload.outletName ? `Outlet: ${payload.outletName}` : "",
    payload.periodLabel ? `Periode: ${payload.periodLabel}` : "",
  ].filter(Boolean);
  if (metaParts.length > 0) {
    const metaRow = sheet.addRow([metaParts.join("   |   ")]);
    metaRow.font = { size: 10, color: { argb: "FF475569" } };
  }

  const printedRow = sheet.addRow([`Dicetak: ${formatPrintedAt()} — Piposmart Pro`]);
  printedRow.font = { size: 9, italic: true, color: { argb: "FF64748B" } };
  sheet.addRow([]);

  // Blok Ringkasan KPI (opsional)
  if (payload.summary && payload.summary.length > 0) {
    const sumHead = sheet.addRow(["Ringkasan", "Nilai"]);
    sumHead.font = { bold: true, size: 10, color: { argb: "FF0F172A" } };
    sumHead.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF0F0" } };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });

    for (const item of payload.summary) {
      const r = sheet.addRow([item.label, item.value]);
      r.font = { size: 10, color: { argb: "FF1E293B" } };
      r.getCell(2).font = { bold: true, size: 10, color: { argb: "FF0F172A" } };
      r.eachCell((cell) => {
        cell.border = {
          top: { style: "thin", color: { argb: "FFF1F5F9" } },
          bottom: { style: "thin", color: { argb: "FFF1F5F9" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
      });
    }
    sheet.addRow([]);
  }

  // Tabel Rincian Utama
  if (payload.headers.length > 0 && payload.rows.length > 0) {
    const headerRow = sheet.addRow(payload.headers);
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, size: 10, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE51418" } };
      cell.alignment = { vertical: "middle", horizontal: "left" };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE51418" } },
        bottom: { style: "thin", color: { argb: "FFE51418" } },
        left: { style: "thin", color: { argb: "FFE51418" } },
        right: { style: "thin", color: { argb: "FFE51418" } },
      };
    });

    payload.rows.forEach((rawRow, idx) => {
      const cleanRow = rawRow.map((v) => (v === null || v === undefined ? "" : v));
      const row = sheet.addRow(cleanRow);
      row.height = 20;
      const isEven = idx % 2 === 1;
      row.eachCell((cell) => {
        cell.font = { size: 10, color: { argb: "FF1E293B" } };
        if (isEven) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
        }
        cell.alignment = {
          vertical: "middle",
          horizontal: typeof cell.value === "number" ? "right" : "left",
        };
        cell.border = {
          top: { style: "thin", color: { argb: "FFE2E8F0" } },
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
      });
    });
  }

  // Auto-width kolom
  const colCount = Math.max(payload.headers.length, 2);
  for (let i = 1; i <= colCount; i++) {
    const col = sheet.getColumn(i);
    let maxLen = 14;
    col.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
      if (rowNumber <= 3) return; // lewati baris kop judul
      const text = cell.value === null || cell.value === undefined ? "" : String(cell.value);
      if (text.length + 4 > maxLen) maxLen = text.length + 4;
    });
    col.width = Math.min(maxLen, 42);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerDownload(blob, `${base}.xlsx`);
}

export async function createReportPdfBlob(
  payload: ExportReportPayload,
): Promise<{ blob: Blob; filename: string }> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const base = stripExt(payload.filename);
  const landscape = payload.headers.length > 5;
  const doc = new jsPDF({
    orientation: landscape ? "landscape" : "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Garis aksen merah brand di bagian atas
  doc.setFillColor(229, 20, 24);
  doc.rect(0, 0, pageWidth, 3.5, "F");

  // Kop Laporan
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(229, 20, 24);
  doc.text("PIPOSMART PRO", 14, 12);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(payload.title, 14, 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  const subParts = [
    payload.outletName ? `Outlet: ${payload.outletName}` : "",
    payload.periodLabel ? `Periode: ${payload.periodLabel}` : "",
    `Dicetak: ${formatPrintedAt()}`,
  ].filter(Boolean);
  doc.text(subParts.join("   •   "), 14, 24.5);

  let cursorY = 29;

  // Blok Ringkasan KPI
  if (payload.summary && payload.summary.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      head: [["Ringkasan", "Nilai"]],
      body: payload.summary.map((s) => [s.label, s.value]),
      theme: "grid",
      margin: { left: 14, right: 14 },
      headStyles: {
        fillColor: [254, 240, 240],
        textColor: [15, 23, 42],
        fontStyle: "bold",
        fontSize: 9,
      },
      styles: {
        fontSize: 8.5,
        cellPadding: 2.5,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      columnStyles: {
        1: { halign: "right", fontStyle: "bold" },
      },
    });
    const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
    cursorY = (lastTable?.finalY ?? cursorY) + 6;
  }

  // Tabel Rincian Utama
  if (payload.headers.length > 0 && payload.rows.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      head: [payload.headers],
      body: payload.rows.map((r) => r.map((v) => (v === null || v === undefined ? "—" : String(v)))),
      theme: "grid",
      margin: { left: 14, right: 14, bottom: 16 },
      headStyles: {
        fillColor: [229, 20, 24],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8.5,
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.5,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
        overflow: "linebreak",
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });
  }

  // Footer Nomor Halaman
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Piposmart Pro — Dashboard Laundry`,
      14,
      pageHeight - 8,
    );
    doc.text(
      `Halaman ${p} dari ${totalPages}`,
      pageWidth - 14,
      pageHeight - 8,
      { align: "right" },
    );
  }

  const blob = doc.output("blob");
  return { blob, filename: `${base}.pdf` };
}

export async function exportReportToPdf(payload: ExportReportPayload) {
  const { blob, filename } = await createReportPdfBlob(payload);
  triggerDownload(blob, filename);
}
