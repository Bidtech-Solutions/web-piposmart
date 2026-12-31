"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MapPin,
  MessageCircle,
  Phone,
  Receipt,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";

import CustomerAvatar from "@/components/dashboard/CustomerAvatar";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import { MotionCard, MotionSection } from "@/components/dashboard/DashboardMotion";
import {
  dashFetch,
  extractList,
  formatDateID,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
} from "@/lib/dashboard/client";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

type CustomerItem = {
  id: string;
  kode: string;
  nama: string;
  noHp: string;
  alamat: string;
  jenisKelamin: string;
  createdAt: string;
  status: number;
};

type DrawerDetail = {
  customer: CustomerItem;
  loading: boolean;
  totalTransaksi: number;
  totalNilai: number;
  saldoRupiah: number;
  saldoKg: number;
};

function normalizeCustomer(r: Record<string, unknown>, idx: number): CustomerItem {
  return {
    id: pickString(r, ["id", "pl_id"], `cust-${idx}`),
    kode: pickString(r, ["kode", "pl_kode"], ""),
    nama: pickString(r, ["nama", "pl_nama", "name"], "Tanpa Nama"),
    noHp: pickString(r, ["no_hp", "pl_nohp", "phone"], ""),
    alamat: pickString(r, ["alamat", "pl_alamat", "address"], ""),
    jenisKelamin: pickString(r, ["jenis_kelamin", "pl_jenis_kelamin", "gender"], ""),
    createdAt: pickString(r, ["created_at", "pl_created", "pl_created_at"], ""),
    status: typeof r.status === "number" ? r.status : typeof r.pl_status === "number" ? r.pl_status : 1,
  };
}

