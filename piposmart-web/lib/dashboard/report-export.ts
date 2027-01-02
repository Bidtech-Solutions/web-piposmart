"use client";

import type ExcelJSType from "exceljs";

import { exportRowsToCsv } from "@/lib/dashboard/report-utils";

export type ExportSummaryItem = {
  label: string;
  value: string;
};

export type ExportConclusion = {
  title?: string;
  label: string;
  value: string;
  marginLabel?: string;
  marginValue?: string;
};

export type ExportPairedRow = [string, string, string, string];

export type ExportExtraTable = {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
  leftAlignedColumns?: number[];
  emptyText?: string;
};

export type ExportReportPayload = {
  filename: string;
  title: string;
  outletName?: string;
  outletPhone?: string;
  outletAddress?: string;
  periodLabel?: string;
  filterLabel?: string;
  tableTitle?: string;
  tableSubtitle?: string;
  summary?: ExportSummaryItem[];
  pairedSummary?: ExportPairedRow[];
  /** Judul kolom kiri & kanan ringkasan (PDF), mis. Rincian Keuangan / Rincian Transaksi. */
  pairedHeadings?: [string, string];
  /** Sama seperti mobile: tegak, kecuali laporan yang memang mendatar. */
  landscape?: boolean;
  headers: string[];
  rows: (string | number | null | undefined)[][];
  leftAlignedColumns?: number[];
  extraTables?: ExportExtraTable[];
  conclusion?: ExportConclusion;
  disclaimers?: string[];
};

const DEFAULT_APP_NAME = "Piposmart Pro";
const LOGO_PATH = "/assets/dashboard/logo-piposmart-pro-mark.png";

// Palet warna persis mengikuti report_export_builder.dart & app_palette.dart mobile.
const PALETTE = {
  deepRed: "#A3162D",
  primaryRed: "#C91C39",
  lightRed: "#E0334F",
  tableHeader: "#E0455F",
  heroTileBg: "#D23A55",
  heroTileBorder: "#E27C8F",
  heroChipBg: "#D8455F",
  whitePink: "#F9D9DF",
  excelTileLabel: "#FFE3E6",
  paleBg: "#FFF7F8",
  paleBorder: "#FFD7E0",
  sectionBg: "#FDECEF",
  pairedOddBg: "#FFF8F5",
  pairedMidBorder: "#E6B7AA",
  tableBorderOuter: "#F0D9D2",
  tableBorderInner: "#F5E4DE",
  thinLine: "#EFE6E8",
  disclaimerBorder: "#E7E1E3",
  ink: "#2B2B2B",
  excelInk: "#2A211F",
  muted: "#7A7A7A",
  conclusionBg: "#FFEBEE",
  conclusionBorder: "#FFCDD2",
  conclusionRed: "#D32F2F",
  conclusionGreen: "#388E3C",
  conclusionLabel: "#616161",
} as const;

const DEFAULT_DISCLAIMERS = [
  "Laporan ini dibuat otomatis oleh Piposmart Pro berdasarkan data pada periode dan filter yang dipilih.",
  "Seluruh nominal ditampilkan dalam Rupiah (IDR). Angka dapat berubah apabila ada transaksi yang diubah setelah laporan dicetak.",
  "Dokumen ini digunakan untuk keperluan internal usaha dan bukan merupakan bukti pembayaran resmi.",
];

function stripExt(name: string): string {
  return name.replace(/\.(csv|xlsx|pdf)$/i, "").trim() || "piposmart-laporan";
}

