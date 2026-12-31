import { canAccess, canAny, type DashboardUser } from "./permissions";

export type ReportSlug =
  | "penjualan"
  | "analisa-omset"
  | "pengeluaran"
  | "pendapatan"
  | "deposit"
  | "piutang"
  | "laba-rugi"
  | "keuntungan"
  | "transaksi"
  | "layanan"
  | "pelanggan"
  | "loyalitas";

export type ReportCatalogItem = {
  slug: ReportSlug;
  group: "keuangan" | "transaksi_pelanggan";
  shortLabel: string;
  title: string;
  tone: "blue" | "emerald" | "red" | "amber" | "slate";
  allowed: (u: DashboardUser) => boolean;
};

export const REPORT_CATALOG: ReportCatalogItem[] = [
  // Grup 1: Laporan Usaha — Keuangan (urutan & label selaras finance_report_menu.dart mobile)
  {
    slug: "penjualan",
    group: "keuangan",
    shortLabel: "Penjualan",
    title: "Laporan Penjualan",
    tone: "blue",
    allowed: (u) => canAccess(u, "laporan", "read_omset"),
  },
  {
    slug: "analisa-omset",
    group: "keuangan",
    shortLabel: "Analisa Omset",
    title: "Analisa Omset Bulanan",
    tone: "blue",
    allowed: (u) => canAny(u, "laporan", ["read_analisa_omset", "read_omset"]),
  },
  {
    slug: "pengeluaran",
    group: "keuangan",
    shortLabel: "Pengeluaran",
    title: "Laporan Pengeluaran",
    tone: "red",
    allowed: (u) => canAccess(u, "laporan", "read_pengeluaran"),
  },
  {
    slug: "pendapatan",
    group: "keuangan",
    shortLabel: "Pendapatan",
    title: "Laporan Pendapatan",
    tone: "emerald",
    allowed: (u) => canAccess(u, "laporan", "read_pendapatan"),
  },
  {
    slug: "deposit",
    group: "keuangan",
    shortLabel: "Deposit",
    title: "Laporan Deposit",
    tone: "amber",
    allowed: (u) => canAccess(u, "laporan", "read_pendapatan"),
  },
  {
    slug: "piutang",
    group: "keuangan",
    shortLabel: "Piutang Pelanggan",
    title: "Laporan Piutang Pelanggan",
    tone: "amber",
    allowed: (u) => canAccess(u, "laporan", "read_debt"),
  },
  {
    slug: "laba-rugi",
    group: "keuangan",
    shortLabel: "Laba & Rugi",
    title: "Laporan Laba & Rugi",
    tone: "emerald",
    allowed: (u) => canAccess(u, "laporan", "read_profit_loss"),
  },
  {
    slug: "keuntungan",
    group: "keuangan",
    shortLabel: "Keuntungan",
    title: "Laporan Keuntungan",
    tone: "emerald",
    allowed: (u) => canAny(u, "laporan", ["read_keuntungan", "read_profit_loss"]),
  },

  // Grup 2: Laporan Usaha — Transaksi & Pelanggan
  {
    slug: "transaksi",
    group: "transaksi_pelanggan",
    shortLabel: "Semua Transaksi",
    title: "Semua Transaksi",
    tone: "blue",
    allowed: (u) => canAccess(u, "laporan", "read_transaction") || canAccess(u, "transaksi", "read"),
  },
  {
    slug: "layanan",
    group: "transaksi_pelanggan",
    shortLabel: "Ringkasan Layanan",
    title: "Ringkasan Layanan",
    tone: "slate",
    allowed: (u) => canAccess(u, "laporan", "read_service_summary"),
  },
  {
    slug: "pelanggan",
    group: "transaksi_pelanggan",
    shortLabel: "Laporan Pelanggan",
    title: "Laporan Pelanggan",
    tone: "blue",
    allowed: (u) => canAccess(u, "laporan", "read_customer"),
  },
  {
    slug: "loyalitas",
    group: "transaksi_pelanggan",
    shortLabel: "Loyalitas Pelanggan",
    title: "Loyalitas Pelanggan",
    tone: "amber",
    allowed: (u) => canAccess(u, "laporan", "read_customer"),
  },
];

export function findReportCatalogItem(slug: string): ReportCatalogItem | undefined {
  return REPORT_CATALOG.find((item) => item.slug === slug);
}
