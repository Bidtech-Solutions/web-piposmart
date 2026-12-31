"use client";

import { useState } from "react";
import { Building2, CheckCircle2, MapPin, Phone, Store } from "lucide-react";

import { useDashboard } from "@/components/dashboard/DashboardContext";
import { MotionCard } from "@/components/dashboard/DashboardMotion";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

export default function OutletsClient() {
  const { outlets, activeOutlet, switchingOutlet, switchOutlet } = useDashboard();
  const [error, setError] = useState("");

  async function handleSwitch(outletId: string) {
    setError("");
    try {
      await switchOutlet(outletId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal berpindah outlet.");
    }
  }

  const activeCount = outlets.filter((o) => o.status !== 0).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
          Daftar Outlet
        </h1>
        <p className="text-xs font-medium text-slate-500">
          Pilih cabang aktif untuk memantau laporan keuangan, transaksi, dan operasional cabang
          tersebut.
        </p>
      </div>

      {/* Ringkasan Cabang */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <MotionCard index={0} className="lg:col-span-5">
          <div
            className={`relative h-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#be123c] via-[#d91c2b] to-[#b91c1c] p-5.5 text-white ${CARD_SHADOW_CLS}`}
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-white/90">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                  <Store className="h-3.5 w-3.5" />
                </span>
                <span>Cabang Sedang Dipantau</span>
              </div>
              <div className="mt-3 truncate font-heading text-2xl font-extrabold tracking-tight">
                {activeOutlet?.name ?? outlets[0]?.name ?? "Belum Ada Outlet"}
              </div>
              {activeOutlet?.city && (
                <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-white/85">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{activeOutlet.city}</span>
                </div>
              )}
            </div>
          </div>
        </MotionCard>

        <div className="grid grid-cols-2 gap-3.5 lg:col-span-7">
          <MotionCard index={1}>
            <div
              className={`dash-card-interactive flex h-full flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Building2 className="h-4.5 w-4.5" />
              </span>
              <div className="mt-3">
                <div className="text-xs font-semibold text-slate-500">Total Cabang</div>
                <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-slate-900">
                  {outlets.length} cabang
                </div>
              </div>
            </div>
          </MotionCard>

          <MotionCard index={2}>
            <div
              className={`dash-card-interactive flex h-full flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </span>
              <div className="mt-3">
                <div className="text-xs font-semibold text-slate-500">Cabang Aktif</div>
                <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-emerald-600">
                  {activeCount} aktif
                </div>
              </div>
            </div>
          </MotionCard>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {outlets.length === 0 ? (
        <div
          className={`rounded-2xl border border-slate-200/85 bg-white p-12 text-center text-xs font-medium text-slate-500 ${CARD_SHADOW_CLS}`}
        >
          Belum ada outlet yang terhubung ke akun Anda.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {outlets.map((o) => {
            const isCurrent = o.id === activeOutlet?.id;
            const fullAddress = [o.address, o.district, o.city, o.province].filter(Boolean).join(", ");
            return (
              <article
                key={o.id}
                className={`dash-card-interactive flex flex-col rounded-2xl border p-5 transition ${CARD_SHADOW_CLS} ${
                  isCurrent
                    ? "border-brand/50 bg-[#fff8f8] ring-2 ring-brand/15"
                    : "border-slate-200/85 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isCurrent ? "bg-brand text-white" : "bg-rose-50 text-brand"
                      }`}
                    >
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-heading text-sm font-extrabold text-slate-900">
                        {o.name}
                      </h2>
                      <div className="font-mono text-[11px] font-medium text-slate-400">{o.id}</div>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      Aktif
                    </span>
                  )}
                </div>

                <div className="mt-4 flex-1 space-y-2 text-xs font-medium text-slate-600">
                  {fullAddress && (
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{fullAddress}</span>
                    </div>
                  )}
                  {o.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{o.phone}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  {isCurrent ? (
                    <div className="text-center text-xs font-extrabold text-brand">
                      Sedang Dipantau
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={switchingOutlet}
                      onClick={() => void handleSwitch(o.id)}
                      className="w-full cursor-pointer rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
                    >
                      {switchingOutlet ? "Memindahkan..." : "Pindah ke Outlet Ini"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
