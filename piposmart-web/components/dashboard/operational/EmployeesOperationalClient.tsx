"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
} from "lucide-react";

import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import {
  MotionCard,
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import {
  dashFetch,
  extractList,
  formatDateID,
  formatNumber,
  pickString,
} from "@/lib/dashboard/client";
import { parsePermissions } from "@/lib/dashboard/permissions";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

type EmployeeRow = {
  id: string;
  nama: string;
  email: string;
  nohp: string;
  type: string;
  roleNama: string;
  allOutletAccess: boolean;
  activeUntil: string;
  status: number;
};

type RoleRow = {
  id: string;
  nama: string;
  modules: { name: string; actions: string[] }[];
};

const MODULE_LABELS: Record<string, string> = {
  all: "Akses Penuh (*)",
  transaksi: "Transaksi",
  pelanggan: "Pelanggan",
  pengeluaran: "Pengeluaran",
  laporan: "Laporan",
  layanan: "Layanan",
  item: "Item Satuan",
  parfum: "Parfum",
  diskon: "Diskon",
  inventory: "Stok Bahan",
  pegawai: "Karyawan",
  membership: "Berlangganan",
};

export default function EmployeesOperationalClient() {
  const [tab, setTab] = useState<"employees" | "roles">("employees");
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [empRes, roleRes] = await Promise.all([
          dashFetch<unknown>("employees"),
          dashFetch<unknown>("roles").catch(() => null),
        ]);
        if (!alive) return;

        setEmployees(
          extractList<Record<string, unknown>>(empRes).map((e, i) => {
            const roleObj = (e.role ?? {}) as Record<string, unknown>;
            return {
              id: pickString(e, ["id", "pg_id"], `emp-${i}`),
              nama: pickString(e, ["nama", "pg_nama", "name"], `Karyawan ${i + 1}`),
              email: pickString(e, ["email", "pg_email"], "—"),
              nohp: pickString(e, ["nohp", "no_hp", "pg_nohp", "phone"], "—"),
              type: pickString(e, ["type", "pg_type"], "base").toLowerCase(),
              roleNama:
                pickString(roleObj, ["nama", "rl_nama"], "") ||
                pickString(e, ["role_nama", "role_id"], "Pegawai"),
              allOutletAccess: Boolean(e.all_outlet_access),
              activeUntil: pickString(e, ["active_until", "pg_active_until"], ""),
              status:
                typeof e.status === "number"
                  ? e.status
                  : typeof e.pg_status === "number"
                    ? e.pg_status
                    : 1,
            };
          }),
        );

        setRoles(
          extractList<Record<string, unknown>>(roleRes).map((r, i) => {
            const permMap = parsePermissions(r.permission ?? r.rl_permission);
            const modules = Object.entries(permMap)
              .filter(([, acts]) => acts.length > 0)
              .map(([name, actions]) => ({ name, actions }));
            return {
              id: pickString(r, ["id", "rl_id"], `role-${i}`),
              nama: pickString(r, ["nama", "rl_nama", "name"], `Role ${i + 1}`),
              modules,
            };
          }),
        );
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Gagal memuat data karyawan & role.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [nonce]);

  const stats = useMemo(() => {
    const aktif = employees.filter((e) => e.status === 1).length;
    const addon = employees.filter((e) => e.type === "addon").length;
    const base = employees.length - addon;
    return { aktif, addon, base };
  }, [employees]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Karyawan &amp; Hak Akses Role
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Daftar akun karyawan outlet (Base gratis &amp; Add-on berbayar) serta modul izin setiap
            role.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          aria-label="Muat ulang"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* KPI */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <MotionCard index={0}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <UserCheck className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Karyawan Aktif</div>
            <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-emerald-600">
              {formatNumber(stats.aktif)} orang
            </div>
          </div>
        </MotionCard>
        <MotionCard index={1}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Akun Base (Gratis)</div>
            <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-slate-900">
              {formatNumber(stats.base)} akun
            </div>
          </div>
        </MotionCard>
        <MotionCard index={2}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <UserCog className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Akun Add-on</div>
            <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-amber-600">
              {formatNumber(stats.addon)} akun
            </div>
          </div>
        </MotionCard>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <SlidingSegmentedControl
          layoutId="emp-op-tab"
          variant="white"
          options={[
            { id: "employees", label: `Daftar Karyawan (${employees.length})` },
            { id: "roles", label: `Role & Hak Akses (${roles.length})` },
          ]}
          value={tab}
          onChange={setTab}
        />
        <Link
          href="/dashboard/hak-akses"
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand/30 bg-[#fef0f0] h-9 px-3 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Kelola Hak Akses</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={0} withTable />
      ) : tab === "employees" ? (
        <MotionSection>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {employees.length === 0 ? (
              <div className={`col-span-full rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500 ${CARD_SHADOW_CLS}`}>
                Belum ada karyawan terdaftar di outlet ini.
              </div>
            ) : (
              employees.map((e) => (
                <article
                  key={e.id}
                  className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 text-xs ${CARD_SHADOW_CLS}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 font-heading text-sm font-extrabold text-brand">
                        {e.nama.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <div className="font-heading text-sm font-extrabold text-slate-900">
                          {e.nama}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-700">
                            {e.roleNama}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase ${
                              e.type === "addon"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            {e.type === "addon" ? "Add-on" : "Base"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                        e.status === 1
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {e.status === 1 ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>

                  <div className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3 text-slate-600">
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      <span className="truncate font-medium">{e.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-medium">{e.nohp}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-medium text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        {e.allOutletAccess ? "Akses semua cabang" : "Cabang ini saja"}
                      </span>
                      {e.type === "addon" && e.activeUntil && (
                        <span className="text-amber-700">
                          Aktif s/d {formatDateID(e.activeUntil)}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </MotionSection>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {roles.map((role) => (
            <article
              key={role.id}
              className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 text-xs ${CARD_SHADOW_CLS}`}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <ShieldCheck className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="font-heading text-sm font-extrabold text-slate-900">
                    {role.nama}
                  </h2>
                  <div className="font-mono text-[10.5px] text-slate-400">{role.id}</div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                {role.modules.length === 0 ? (
                  <span className="text-[11px] font-medium text-slate-400">
                    Mengikuti hak akses default aplikasi mobile.
                  </span>
                ) : (
                  role.modules.map((m) => (
                    <span
                      key={m.name}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      {MODULE_LABELS[m.name] ?? m.name}
                      <span className="ml-1 text-[10px] text-slate-400">({m.actions.length})</span>
                    </span>
                  ))
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
