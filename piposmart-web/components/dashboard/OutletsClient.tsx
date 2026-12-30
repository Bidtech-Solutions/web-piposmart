"use client";

import { useState } from "react";
import { Building2, CheckCircle2, MapPin, Phone } from "lucide-react";

import { useDashboard } from "@/components/dashboard/DashboardContext";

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

  return (
    <div className="space-y-5">
      <header className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <h1 className="border-l-[3.5px] border-brand pl-3 font-heading text-xl font-bold text-slate-900">
            Manajemen Outlet
          </h1>
          <span className="rounded-full bg-[#fdecec] px-2.5 py-0.5 text-[11px] font-bold text-brand">
            {outlets.length} cabang
          </span>
        </div>
        <p className="mt-1 pl-4 text-xs text-slate-500">
          Pilih cabang aktif untuk melihat laporan keuangan, status pesanan, dan data operasional cabang tersebut.
        </p>
      </header>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {outlets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center text-sm text-slate-500">
          Belum ada outlet yang terhubung ke akun Anda.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {outlets.map((o) => {
            const isCurrent = o.id === activeOutlet?.id;
            return (
              <article
                key={o.id}
                className={`flex flex-col rounded-2xl border p-5 shadow-2xs transition ${
                  isCurrent ? "border-brand bg-[#fff8f8] ring-1 ring-brand/25" : "border-slate-200/80 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fdecec] text-brand">
                      <Building2 className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-bold text-slate-900">{o.name}</h2>
                      <div className="text-[11px] font-mono text-slate-400">{o.id}</div>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      Aktif
                    </span>
                  )}
                </div>

                <div className="mt-4 flex-1 space-y-1.5 text-xs text-slate-600">
                  {(o.address || o.city) && (
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{[o.address, o.district, o.city, o.province].filter(Boolean).join(", ")}</span>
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
                    <div className="text-center text-xs font-semibold text-brand">Sedang Dipantau</div>
                  ) : (
                    <button
                      type="button"
                      disabled={switchingOutlet}
                      onClick={() => void handleSwitch(o.id)}
                      className="w-full cursor-pointer rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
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