function waLink(nama: string, noHp: string): string {
  const digits = noHp.replace(/\D/g, "");
  if (!digits) return "";
  const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${phone}?text=${encodeURIComponent(`Halo ${nama}, terima kasih telah menjadi pelanggan setia kami.`)}`;
}

function genderGroup(raw: string): "L" | "P" | "" {
  const s = raw.trim().toLowerCase();
  if (s === "p" || s.includes("perempuan") || s.includes("wanita")) return "P";
  if (s === "l" || s.includes("laki") || s.includes("pria")) return "L";
  return "";
}

export default function CustomersOperationalClient() {
  const [rows, setRows] = useState<CustomerItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);
  const [drawer, setDrawer] = useState<DrawerDetail | null>(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await dashFetch<unknown>("pelanggan?page=1&limit=200");
        if (alive) {
          setRows(extractList<Record<string, unknown>>(res).map((r, i) => normalizeCustomer(r, i)));
        }
      } catch (err) {
        if (alive) {
          setRows([]);
          setError(err instanceof Error ? err.message : "Gagal memuat daftar pelanggan.");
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

  const openDetail = useCallback(async (customer: CustomerItem) => {
    setDrawer({
      customer,
      loading: true,
      totalTransaksi: 0,
      totalNilai: 0,
      saldoRupiah: 0,
      saldoKg: 0,
    });
    const [sumRes, depRes] = await Promise.all([
      dashFetch<Record<string, unknown>>(`pelanggan/${encodeURIComponent(customer.id)}/ringkasan`).catch(() => null),
      dashFetch<Record<string, unknown>>(`pelanggan/${encodeURIComponent(customer.id)}/deposit`).catch(() => null),
    ]);
    setDrawer({
      customer,
      loading: false,
      totalTransaksi: pickNumber(sumRes, ["total_transaksi", "total_order", "jumlah_transaksi"]),
      totalNilai: pickNumber(sumRes, ["total_nominal", "total_belanja", "total_nilai", "total"]),
      saldoRupiah: pickNumber(depRes, ["balance_rupiah", "rupiah", "saldo_rupiah", "balance"]),
      saldoKg: pickNumber(depRes, ["balance_kg", "kg", "saldo_kg"]),
    });
  }, []);

  const stats = useMemo(() => {
    const male = rows.filter((r) => genderGroup(r.jenisKelamin) === "L").length;
    const female = rows.filter((r) => genderGroup(r.jenisKelamin) === "P").length;
    return { total: rows.length, male, female };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.nama.toLowerCase().includes(q) ||
        r.noHp.toLowerCase().includes(q) ||
        r.kode.toLowerCase().includes(q) ||
        r.alamat.toLowerCase().includes(q),
    );
  }, [rows, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Data Pelanggan
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Database pelanggan outlet beserta kontak WhatsApp, ringkasan transaksi, dan saldo deposit.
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

      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <MotionCard index={0}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Total Pelanggan</div>
            <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-slate-900">
              {formatNumber(stats.total)}
            </div>
          </div>
        </MotionCard>
        <MotionCard index={1}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <UserCheck className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Laki-laki</div>
            <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-emerald-600">
              {formatNumber(stats.male)}
            </div>
          </div>
        </MotionCard>
        <MotionCard index={2}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-brand">
              <UserCheck className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Perempuan</div>
            <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-brand">
              {formatNumber(stats.female)}
            </div>
          </div>
        </MotionCard>
      </section>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={0} withTable />
      ) : (
        <MotionSection delay={0.08}>
          <section className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
              <h2 className="font-heading text-sm font-extrabold text-slate-900">
                Daftar Pelanggan ({formatNumber(filtered.length)})
              </h2>
              <div className="relative min-w-[220px] sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, HP, kode..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 h-9 pl-8 pr-3 text-xs outline-none focus:border-brand focus:bg-white"
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="p-10 text-center text-xs font-medium text-slate-500">
                Belum ada pelanggan yang cocok.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-bold">Pelanggan</th>
                      <th className="px-4 py-3 font-bold">No. HP / WhatsApp</th>
                      <th className="px-4 py-3 font-bold">Gender</th>
                      <th className="px-4 py-3 font-bold">Alamat</th>
                      <th className="px-4 py-3 font-bold">Terdaftar</th>
                      <th className="px-4 py-3 font-bold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((c) => {
                      const wa = waLink(c.nama, c.noHp);
                      return (
                        <tr
                          key={c.id}
                          onClick={() => void openDetail(c)}
                          className="dash-row-hover cursor-pointer"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <CustomerAvatar gender={c.jenisKelamin} className="h-8 w-8" />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900">{c.nama}</div>
                                {c.kode && (
                                  <div className="font-mono text-[10.5px] font-medium text-slate-400">{c.kode}</div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-700">{c.noHp || "—"}</td>
                          <td className="px-4 py-3 text-slate-600">{c.jenisKelamin || "—"}</td>
                          <td className="max-w-[220px] truncate px-4 py-3 text-slate-500">
                            {c.alamat || "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {c.createdAt ? formatDateID(c.createdAt) : "—"}
                          </td>
                          <td
                            className="px-4 py-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              {wa && (
                                <a
                                  href={wa}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#25D366]/15 px-2.5 py-1 text-[11px] font-bold text-[#15803d] hover:bg-[#25D366]/25"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  WA
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => void openDetail(c)}
                                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-brand/40 hover:text-brand"
                              >
                                Detail
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </MotionSection>
      )}

      {/* Drawer Detail Pelanggan */}
      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true">
            <motion.button
              type="button"
              aria-label="Tutup detail pelanggan"
              onClick={() => setDrawer(null)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 cursor-pointer bg-slate-900/40 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div className="min-w-0">
                  <h3 className="truncate font-heading text-base font-extrabold text-slate-900">
                    {drawer.customer.nama}
                  </h3>
                  <p className="font-mono text-[11px] text-slate-500">
                    {drawer.customer.kode || drawer.customer.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawer(null)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="dash-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
                <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-semibold">{drawer.customer.noHp || "—"}</span>
                  </div>
                  <div className="flex items-start gap-2 text-slate-700">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{drawer.customer.alamat || "Alamat belum diisi"}</span>
                  </div>
                </div>

                {drawer.loading ? (
                  <div className="py-8 text-center font-medium text-slate-400">
                    Memuat ringkasan &amp; saldo deposit...
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Receipt className="h-3.5 w-3.5 text-blue-600" />
                        <span>Total Transaksi</span>
                      </div>
                      <div className="mt-1 font-heading text-lg font-extrabold tabular-nums text-slate-900">
                        {formatNumber(drawer.totalTransaksi)} nota
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Total Belanja</span>
                      </div>
                      <div className="mt-1 font-heading text-lg font-extrabold tabular-nums text-emerald-600">
                        {formatRp(drawer.totalNilai)}
                      </div>
                    </div>

                    <div className="col-span-2 rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5">
                      <div className="flex items-center gap-1.5 font-bold text-amber-800">
                        <Wallet className="h-4 w-4" />
                        <span>Saldo Deposit Pelanggan</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[11px] text-amber-700">Deposit Rupiah</div>
                          <div className="font-heading text-lg font-extrabold tabular-nums text-slate-900">
                            {formatRp(drawer.saldoRupiah)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px] text-amber-700">Deposit Satuan</div>
                          <div className="font-heading text-lg font-extrabold tabular-nums text-slate-900">
                            {formatNumber(drawer.saldoKg)} Kg
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
