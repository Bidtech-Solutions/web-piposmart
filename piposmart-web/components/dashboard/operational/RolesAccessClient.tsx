"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  BarChart3,
  Check,
  ChevronDown,
  ClipboardCheck,
  Crown,
  Eye,
  Package,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";

import { useFirstLoad } from "@/lib/dashboard/use-first-load";
import PageHeader from "@/components/dashboard/PageHeader";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { MotionCard, MotionSection } from "@/components/dashboard/DashboardMotion";
import { CardWatermark } from "@/components/dashboard/LaundryWatermark";
import {
  dashFetch,
  extractList,
  formatNumber,
  pickString,
} from "@/lib/dashboard/client";
import { parsePermissions, type PermissionMap } from "@/lib/dashboard/permissions";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

// Mapping 1:1 dengan app/lib/screens/settings/role/widgets/role_form_screen.dart
const UI_MODULE_MAPPING: Record<string, string[]> = {
  transaksi: ["transaksi"],
  pelanggan: ["pelanggan"],
  pengeluaran: ["pengeluaran"],
  "layanan_&_konfigurasi": ["layanan", "item", "parfum", "diskon"],
  pegawai: ["pegawai"],
  absensi: ["absensi"],
  payroll: ["payroll"],
  inventory: ["inventory"],
  laporan: ["laporan"],
  membership: ["membership"],
};

const UI_MODULES = Object.keys(UI_MODULE_MAPPING);

const MODULE_META: Record<
  string,
  { label: string; desc: string; icon: typeof ShieldCheck; badgeCls: string }
> = {
  transaksi: {
    label: "Transaksi",
    desc: "Buat nota, ubah status, detail, harga, dan tanggal transaksi",
    icon: Receipt,
    badgeCls: "bg-blue-50 text-blue-600",
  },
  pelanggan: {
    label: "Pelanggan",
    desc: "Data pelanggan, riwayat kontak, dan saldo deposit",
    icon: Users,
    badgeCls: "bg-emerald-50 text-emerald-600",
  },
  pengeluaran: {
    label: "Pengeluaran",
    desc: "Catat dan kelola biaya operasional outlet",
    icon: Wallet,
    badgeCls: "bg-rose-50 text-brand",
  },
  "layanan_&_konfigurasi": {
    label: "Layanan & Konfigurasi",
    desc: "Layanan laundry, item satuan, parfum, dan promo diskon",
    icon: SlidersHorizontal,
    badgeCls: "bg-violet-50 text-violet-600",
  },
  pegawai: {
    label: "Karyawan",
    desc: "Kelola akun karyawan outlet dan penugasan cabang",
    icon: UserCheck,
    badgeCls: "bg-indigo-50 text-indigo-600",
  },
  absensi: {
    label: "Absensi",
    desc: "Lihat dan perbarui kehadiran harian karyawan",
    icon: ClipboardCheck,
    badgeCls: "bg-cyan-50 text-cyan-600",
  },
  payroll: {
    label: "Payroll",
    desc: "Lihat dan kelola perhitungan gaji serta komisi",
    icon: Wallet,
    badgeCls: "bg-amber-50 text-amber-600",
  },
  inventory: {
    label: "Inventory",
    desc: "Kelola stok bahan baku, deterjen, dan perlengkapan",
    icon: Package,
    badgeCls: "bg-orange-50 text-orange-600",
  },
  laporan: {
    label: "Laporan",
    desc: "Akses halaman laporan keuangan, penjualan, dan pelanggan",
    icon: BarChart3,
    badgeCls: "bg-sky-50 text-sky-600",
  },
  membership: {
    label: "Membership",
    desc: "Lihat status paket langganan dan beli/perpanjang paket",
    icon: Crown,
    badgeCls: "bg-yellow-50 text-yellow-700",
  },
};

const ACTION_LABELS: Record<string, string> = {
  all: "Semua akses",
  create: "Buat",
  read: "Lihat",
  update: "Ubah",
  delete: "Hapus",
  update_status: "Ubah status",
  update_delivery_fee: "Ubah biaya antar/jemput",
  update_detail: "Ubah layanan, jumlah & harga",
  update_tanggal: "Ubah Tanggal",
  read_home_summary: "Ringkasan beranda",
  read_daily_summary: "Ringkasan harian",
  read_sales_summary: "Ringkasan penjualan",
  read_omset: "Laporan Penjualan",
  read_pengeluaran: "Laporan Pengeluaran",
  read_pendapatan: "Laporan Pendapatan",
  read_profit_loss: "Laporan Laba Rugi",
  read_keuntungan: "Laporan Keuntungan",
  read_transaction: "Laporan Transaksi",
  read_service_summary: "Laporan Ringkasan Layanan",
  read_customer: "Laporan Pelanggan",
  read_debt: "Laporan Piutang",
  read_analisa_omset: "Laporan Analisa Omset",
};

