export type PermissionMap = Record<string, string[]>;

export type DashboardUser = {
  actorId: string;
  actorType: "user" | "pegawai" | string;
  outletId: string;
  roleId: string;
  packageId: number;
  name: string;
  email: string;
  phone: string;
  photo?: string;
  roleName?: string;
  isDemo?: boolean;
  /** Karyawan yang diberi akses ke cabang lain. */
  extraOutletAccess?: boolean;
  permissions: PermissionMap;
};

export type AccountStatus = {
  status: "ACTIVE" | "TRIAL" | "EXPIRED" | string;
  planCode: string;
  planName: string;
  expiresAt: string | null;
  daysLeft: number;
  hadMembership: boolean;
};

export type OutletItem = {
  ot_id?: string;
  id?: string;
  ot_nama?: string;
  nama?: string;
  ot_alamat?: string;
  alamat?: string;
  ot_nohp?: string;
  no_hp?: string;
  ot_kota?: string;
  kota?: string;
  ot_provinsi?: string;
  provinsi?: string;
  ot_kecamatan?: string;
  kecamatan?: string;
  ot_status?: number;
  status?: number;
  ot_gambar?: string;
  gambar?: string;
};

export type SessionDevice = {
  id: string;
  platform: string;
  device_name: string;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  is_current: boolean;
};

export function normalizeOutlet(raw: OutletItem) {
  return {
    id: String(raw.ot_id ?? raw.id ?? ""),
    name: String(raw.ot_nama ?? raw.nama ?? "Outlet"),
    address: String(raw.ot_alamat ?? raw.alamat ?? ""),
    phone: String(raw.ot_nohp ?? raw.no_hp ?? ""),
    city: String(raw.ot_kota ?? raw.kota ?? ""),
    province: String(raw.ot_provinsi ?? raw.provinsi ?? ""),
    district: String(raw.ot_kecamatan ?? raw.kecamatan ?? ""),
    status: typeof raw.ot_status === "number" ? raw.ot_status : typeof raw.status === "number" ? raw.status : 1,
  };
}

export function parsePermissions(raw: unknown): PermissionMap {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return parsePermissions(parsed);
    } catch {
      return {};
    }
  }
  if (typeof raw === "object" && !Array.isArray(raw)) {
    const out: PermissionMap = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (Array.isArray(v)) {
        out[k] = v.map((x) => String(x));
      }
    }
    return out;
  }
  return {};
}

export function isOwnerUser(user: Pick<DashboardUser, "actorType" | "permissions"> | null | undefined): boolean {
  if (!user) return false;
  if (user.actorType === "user") return true;
  return Boolean(user.permissions.all?.includes("*"));
}

export function canAccess(
  user: Pick<DashboardUser, "actorType" | "permissions"> | null | undefined,
  moduleName: string,
  action: string,
): boolean {
  if (!user) return false;
  if (isOwnerUser(user)) return true;
  const actions = user.permissions[moduleName];
  if (!actions) return false;
  return actions.includes("*") || actions.includes("all") || actions.includes(action);
}

export function canAny(
  user: Pick<DashboardUser, "actorType" | "permissions"> | null | undefined,
  moduleName: string,
  actions: string[],
): boolean {
  return actions.some((act) => canAccess(user, moduleName, act));
}

export const ALL_REPORT_ACTIONS = [
  "read_home_summary",
  "read_daily_summary",
  "read_sales_summary",
  "read_omset",
  "read_pengeluaran",
  "read_pendapatan",
  "read_profit_loss",
  "read_keuntungan",
  "read_transaction",
  "read_service_summary",
  "read_customer",
  "read_debt",
  "read_analisa_omset",
] as const;

export function canReadAnyReport(user: Pick<DashboardUser, "actorType" | "permissions"> | null | undefined): boolean {
  return canAny(user, "laporan", [...ALL_REPORT_ACTIONS]);
}

export function canReadServices(user: Pick<DashboardUser, "actorType" | "permissions"> | null | undefined): boolean {
  return (
    canAccess(user, "layanan", "read") ||
    canAccess(user, "item", "read") ||
    canAccess(user, "parfum", "read") ||
    canAccess(user, "diskon", "read")
  );
}

export function canOpenOutlets(
  user: Pick<DashboardUser, "actorType" | "permissions" | "extraOutletAccess"> | null | undefined,
): boolean {
  return isOwnerUser(user) || Boolean(user?.extraOutletAccess);
}

type EmployeeAccess = Pick<DashboardUser, "permissions" | "roleName" | "extraOutletAccess">;

/** Izin terbaru karyawan dari /auth/me (bukan dari token, yang isinya izin saat login). */
export function readEmployeeAccess(me: Record<string, unknown> | null | undefined): EmployeeAccess {
  const role = (me?.role ?? {}) as Record<string, unknown>;
  return {
    permissions: parsePermissions(role.permission),
    roleName: String(role.nama ?? "Pegawai"),
    extraOutletAccess: Boolean(me?.has_extra_outlet_access || me?.all_outlet_access),
  };
}

/** Sidik jari izin: berubah hanya bila izin, role, atau akses cabang berubah. */
export function accessFingerprint(a: EmployeeAccess): string {
  const perms = Object.keys(a.permissions)
    .sort()
    .map((k) => `${k}:${[...a.permissions[k]].sort().join(",")}`);
  return [a.roleName ?? "", a.extraOutletAccess ? "1" : "0", ...perms].join("|");
}