function sanitizeSheetName(name: string): string {
  const cleaned = name.replace(/[\\/*?:[\]]/g, " ").trim();
  return (cleaned || "Laporan").slice(0, 31);
}

function sanitizePdfText(raw: string, fallback = "-"): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  return cleaned || fallback;
}

/** Isi sel PDF; spasi setelah "Rp" dikunci supaya nominal tidak patah dua baris. */
function pdfCell(v: string | number | null | undefined): string {
  return v === null || v === undefined ? "—" : String(v).replace(/^([+-]?Rp) /, "$1\u00a0");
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

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toArgb(hex: string): string {
  return `FF${hex.replace("#", "").toUpperCase()}`;
}

function buildFilterChips(payload: ExportReportPayload): string[] {
  const chips: string[] = [];
  if (payload.periodLabel?.trim()) {
    chips.push(payload.periodLabel.trim());
  }
  if (payload.filterLabel?.trim()) {
    for (const part of payload.filterLabel.split(/\s*[|,]\s*/)) {
      const clean = part.trim();
      if (clean && !chips.includes(clean)) chips.push(clean);
    }
  }
  return chips;
}

function thinExcelBorder(hex: string): ExcelJSType.Border {
  return { style: "thin", color: { argb: toArgb(hex) } };
}

function fullExcelBorder(hex: string): Partial<ExcelJSType.Borders> {
  const b = thinExcelBorder(hex);
  return { top: b, bottom: b, left: b, right: b };
}

let cachedLogoDataUrl: string | null | undefined;

async function loadLogoDataUrl(): Promise<string | null> {
  if (cachedLogoDataUrl !== undefined) return cachedLogoDataUrl;
  if (typeof window === "undefined") return null;
  try {
    const res = await fetch(LOGO_PATH, { cache: "force-cache" });
    if (!res.ok) {
      cachedLogoDataUrl = null;
      return null;
    }
    const blob = await res.blob();
    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
    cachedLogoDataUrl = dataUrl;
    return dataUrl;
  } catch {
    cachedLogoDataUrl = null;
    return null;
  }
}

/** Merender latar kartu hero merah gradasi (A3162D -> C91C39 -> E0334F) agar teks tetap vektor tajam. */
function renderHeroGradientDataUrl(widthMm: number, heightMm: number, radiusMm = 5.2): string | null {
  if (typeof document === "undefined") return null;
  try {
    const scale = 6; // px per mm (~152 DPI, ringan namun mulus)
    const w = Math.max(60, Math.round(widthMm * scale));
    const h = Math.max(40, Math.round(heightMm * scale));
    const r = Math.min(Math.round(radiusMm * scale), Math.floor(Math.min(w, h) / 2));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.quadraticCurveTo(w, 0, w, r);
    ctx.lineTo(w, h - r);
    ctx.quadraticCurveTo(w, h, w - r, h);
    ctx.lineTo(r, h);
    ctx.quadraticCurveTo(0, h, 0, h - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, PALETTE.deepRed);
    grad.addColorStop(0.55, PALETTE.primaryRed);
    grad.addColorStop(1, PALETTE.lightRed);
    ctx.fillStyle = grad;
    ctx.fill();

    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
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

/**
 * Export Excel (.xlsx) dengan tata letak dan palet warna identik dengan
 * `ReportExportBuilder.buildExcel` & `ExcelWriters` di aplikasi mobile.
 */
export async function exportReportToExcel(payload: ExportReportPayload) {
  const mod = (await import(
    // @ts-expect-error exceljs browser bundle has no separate .d.ts entry
    "exceljs/dist/exceljs.min.js"
  )) as { default?: typeof ExcelJSType } & typeof ExcelJSType;
  const ExcelJS = mod.default ?? mod;
  const base = stripExt(payload.filename);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = DEFAULT_APP_NAME;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sanitizeSheetName(payload.title));
  const totalColumns = Math.max(payload.headers.length, ...(payload.extraTables ?? []).map((t) => t.headers.length), 6);
  const lastCol = totalColumns; // 1-indexed di ExcelJS

  const setMergedRow = (
    rowIdx: number,
    startCol: number,
    endCol: number,
    value: string,
    style: {
      bold?: boolean;
      size?: number;
      colorHex: string;
      bgHex?: string;
      hAlign?: "left" | "center" | "right";
      borderHex?: string;
      wrap?: boolean;
    },
    height?: number,
  ) => {
    if (endCol > startCol) {
      sheet.mergeCells(rowIdx, startCol, rowIdx, endCol);
    }
    const cell = sheet.getCell(rowIdx, startCol);
    cell.value = value;
    for (let c = startCol; c <= endCol; c++) {
      const target = sheet.getCell(rowIdx, c);
      target.font = {
        bold: style.bold ?? false,
        size: style.size ?? 10,
        color: { argb: toArgb(style.colorHex) },
      };
      if (style.bgHex) {
        target.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: toArgb(style.bgHex) },
        };
      }
      target.alignment = {
        vertical: "middle",
        horizontal: style.hAlign ?? "left",
        wrapText: style.wrap ?? true,
      };
      if (style.borderHex) {
        target.border = fullExcelBorder(style.borderHex);
      }
    }
    if (height) {
      sheet.getRow(rowIdx).height = height;
    }
  };

  let r = 1;

  // 1. Banner Judul (merah gelap #A3162D)
  setMergedRow(
    r,
    1,
    lastCol,
    `${DEFAULT_APP_NAME}  |  ${payload.title}`,
    { bold: true, size: 18, colorHex: "#FFFFFF", bgHex: PALETTE.deepRed, hAlign: "left" },
    32,
  );
  r++;

  // 2. Identitas Outlet (merah brand #C91C39)
  setMergedRow(
    r,
    1,
    lastCol,
    sanitizePdfText(payload.outletName ?? "", DEFAULT_APP_NAME),
    { bold: true, size: 14, colorHex: "#FFFFFF", bgHex: PALETTE.primaryRed, hAlign: "left" },
    24,
  );
  r++;

  if (payload.outletPhone?.trim()) {
    setMergedRow(
      r,
      1,
      lastCol,
      payload.outletPhone.trim(),
      { size: 10, colorHex: "#FFFFFF", bgHex: PALETTE.primaryRed, hAlign: "left" },
      18,
    );
    r++;
  }
  if (payload.outletAddress?.trim()) {
    setMergedRow(
      r,
      1,
      lastCol,
      payload.outletAddress.trim(),
      { size: 10, colorHex: "#FFFFFF", bgHex: PALETTE.primaryRed, hAlign: "left" },
      18,
    );
    r++;
  }
  r++; // spasi

  // 3. Metadata Laporan (label #FFF7F8)
  const metadata: [string, string][] = [];
  if (payload.periodLabel?.trim()) {
    metadata.push(["Periode Laporan", payload.periodLabel.trim()]);
  }
  if (payload.filterLabel?.trim()) {
    metadata.push(["Filter Aktif", payload.filterLabel.trim()]);
  }
  metadata.push(["Dicetak Pada", formatPrintedAt()]);

  for (const [k, v] of metadata) {
    setMergedRow(
      r,
      1,
      1,
      k,
      { bold: true, size: 10, colorHex: PALETTE.muted, bgHex: PALETTE.paleBg, hAlign: "left", borderHex: PALETTE.thinLine },
      20,
    );
    setMergedRow(
      r,
      2,
      lastCol,
      v,
      { size: 10.5, colorHex: PALETTE.excelInk, hAlign: "left", borderHex: PALETTE.thinLine },
      20,
    );
    r++;
  }
  r++; // spasi

  // 4. Grid Tile Metrik Merah (#C91C39), 3 atau 4 per baris seperti mobile
  const tiles = payload.summary ?? [];
  if (tiles.length > 0) {
    const tilesPerRow = tiles.length >= 4 ? 4 : Math.min(3, tiles.length);
    for (let i = 0; i < tiles.length; i += tilesPerRow) {
      const chunk = tiles.slice(i, i + tilesPerRow);
      const baseSpan = Math.floor(totalColumns / tilesPerRow);
      const rem = totalColumns % tilesPerRow;
      let col = 1;

      for (let j = 0; j < tilesPerRow; j++) {
        const span = baseSpan + (j < rem ? 1 : 0);
        const endCol = col + span - 1;
        const tile = chunk[j];
        if (tile) {
          setMergedRow(
            r,
            col,
            endCol,
            tile.label.toUpperCase(),
            {
              bold: true,
              size: 9,
              colorHex: PALETTE.excelTileLabel,
              bgHex: PALETTE.primaryRed,
              hAlign: "left",
              borderHex: "#F3C9D0",
            },
            20,
          );
          setMergedRow(
            r + 1,
            col,
            endCol,
            tile.value,
            {
              bold: true,
              size: 13,
              colorHex: "#FFFFFF",
              bgHex: PALETTE.primaryRed,
              hAlign: "left",
              borderHex: "#F3C9D0",
            },
            26,
          );
        } else {
          setMergedRow(
            r,
            col,
            endCol,
            "",
            { size: 10, colorHex: PALETTE.excelInk, borderHex: PALETTE.thinLine },
            20,
          );
          setMergedRow(
            r + 1,
            col,
            endCol,
            "",
            { size: 10, colorHex: PALETTE.excelInk, borderHex: PALETTE.thinLine },
            26,
          );
        }
        col = endCol + 1;
      }
      r += 3;
    }
  }

  // 5. Ringkasan Dua Kolom (opsional, selaras _writePairedSummaryExcelTable)
  if (payload.pairedSummary && payload.pairedSummary.length > 0) {
    setMergedRow(
      r,
      1,
      lastCol,
      "Ringkasan Rincian",
      { bold: true, size: 11, colorHex: PALETTE.excelInk, bgHex: PALETTE.sectionBg, hAlign: "left" },
      22,
    );
    r++;
    payload.pairedSummary.forEach((pair, idx) => {
      const bg = idx % 2 === 1 ? PALETTE.pairedOddBg : undefined;
      for (let c = 0; c < 4; c++) {
        const cell = sheet.getCell(r, c + 1);
        cell.value = pair[c] ?? "";
        cell.font = {
          size: 10,
          bold: c === 1 || c === 3,
          color: { argb: toArgb(PALETTE.excelInk) },
        };
        if (bg) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: toArgb(bg) } };
        }
        cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
        cell.border = {
          top: thinExcelBorder(PALETTE.thinLine),
          bottom: thinExcelBorder(PALETTE.thinLine),
          left: thinExcelBorder(PALETTE.thinLine),
          right: thinExcelBorder(c === 1 ? PALETTE.pairedMidBorder : PALETTE.thinLine),
        };
      }
      sheet.getRow(r).height = 20;
      r++;
    });
    r++;
  }

  // 6. Section Banner + Tabel Data Utama
  if (payload.headers.length > 0) {
    const tableTitle = payload.tableTitle || "Rincian Data";
    setMergedRow(
      r,
      1,
      lastCol,
      tableTitle,
      { bold: true, size: 12, colorHex: PALETTE.excelInk, bgHex: PALETTE.sectionBg, hAlign: "left" },
      23,
    );
    r++;
    if (payload.tableSubtitle?.trim()) {
      setMergedRow(
        r,
        1,
        lastCol,
        payload.tableSubtitle.trim(),
        { size: 9.5, colorHex: PALETTE.muted, hAlign: "left" },
        18,
      );
      r++;
    }

    // Header tabel merah (#C91C39), rata tengah
    const hdrRow = sheet.getRow(r);
    hdrRow.height = 24;
    payload.headers.forEach((h, i) => {
      const cell = hdrRow.getCell(i + 1);
      cell.value = h;
      cell.font = { bold: true, size: 10, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: toArgb(PALETTE.primaryRed) } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = fullExcelBorder("#F3C9D0");
    });
    r++;

    if (payload.rows.length === 0) {
      setMergedRow(
        r,
        1,
        payload.headers.length,
        "Tidak ada data pada periode ini",
        { size: 10, colorHex: PALETTE.muted, bgHex: PALETTE.paleBg, hAlign: "center", borderHex: PALETTE.thinLine },
        24,
      );
      r++;
    } else {
      payload.rows.forEach((rawRow, idx) => {
        const row = sheet.getRow(r);
        row.height = 20;
        const isOdd = idx % 2 === 1;
        rawRow.forEach((val, colIdx) => {
          const cell = row.getCell(colIdx + 1);
          cell.value = val === null || val === undefined ? "" : val;
          cell.font = { size: 10, color: { argb: toArgb(PALETTE.excelInk) } };
          if (isOdd) {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: toArgb(PALETTE.paleBg) } };
          }
          cell.alignment = {
            vertical: "middle",
            horizontal: typeof cell.value === "number" ? "right" : "left",
            wrapText: true,
          };
          cell.border = fullExcelBorder(PALETTE.thinLine);
        });
        r++;
      });
    }
    r++;
  }

  // 6b. Tabel Tambahan (opsional, mis. Kategori Layanan di Laporan Penjualan mobile)
  if (payload.extraTables && payload.extraTables.length > 0) {
    for (const extra of payload.extraTables) {
      if (extra.headers.length === 0) continue;
      setMergedRow(
        r,
        1,
        lastCol,
        extra.title,
        { bold: true, size: 12, colorHex: PALETTE.excelInk, bgHex: PALETTE.sectionBg, hAlign: "left" },
        23,
      );
      r++;
      if (extra.subtitle?.trim()) {
        setMergedRow(
          r,
          1,
          lastCol,
          extra.subtitle.trim(),
          { size: 9.5, colorHex: PALETTE.muted, hAlign: "left" },
          18,
        );
        r++;
      }

      const hdrRow = sheet.getRow(r);
      hdrRow.height = 24;
      extra.headers.forEach((h, i) => {
        const cell = hdrRow.getCell(i + 1);
        cell.value = h;
        cell.font = { bold: true, size: 10, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: toArgb(PALETTE.primaryRed) } };
        cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
        cell.border = fullExcelBorder("#F3C9D0");
      });
      r++;

      if (extra.rows.length === 0) {
        setMergedRow(
          r,
          1,
          extra.headers.length,
          extra.emptyText || "Tidak ada data pada periode ini",
          { size: 10, colorHex: PALETTE.muted, bgHex: PALETTE.paleBg, hAlign: "center", borderHex: PALETTE.thinLine },
          24,
        );
        r++;
      } else {
        extra.rows.forEach((rawRow, idx) => {
          const row = sheet.getRow(r);
          row.height = 20;
          const isOdd = idx % 2 === 1;
          rawRow.forEach((val, colIdx) => {
            const cell = row.getCell(colIdx + 1);
            cell.value = val === null || val === undefined ? "" : val;
            cell.font = { size: 10, color: { argb: toArgb(PALETTE.excelInk) } };
            if (isOdd) {
              cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: toArgb(PALETTE.paleBg) } };
            }
            cell.alignment = {
              vertical: "middle",
              horizontal: typeof cell.value === "number" ? "right" : "left",
              wrapText: true,
            };
            cell.border = fullExcelBorder(PALETTE.thinLine);
          });
          r++;
        });
      }
      r++;
    }
  }

  // 7. Kesimpulan (opsional)
  if (payload.conclusion) {
    setMergedRow(
      r,
      1,
      lastCol,
      (payload.conclusion.title || "Kesimpulan").toUpperCase(),
      { bold: true, size: 11, colorHex: PALETTE.conclusionRed, bgHex: PALETTE.conclusionBg, hAlign: "left" },
      22,
    );
    r++;
    setMergedRow(
      r,
      1,
      Math.max(1, Math.floor(lastCol / 2)),
      `${payload.conclusion.label}: ${payload.conclusion.value}`,
      { bold: true, size: 12, colorHex: PALETTE.conclusionRed, bgHex: PALETTE.conclusionBg, hAlign: "left", borderHex: PALETTE.conclusionBorder },
      24,
    );
    if (payload.conclusion.marginLabel && payload.conclusion.marginValue) {
      setMergedRow(
        r,
        Math.max(2, Math.floor(lastCol / 2) + 1),
        lastCol,
        `${payload.conclusion.marginLabel}: ${payload.conclusion.marginValue}`,
        { bold: true, size: 12, colorHex: PALETTE.conclusionGreen, bgHex: PALETTE.conclusionBg, hAlign: "left", borderHex: PALETTE.conclusionBorder },
        24,
      );
    }
    r += 2;
  }

  // 8. Disclaimer
  const notes = payload.disclaimers && payload.disclaimers.length > 0 ? payload.disclaimers : DEFAULT_DISCLAIMERS;
  setMergedRow(
    r,
    1,
    lastCol,
    "DISCLAIMER",
    { bold: true, size: 10.5, colorHex: PALETTE.primaryRed, bgHex: PALETTE.sectionBg, hAlign: "left" },
    22,
  );
  r++;
  for (const n of notes) {
    setMergedRow(
      r,
      1,
      lastCol,
      `- ${n}`,
      { size: 9, colorHex: PALETTE.muted, hAlign: "left", wrap: true },
      24,
    );
    r++;
  }

  // Lebar kolom proporsional
  for (let i = 1; i <= totalColumns; i++) {
    const col = sheet.getColumn(i);
    let maxLen = i === 1 ? 22 : 16;
    col.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
      if (rowNumber <= 4) return;
      const text = cell.value === null || cell.value === undefined ? "" : String(cell.value);
      if (text.length + 3 > maxLen && text.length < 48) {
        maxLen = text.length + 3;
      }
    });
    col.width = Math.min(maxLen, 36);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerDownload(blob, `${base}.xlsx`);
}