function availableActions(moduleName: string): string[] {
  if (moduleName === "membership") return ["all", "read", "update"];
  if (moduleName === "absensi" || moduleName === "payroll") return ["all", "read", "update"];
  if (moduleName === "laporan") {
    return [
      "all",
      "read_omset",
      "read_analisa_omset",
      "read_pengeluaran",
      "read_pendapatan",
      "read_profit_loss",
      "read_keuntungan",
      "read_transaction",
      "read_service_summary",
      "read_customer",
      "read_debt",
      "read_sales_summary",
      "read_daily_summary",
      "read_home_summary",
    ];
  }
  const base = ["all", "create", "read", "update", "delete"];
  if (moduleName === "transaksi") {
    base.push("update_status", "update_delivery_fee", "update_detail", "update_tanggal");
  }
  return base;
}

function actionLabel(action: string, moduleName: string): string {
  if (moduleName === "transaksi" && action === "delete") return "Hapus Pesanan";
  if (moduleName === "transaksi" && action === "update_tanggal") return "Ubah Tanggal";
  if (moduleName === "membership" && action === "update") return "Beli paket";
  return ACTION_LABELS[action] ?? action.replace(/_/g, " ");
}

function backendToUiPermissions(backend: PermissionMap): Record<string, string[]> {
  const ui: Record<string, string[]> = {};
  for (const [backendKey, actions] of Object.entries(backend)) {
    let targetUi: string | null = null;
    for (const [uiMod, keys] of Object.entries(UI_MODULE_MAPPING)) {
      if (keys.includes(backendKey)) {
        targetUi = uiMod;
        break;
      }
    }
    if (!targetUi || !Array.isArray(actions) || actions.length === 0) continue;
    const set = new Set(ui[targetUi] ?? []);
    for (const a of actions) set.add(a);
    ui[targetUi] = Array.from(set);
  }

  // Kompatibilitas role lama seperti mobile: Absensi/Payroll mewarisi izin Pegawai jika belum eksplisit
  const pegawai = backend.pegawai ?? [];
  for (const mod of ["absensi", "payroll"] as const) {
    if (Object.prototype.hasOwnProperty.call(backend, mod)) continue;
    const carried = pegawai.filter((a) => a === "all" || a === "read" || a === "update");
    if (carried.length > 0) ui[mod] = carried;
  }

  return ui;
}

type RoleItem = {
  id: string;
  nama: string;
  rawPermissions: PermissionMap;
  uiPermissions: Record<string, string[]>;
};

