"use client";

export const CHART_COLORS = {
  penjualan: "#2563EB", // Biru (selaras Ringkasan mobile)
  pendapatan: "#059669", // Emerald (Kas Masuk / Laba)
  pengeluaran: "#E12529", // Brand Piposmart Red
  piutang: "#D97706", // Amber (Piutang / DP / Deposit)
  secondary: "#6366F1", // Indigo (Kategori tambahan)
  cyan: "#0891B2", // Teal/Cyan
  slate: "#64748B", // Netral
} as const;

export const DONUT_PALETTE = [
  "#2563EB",
  "#059669",
  "#E12529",
  "#D97706",
  "#0891B2",
  "#6366F1",
  "#64748B",
] as const;

export function formatRpCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)}jt`;
  if (abs >= 1_000) return `${sign}Rp ${Math.round(abs / 1_000)}rb`;
  return `${sign}Rp ${Math.round(abs)}`;
}

export function formatShortDate(raw: string): string {
  if (!raw) return "";
  const iso = raw.split("T")[0];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
) {
  const escapeCell = (cell: string | number | null | undefined) => {
    const str = cell === null || cell === undefined ? "" : String(cell);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
