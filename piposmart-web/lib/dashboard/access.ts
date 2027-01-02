import {
  canAccess,
  canAny,
  canOpenOutlets,
  canReadServices,
  type DashboardUser,
} from "./permissions";
import { REPORT_CATALOG } from "./reports-catalog";

type PageAccess = { path: string; label: string; allowed: (u: DashboardUser) => boolean };

/**
 * Izin tiap halaman dashboard, sama dengan gembok menu di app mobile.
 * Dipakai bersama oleh sidebar dan AccessGuard. API tetap memeriksa ulang izin di server.
 */
const PAGE_ACCESS: PageAccess[] = [
  {
    path: "/dashboard/laporan/ringkasan",
    label: "Ringkasan",
    allowed: (u) =>
      canAccess(u, "laporan", "read_daily_summary") ||
      ["read_omset", "read_pengeluaran", "read_pendapatan", "read_profit_loss"].every((a) =>
        canAccess(u, "laporan", a),
      ),
  },
  ...REPORT_CATALOG.map((r) => ({
    path: `/dashboard/laporan/${r.slug}`,
    label: r.title,
    allowed: r.allowed,
  })),
  { path: "/dashboard/outlet", label: "Daftar Outlet", allowed: canOpenOutlets },
  { path: "/dashboard/pelanggan", label: "Pelanggan", allowed: (u) => canAccess(u, "pelanggan", "read") },
  { path: "/dashboard/pengeluaran", label: "Catatan Pengeluaran", allowed: (u) => canAccess(u, "pengeluaran", "read") },
  { path: "/dashboard/layanan", label: "Layanan & Harga", allowed: canReadServices },
  { path: "/dashboard/karyawan", label: "Karyawan", allowed: (u) => canAccess(u, "pegawai", "read") },
  { path: "/dashboard/hak-akses", label: "Hak Akses", allowed: (u) => canAny(u, "pegawai", ["read", "create", "update"]) },
  { path: "/dashboard/inventory", label: "Inventory", allowed: (u) => canAccess(u, "inventory", "read") },
  { path: "/dashboard/membership", label: "Berlangganan", allowed: (u) => canAccess(u, "membership", "read") },
];

/** Halaman yang terkunci untuk pengguna ini, atau null bila boleh dibuka. */
export function lockedPage(user: DashboardUser, pathname: string): PageAccess | null {
  const page = PAGE_ACCESS.find((p) => pathname === p.path || pathname.startsWith(`${p.path}/`));
  return page && !page.allowed(user) ? page : null;
}