export default function RolesAccessClient() {
  const { activeOutlet } = useDashboard();

  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [empCountByRole, setEmpCountByRole] = useState<Record<string, number>>({});
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [loading, setLoading] = useState(true);
  const firstLoad = useFirstLoad(loading);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [nonce, setNonce] = useState(0);

  // Role yang sedang dilihat rinciannya
  const [detail, setDetail] = useState<RoleItem | null>(null);
  const [expandedModule, setExpandedModule] = useState<string>("transaksi");

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [roleRes, empRes] = await Promise.all([
          dashFetch<unknown>("roles"),
          dashFetch<unknown>("employees").catch(() => null),
        ]);
        if (!alive) return;

        const mappedRoles: RoleItem[] = extractList<Record<string, unknown>>(roleRes).map((r, i) => {
          const permMap = parsePermissions(r.permission ?? r.rl_permission);
          return {
            id: pickString(r, ["id", "rl_id"], `role-${i}`),
            nama: pickString(r, ["nama", "rl_nama", "name"], `Role ${i + 1}`),
            rawPermissions: permMap,
            uiPermissions: backendToUiPermissions(permMap),
          };
        });
        setRoles(mappedRoles);

        const emps = extractList<Record<string, unknown>>(empRes);
        setTotalEmployees(emps.length);
        const counts: Record<string, number> = {};
        for (const e of emps) {
          const rObj = (e.role ?? {}) as Record<string, unknown>;
          const rid = pickString(rObj, ["id", "rl_id"], "") || pickString(e, ["role_id"], "");
          const rname =
            pickString(rObj, ["nama", "rl_nama"], "") || pickString(e, ["role_nama"], "");
          if (rid) counts[rid] = (counts[rid] ?? 0) + 1;
          if (rname) counts[rname.toLowerCase()] = (counts[rname.toLowerCase()] ?? 0) + 1;
        }
        setEmpCountByRole(counts);
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Gagal memuat daftar hak akses role.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [nonce, activeOutlet?.id]);

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        r.nama.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        Object.keys(r.uiPermissions).some((m) =>
          (MODULE_META[m]?.label ?? m).toLowerCase().includes(q),
        ),
    );
  }, [roles, search]);

  function openDetail(role: RoleItem) {
    setDetail(role);
    setExpandedModule(UI_MODULES.find((m) => (role.uiPermissions[m]?.length ?? 0) > 0) ?? "transaksi");
  }

  const detailPerms = detail?.uiPermissions ?? {};
  const detailActionCount = Object.values(detailPerms).reduce((sum, arr) => sum + arr.length, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <PageHeader
        title="Hak Akses & Role"
        subtitle="Role dan izin karyawan. Ubah atau tambah role lewat aplikasi mobile."
      >
        <span className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-500">
          <Eye className="h-3.5 w-3.5" />
          <span>Lihat Saja</span>
        </span>
        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          aria-label="Muat ulang"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </PageHeader>

      {/* KPI Ringkasan */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <MotionCard index={0}>
          <div
            className={`dash-card-interactive relative min-h-[84px] overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
          >
            <CardWatermark
              variant="layers"
              className="dash-watermark pointer-events-none absolute top-1/2 right-2 h-16 w-16 -translate-y-1/2 select-none text-slate-900 opacity-[0.04]"
            />
            <div className="relative z-10 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <div className="text-xs font-semibold text-slate-500">Total Role Outlet</div>
                <div className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-slate-900">
                  {formatNumber(roles.length)} role
                </div>
              </div>
            </div>
          </div>
        </MotionCard>

        <MotionCard index={1}>
          <div
            className={`dash-card-interactive relative min-h-[84px] overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
          >
            <CardWatermark
              variant="users"
              className="dash-watermark pointer-events-none absolute top-1/2 right-2 h-16 w-16 -translate-y-1/2 select-none text-slate-900 opacity-[0.04]"
            />
            <div className="relative z-10 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <div className="text-xs font-semibold text-slate-500">Karyawan Terdaftar</div>
                <div className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-blue-600">
                  {formatNumber(totalEmployees)} orang
                </div>
              </div>
            </div>
          </div>
        </MotionCard>

        <MotionCard index={2}>
          <div
            className={`dash-card-interactive relative min-h-[84px] overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
          >
            <CardWatermark
              variant="crown"
              className="dash-watermark pointer-events-none absolute top-1/2 right-2 h-16 w-16 -translate-y-1/2 select-none text-slate-900 opacity-[0.04]"
            />
            <div className="relative z-10 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <BadgeCheck className="h-5 w-5" />
              </span>
              <div>
                <div className="text-xs font-semibold text-slate-500">Pengaturan Role</div>
                <div className="mt-0.5 font-heading text-base font-extrabold text-slate-900">
                  Di aplikasi mobile
                </div>
              </div>
            </div>
          </div>
        </MotionCard>
      </section>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama role atau modul..."
            className="w-full rounded-xl border border-slate-200/90 bg-white h-10 pl-8 pr-3 text-xs font-medium text-slate-900 shadow-2xs outline-none focus:border-brand"
          />
        </div>
        <span className="text-xs font-semibold text-slate-400">
          {formatNumber(filteredRoles.length)} dari {formatNumber(roles.length)} role ditampilkan
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
        >
          {error}
        </div>
      )}

      {firstLoad ? (
        <AnalyticsSkeleton cards={0} withTable />
      ) : filteredRoles.length === 0 ? (
        <div
          className={`rounded-2xl border border-slate-200/85 bg-white p-10 text-center ${CARD_SHADOW_CLS}`}
        >
          <ShieldCheck className="mx-auto h-9 w-9 text-slate-300" />
          <div className="mt-2 font-heading text-sm font-extrabold text-slate-800">
            {roles.length === 0 ? "Belum ada role terdaftar" : "Role tidak ditemukan"}
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {roles.length === 0
              ? "Role yang dibuat owner di aplikasi mobile akan tampil di sini."
              : "Coba ubah kata kunci pencarian Anda."}
          </p>
        </div>
      ) : (
        <MotionSection>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {filteredRoles.map((role) => {
              const activeMods = UI_MODULES.filter((m) => (role.uiPermissions[m]?.length ?? 0) > 0);
              const totalActions = activeMods.reduce(
                (sum, m) => sum + (role.uiPermissions[m]?.length ?? 0),
                0,
              );
              const assignedCount =
                empCountByRole[role.id] ?? empCountByRole[role.nama.toLowerCase()] ?? 0;

              return (
                <article
                  key={role.id}
                  className={`dash-card-interactive relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4.5 text-xs ${CARD_SHADOW_CLS}`}
                >
                  <CardWatermark
                    variant="layers"
                    className="dash-watermark pointer-events-none absolute top-1/2 right-2 h-16 w-16 -translate-y-1/2 select-none text-slate-900 opacity-[0.035]"
                  />

                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                          <ShieldCheck className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <h2 className="truncate font-heading text-sm font-extrabold text-slate-900">
                            {role.nama}
                          </h2>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                            <span>{activeMods.length} modul</span>
                            <span>·</span>
                            <span>{totalActions} izin</span>
                            {assignedCount > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-blue-600">{assignedCount} karyawan</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openDetail(role)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:border-brand/40 hover:text-brand"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Detail</span>
                        </button>
                      </div>
                    </div>

                    <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                      {activeMods.length === 0 ? (
                        <span className="text-[11px] font-medium text-slate-400">
                          Belum ada izin modul yang diaktifkan.
                        </span>
                      ) : (
                        activeMods.map((mod) => {
                          const acts = role.uiPermissions[mod] ?? [];
                          const isAll = acts.includes("all");
                          return (
                            <span
                              key={mod}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                isAll
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              <span>{MODULE_META[mod]?.label ?? mod}</span>
                              <span className="text-[10px] opacity-75">
                                {isAll ? "· Penuh" : `(${acts.length})`}
                              </span>
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </MotionSection>
      )}

      {/* Modal Detail Role */}
      <AnimatePresence>
        {detail && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
            onClick={() => setDetail(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-heading text-base font-extrabold text-slate-900">
                      Detail Hak Akses · {detail.nama}
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500">
                      {detailActionCount} izin aktif di {Object.keys(detailPerms).length} modul
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetail(null)}
                  aria-label="Tutup modal"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="dash-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {/* 10 Modul Accordions */}
                <div className="space-y-2">
                  {UI_MODULES.map((mod) => {
                    const meta = MODULE_META[mod];
                    const Icon = meta.icon;
                    const acts = availableActions(mod);
                    const picked = detailPerms[mod] ?? [];
                    const isAll = picked.includes("all");
                    const isExpanded = expandedModule === mod;

                    return (
                      <div
                        key={mod}
                        className="overflow-hidden rounded-xl border border-slate-200/85 bg-white"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedModule(isExpanded ? "" : mod)}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-slate-50/70"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.badgeCls}`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="font-heading text-xs font-extrabold text-slate-900">
                                {meta.label}
                              </div>
                              <div className="truncate text-[10.5px] font-medium text-slate-500">
                                {meta.desc}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {picked.length > 0 && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                                  isAll
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-brand/10 text-brand"
                                }`}
                              >
                                {isAll ? "Penuh" : `${picked.length} izin`}
                              </span>
                            )}
                            <ChevronDown
                              className={`h-4 w-4 text-slate-400 transition-transform ${
                                isExpanded ? "rotate-180 text-brand" : ""
                              }`}
                            />
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="border-t border-slate-100 bg-slate-50/50 px-3.5 py-3">
                            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                              {acts.map((act) => {
                                const checked = isAll || picked.includes(act);
                                const isDirectAll = act === "all" && isAll;
                                const isImplicitByAll = act !== "all" && isAll;
                                return (
                                  <div
                                    key={act}
                                    className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                                      isDirectAll
                                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                        : checked
                                          ? "border-brand/35 bg-[#fef0f0] text-brand"
                                          : "border-slate-200/80 bg-white text-slate-400"
                                    } ${isImplicitByAll ? "opacity-75" : ""}`}
                                  >
                                    <span
                                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                        isDirectAll
                                          ? "border-emerald-600 bg-emerald-600 text-white"
                                          : checked
                                            ? "border-brand bg-brand text-white"
                                            : "border-slate-300 bg-white"
                                      }`}
                                    >
                                      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                                    </span>
                                    <span className="truncate">{actionLabel(act, mod)}</span>
                                    <span className="sr-only">{checked ? "diizinkan" : "tidak diizinkan"}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setDetail(null)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