/**
 * Export PDF (A4) dengan tata letak dan palet warna identik dengan
 * `ReportExportBuilder.buildPdf`, `PdfSectionWidgets`, & `PdfTableWidgets` di aplikasi mobile.
 */
export async function createReportPdfBlob(
  payload: ExportReportPayload,
): Promise<{ blob: Blob; filename: string }> {
  const [{ jsPDF }, { default: autoTable }, logoDataUrl] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    loadLogoDataUrl(),
  ]);

  const base = stripExt(payload.filename);
  const landscape = payload.landscape ?? false;
  const doc = new jsPDF({
    orientation: landscape ? "landscape" : "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 9.5;
  const contentW = pageWidth - marginX * 2;
  const printedAt = formatPrintedAt();

  // ---- 1. Top Bar: Logo + App Name + Judul + Chip "Dicetak pada" ----
  let y = 9.5;
  const logoSize = 13.5;
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, "PNG", marginX, y, logoSize, logoSize);
    } catch {
      // Abaikan bila PNG gagal dirender
    }
  }
  const textX = logoDataUrl ? marginX + logoSize + 4 : marginX;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12.5);
  doc.setTextColor(...hexToRgb(PALETTE.ink));
  doc.text(DEFAULT_APP_NAME, textX, y + 5.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...hexToRgb(PALETTE.primaryRed));
  doc.text(payload.title, textX, y + 10.2);

  // Chip "Dicetak pada" di kanan
  const chipW = 46;
  const chipH = 12.5;
  const chipX = pageWidth - marginX - chipW;
  doc.setFillColor(...hexToRgb(PALETTE.paleBg));
  doc.setDrawColor(...hexToRgb(PALETTE.paleBorder));
  doc.setLineWidth(0.25);
  doc.roundedRect(chipX, y + 0.5, chipW, chipH, 2.8, 2.8, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...hexToRgb(PALETTE.muted));
  doc.text("Dicetak pada", chipX + 3.5, y + 5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...hexToRgb(PALETTE.primaryRed));
  doc.text(printedAt, chipX + 3.5, y + 9.8);

  y += logoSize + 5;

  // ---- 2. Kartu Hero Merah Gradasi ----
  const chips = buildFilterChips(payload);
  const tiles = payload.summary ?? [];
  const outletName = sanitizePdfText(payload.outletName ?? "", DEFAULT_APP_NAME);
  const outletPhone = payload.outletPhone?.trim() || "";
  const outletAddress = payload.outletAddress?.trim() || "";
  const periodBoxW = 54;
  const innerPad = 5.8;
  const leftMaxW = contentW - innerPad * 2 - periodBoxW - 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.3);
  const addressLines = outletAddress ? (doc.splitTextToSize(outletAddress, leftMaxW) as string[]) : [];

  const leftBlockH =
    6.5 + (outletPhone ? 4.2 : 0) + (addressLines.length > 0 ? addressLines.length * 3.8 + 1 : 0);
  const topBlockH = Math.max(leftBlockH, 16);

  const chipRowH = chips.length > 0 ? 10 : 0;

  const tileRows: ExportSummaryItem[][] = [];
  for (let i = 0; i < tiles.length; i += 3) {
    tileRows.push(tiles.slice(i, i + 3));
  }
  const tileH = 16;
  const tileGapY = 2.8;
  const tilesBlockH =
    tileRows.length > 0 ? 4 + tileRows.length * tileH + (tileRows.length - 1) * tileGapY : 0;

  const heroH = innerPad + topBlockH + chipRowH + tilesBlockH + innerPad;

  const gradImg = renderHeroGradientDataUrl(contentW, heroH, 5.2);
  if (gradImg) {
    doc.addImage(gradImg, "PNG", marginX, y, contentW, heroH);
  } else {
    doc.setFillColor(...hexToRgb(PALETTE.primaryRed));
    doc.roundedRect(marginX, y, contentW, heroH, 5.2, 5.2, "F");
  }

  // Identitas Outlet (kiri)
  let hy = y + innerPad + 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14.5);
  doc.setTextColor(255, 255, 255);
  doc.text(outletName, marginX + innerPad, hy);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.3);
  doc.setTextColor(...hexToRgb(PALETTE.whitePink));
  if (outletPhone) {
    hy += 4.3;
    doc.text(outletPhone, marginX + innerPad, hy);
  }
  if (addressLines.length > 0) {
    hy += 4;
    doc.text(addressLines, marginX + innerPad, hy);
  }

  // Kotak "Periode Laporan" (kanan)
  const pBoxX = marginX + contentW - innerPad - periodBoxW;
  const pBoxY = y + innerPad;
  doc.setFillColor(...hexToRgb(PALETTE.heroChipBg));
  doc.roundedRect(pBoxX, pBoxY, periodBoxW, 14.5, 3.2, 3.2, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...hexToRgb(PALETTE.whitePink));
  doc.text("Periode Laporan", pBoxX + 3.5, pBoxY + 5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  const periodLines = doc.splitTextToSize(payload.periodLabel?.trim() || "Semua Periode", periodBoxW - 7) as string[];
  doc.text(periodLines.slice(0, 2), pBoxX + 3.5, pBoxY + 10.2);

  // Chip FILTER AKTIF
  let curHeroY = y + innerPad + topBlockH + 3.5;
  if (chips.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.8);
    doc.setTextColor(...hexToRgb(PALETTE.whitePink));
    doc.text("FILTER AKTIF", marginX + innerPad, curHeroY + 3.5);
    let cx = marginX + innerPad + 20;
    for (const c of chips) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.2);
      const w = doc.getTextWidth(c) + 5.5;
      if (cx + w > marginX + contentW - innerPad) break;
      doc.setFillColor(...hexToRgb(PALETTE.heroChipBg));
      doc.roundedRect(cx, curHeroY, w, 5.5, 2.1, 2.1, "F");
      doc.setTextColor(255, 255, 255);
      doc.text(c, cx + 2.75, curHeroY + 3.7);
      cx += w + 2;
    }
    curHeroY += chipRowH;
  } else {
    curHeroY += 1;
  }

  // Tile Metrik (maks. 3 per baris, baris terakhir dibagi rata)
  if (tileRows.length > 0) {
    const gapX = 2.8;
    const availW = contentW - innerPad * 2;
    tileRows.forEach((rowTiles, rIdx) => {
      const tileW = (availW - gapX * (rowTiles.length - 1)) / rowTiles.length;
      const ty = curHeroY + 2 + rIdx * (tileH + tileGapY);
      rowTiles.forEach((t, cIdx) => {
        const tx = marginX + innerPad + cIdx * (tileW + gapX);
        doc.setFillColor(...hexToRgb(PALETTE.heroTileBg));
        doc.setDrawColor(...hexToRgb(PALETTE.heroTileBorder));
        doc.setLineWidth(0.2);
        doc.roundedRect(tx, ty, tileW, tileH, 3.2, 3.2, "FD");

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.6);
        doc.setTextColor(...hexToRgb(PALETTE.whitePink));
        const labelLines = doc.splitTextToSize(t.label.toUpperCase(), tileW - 6) as string[];
        doc.text(labelLines.slice(0, 1), tx + 3.2, ty + 5.2);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11.5);
        doc.setTextColor(255, 255, 255);
        const valText = t.value.length > 22 ? t.value.slice(0, 22) : t.value;
        doc.text(valText, tx + 3.2, ty + 11.8);
      });
    });
  }

  y += heroH + 6;

  // ---- 3. Ringkasan Dua Kolom (opsional, tanpa header, seperti Laporan Penjualan mobile) ----
  if (payload.pairedSummary && payload.pairedSummary.length > 0) {
    const colW = contentW / 2;
    const rowH = 7;
    const lineRgb = hexToRgb(PALETTE.thinLine);

    if (payload.pairedHeadings) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(...hexToRgb(PALETTE.ink));
      doc.text(payload.pairedHeadings[0], marginX + 0.5, y + 3.5);
      doc.text(payload.pairedHeadings[1], marginX + colW + 3.5, y + 3.5);
      y += 6;
    }

    for (const pair of payload.pairedSummary) {
      if (y + rowH > pageHeight - 18) {
        doc.addPage();
        y = 14;
      }
      // Garis bawah kiri
      doc.setDrawColor(...lineRgb);
      doc.setLineWidth(0.2);
      doc.line(marginX, y + rowH, marginX + colW - 3.5, y + rowH);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.2);
      doc.setTextColor(...hexToRgb(PALETTE.muted));
      doc.text(pair[0], marginX + 0.5, y + 4.8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.4);
      doc.setTextColor(...hexToRgb(PALETTE.ink));
      doc.text(pair[1], marginX + colW - 4, y + 4.8, { align: "right" });

      // Kolom kanan (jika ada isi)
      if (pair[2].trim() || pair[3].trim()) {
        const rx = marginX + colW + 3.5;
        doc.line(rx, y + rowH, marginX + contentW, y + rowH);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.2);
        doc.setTextColor(...hexToRgb(PALETTE.muted));
        doc.text(pair[2], rx, y + 4.8);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.4);
        doc.setTextColor(...hexToRgb(PALETTE.ink));
        doc.text(pair[3], marginX + contentW - 0.5, y + 4.8, { align: "right" });
      }
      y += rowH;
    }
    y += 6;
  }

  // ---- 4. Judul Section & Tabel Data Utama ----
  if (payload.headers.length > 0) {
    if (y + 20 > pageHeight - 18) {
      doc.addPage();
      y = 14;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...hexToRgb(PALETTE.ink));
    doc.text(payload.tableTitle || "Rincian Data", marginX, y + 3.5);
    y += 5;

    if (payload.tableSubtitle?.trim()) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(...hexToRgb(PALETTE.muted));
      doc.text(payload.tableSubtitle.trim(), marginX, y + 2.8);
      y += 4.8;
    } else {
      y += 1.5;
    }

    if (payload.rows.length === 0) {
      autoTable(doc, {
        startY: y,
        head: [payload.headers],
        body: [],
        margin: { left: marginX, right: marginX },
        headStyles: {
          fillColor: hexToRgb(PALETTE.primaryRed),
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 8.2,
          halign: "center",
        },
      });
      const last = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      y = last?.finalY ?? y + 8;
      doc.setFillColor(...hexToRgb(PALETTE.paleBg));
      doc.rect(marginX, y, contentW, 12, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(...hexToRgb(PALETTE.muted));
      doc.text("Tidak ada data pada periode ini", pageWidth / 2, y + 7.2, { align: "center" });
      y += 18;
    } else {
      const isWide = payload.headers.length >= 8;
      const leftSet = new Set(payload.leftAlignedColumns ?? [0]);
      const colStyles: Record<number, { halign: "left" | "center" }> = {};
      payload.headers.forEach((_, idx) => {
        colStyles[idx] = { halign: leftSet.has(idx) ? "left" : "center" };
      });

      autoTable(doc, {
        startY: y,
        head: [payload.headers],
        body: payload.rows.map((r) => r.map(pdfCell)),
        theme: "grid",
        margin: { left: marginX, right: marginX, bottom: 16 },
        headStyles: {
          fillColor: hexToRgb(PALETTE.tableHeader),
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: isWide ? 7.6 : 9,
          halign: "center",
          cellPadding: isWide ? 2.2 : 3,
          lineColor: hexToRgb(PALETTE.tableHeader),
          lineWidth: 0.1,
        },
        styles: {
          fontSize: isWide ? 7.4 : 8.5,
          cellPadding: isWide ? 2 : 2.8,
          textColor: hexToRgb(PALETTE.ink),
          lineColor: hexToRgb(PALETTE.tableBorderInner),
          lineWidth: 0.2,
          overflow: "linebreak",
          valign: "middle",
        },
        columnStyles: colStyles,
        alternateRowStyles: {
          fillColor: hexToRgb(PALETTE.paleBg),
        },
        tableLineColor: hexToRgb(PALETTE.tableBorderOuter),
        tableLineWidth: 0.25,
      });

      const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      y = (lastTable?.finalY ?? y) + 6.5;
    }
  }

  // ---- 4b. Tabel Tambahan (opsional, mis. Kategori Layanan di Laporan Penjualan mobile) ----
  if (payload.extraTables && payload.extraTables.length > 0) {
    for (const extra of payload.extraTables) {
      if (extra.headers.length === 0) continue;
      if (y + 20 > pageHeight - 18) {
        doc.addPage();
        y = 14;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(...hexToRgb(PALETTE.ink));
      doc.text(extra.title, marginX, y + 3.5);
      y += 5;

      if (extra.subtitle?.trim()) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(...hexToRgb(PALETTE.muted));
        doc.text(extra.subtitle.trim(), marginX, y + 2.8);
        y += 4.8;
      } else {
        y += 1.5;
      }

      if (extra.rows.length === 0) {
        autoTable(doc, {
          startY: y,
          head: [extra.headers],
          body: [],
          margin: { left: marginX, right: marginX },
          headStyles: {
            fillColor: hexToRgb(PALETTE.primaryRed),
            textColor: [255, 255, 255],
            fontStyle: "bold",
            fontSize: 8.2,
            halign: "center",
          },
        });
        const last = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
        y = last?.finalY ?? y + 8;
        doc.setFillColor(...hexToRgb(PALETTE.paleBg));
        doc.rect(marginX, y, contentW, 12, "F");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(...hexToRgb(PALETTE.muted));
        doc.text(extra.emptyText || "Tidak ada data pada periode ini", pageWidth / 2, y + 7.2, {
          align: "center",
        });
        y += 18;
      } else {
        const isWide = extra.headers.length >= 8;
        const leftSet = new Set(extra.leftAlignedColumns ?? [0]);
        const colStyles: Record<number, { halign: "left" | "center" }> = {};
        extra.headers.forEach((_, idx) => {
          colStyles[idx] = { halign: leftSet.has(idx) ? "left" : "center" };
        });

        autoTable(doc, {
          startY: y,
          head: [extra.headers],
          body: extra.rows.map((r) => r.map(pdfCell)),
          theme: "grid",
          margin: { left: marginX, right: marginX, bottom: 16 },
          headStyles: {
            fillColor: hexToRgb(PALETTE.tableHeader),
            textColor: [255, 255, 255],
            fontStyle: "bold",
            fontSize: isWide ? 7.6 : 9,
            halign: "center",
            cellPadding: isWide ? 2.2 : 3,
            lineColor: hexToRgb(PALETTE.tableHeader),
            lineWidth: 0.1,
          },
          styles: {
            fontSize: isWide ? 7.4 : 8.5,
            cellPadding: isWide ? 2 : 2.8,
            textColor: hexToRgb(PALETTE.ink),
            lineColor: hexToRgb(PALETTE.tableBorderInner),
            lineWidth: 0.2,
            overflow: "linebreak",
            valign: "middle",
          },
          columnStyles: colStyles,
          alternateRowStyles: {
            fillColor: hexToRgb(PALETTE.paleBg),
          },
          tableLineColor: hexToRgb(PALETTE.tableBorderOuter),
          tableLineWidth: 0.25,
        });

        const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
        y = (lastTable?.finalY ?? y) + 6.5;
      }
    }
  }

  // ---- 5. Blok Kesimpulan (opsional, identik _buildConclusion mobile) ----
  if (payload.conclusion) {
    const c = payload.conclusion;
    const boxH = 30;
    if (y + boxH > pageHeight - 16) {
      doc.addPage();
      y = 14;
    }
    doc.setFillColor(...hexToRgb(PALETTE.conclusionBg));
    doc.setDrawColor(...hexToRgb(PALETTE.conclusionBorder));
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, y, contentW, boxH, 3.8, 3.8, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(...hexToRgb(PALETTE.conclusionRed));
    doc.text(c.title || "Kesimpulan", marginX + 5.5, y + 7.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(...hexToRgb(PALETTE.conclusionLabel));
    doc.text(c.label, marginX + 5.5, y + 14.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(17.5);
    doc.setTextColor(...hexToRgb(PALETTE.conclusionRed));
    doc.text(c.value, marginX + 5.5, y + 23.5);

    if (c.marginLabel && c.marginValue) {
      const rx = marginX + contentW * 0.6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.8);
      doc.setTextColor(...hexToRgb(PALETTE.conclusionLabel));
      doc.text(c.marginLabel, rx, y + 14.5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(17.5);
      doc.setTextColor(...hexToRgb(PALETTE.conclusionGreen));
      doc.text(c.marginValue, rx, y + 23.5);
    }

    y += boxH + 6;
  }

  // ---- 6. Kotak DISCLAIMER (identik _buildDisclaimer mobile) ----
  const notes = payload.disclaimers && payload.disclaimers.length > 0 ? payload.disclaimers : DEFAULT_DISCLAIMERS;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  const noteLinesList = notes.map((n) => doc.splitTextToSize(n, contentW - 14) as string[]);
  const discBodyH = noteLinesList.reduce((acc, lines) => acc + lines.length * 3.5 + 1.4, 0);
  const discH = 10 + discBodyH + 3.5;

  if (y + discH > pageHeight - 13) {
    doc.addPage();
    y = 14;
  }

  doc.setDrawColor(...hexToRgb(PALETTE.disclaimerBorder));
  doc.setLineWidth(0.28);
  doc.roundedRect(marginX, y, contentW, discH, 3.2, 3.2, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...hexToRgb(PALETTE.primaryRed));
  doc.text("DISCLAIMER", marginX + 4.5, y + 6);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...hexToRgb(PALETTE.muted));
  let ny = y + 10.6;
  for (const lines of noteLinesList) {
    doc.text("-", marginX + 4.5, ny);
    doc.text(lines, marginX + 7.5, ny);
    ny += lines.length * 3.5 + 1.4;
  }

  // ---- Footer Nomor Halaman ----
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`${DEFAULT_APP_NAME} — ${payload.title}`, marginX, pageHeight - 6.5);
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 6.5, { align: "right" });
  }

  const blob = doc.output("blob");
  return { blob, filename: `${base}.pdf` };
}

export async function exportReportToPdf(payload: ExportReportPayload) {
  const { blob, filename } = await createReportPdfBlob(payload);
  triggerDownload(blob, filename);
}
