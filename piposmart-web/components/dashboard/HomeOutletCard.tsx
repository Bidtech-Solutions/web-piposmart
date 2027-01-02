"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Building2, Check, ChevronRight, Loader2, Settings2 } from "lucide-react";

import { useDashboard } from "@/components/dashboard/DashboardContext";
import { canOpenOutlets } from "@/lib/dashboard/permissions";

export type HomePlan = {
  status: "ACTIVE" | "TRIAL" | "EXPIRED" | string;
  planCode: string;
  planName: string;
  daysLeft: number;
};

const PLAN_TONE: Record<string, string> = {
  PRO: "bg-[linear-gradient(135deg,#7a5604_0%,#a77d10_55%,#c99a24_100%)]",
  BUSINESS: "bg-[linear-gradient(135deg,#504a3d_0%,#746c5b_55%,#918975_100%)]",
};

function planView(plan: HomePlan) {
  if (plan.status === "EXPIRED") {
    return {
      tone: "bg-[linear-gradient(135deg,#9f1216_0%,#d01014_100%)]",
      label: "Paket berakhir",
      action: "Perpanjang",
    };
  }
  if (plan.status === "TRIAL") {
    return {
      tone: "bg-[linear-gradient(135deg,#075985_0%,#0284c7_100%)]",
      label: "Masa trial",
      action: "Pilih paket",
    };
  }
  return {
    tone: PLAN_TONE[plan.planCode] ?? "bg-[linear-gradient(135deg,#8e3410_0%,#b0531f_100%)]",
    label: `Paket ${plan.planName}`,
    action: "Kelola paket",
  };
}

/** Kartu berbentuk nota: kiri outlet aktif + tombol ganti, kanan sisa paket outlet itu. */
export default function HomeOutletCard({ plan, onOpenPlan }: { plan: HomePlan | null; onOpenPlan: () => void }) {
  const { user, outlets, activeOutlet, switchingOutlet, switchOutlet } = useDashboard();
  const ref = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = activeOutlet ?? outlets[0];
  const view = plan ? planView(plan) : null;
  if (!current && !view) return null;

  return (
    <div className="home-ticket">
      {current && (
        <div ref={ref} className="home-ticket-outlet relative min-w-0">
          <div className={`flex h-[76px] items-center gap-3 bg-white pr-4 pl-3.5 ${view ? "ticket-main" : "rounded-2xl"}`}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
              <Building2 className="h-5.5 w-5.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] leading-4 font-semibold text-slate-500">Outlet aktif</div>
              <div title={current.name} className="line-clamp-2 text-[13px] leading-[17px] font-extrabold break-words text-slate-900">
                {current.name}
              </div>
            </div>
            <button
              type="button"
              disabled={switchingOutlet}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-label="Ganti outlet"
              onClick={() => setOpen((v) => !v)}
              className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition active:scale-95 disabled:cursor-wait disabled:opacity-60 ${
                open ? "bg-brand text-white" : "bg-rose-50 text-brand hover:bg-brand hover:text-white"
              }`}
            >
              {switchingOutlet ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={2.5} />
              )}
              Ganti
            </button>
          </div>

          <AnimatePresence>
            {open && (
              <motion.div
                role="dialog"
                aria-label="Ganti outlet"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full left-0 z-40 mt-2 w-80 max-w-[calc(100vw-4rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/15"
              >
                <div className="px-2.5 pt-1.5 pb-2">
                  <div className="text-[13px] font-extrabold text-slate-900">Ganti outlet</div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {outlets.length > 1 ? "Data di dashboard ikut berganti." : "Akun ini baru punya 1 outlet."}
                  </div>
                </div>
                <div className="dash-scroll max-h-60 space-y-0.5 overflow-y-auto">
                  {outlets.map((o) => {
                    const active = o.id === current.id;
                    const sub = [o.city, o.address].filter(Boolean).join(" • ");
                    return (
                      <button
                        key={o.id}
                        type="button"
                        aria-current={active ? "true" : undefined}
                        onClick={() => {
                          setOpen(false);
                          if (!active) void switchOutlet(o.id);
                        }}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                          active ? "bg-rose-50 text-brand" : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            active ? "bg-brand text-white" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <Building2 className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs leading-tight font-bold">{o.name}</span>
                          {sub && (
                            <span className="mt-0.5 block truncate text-[11px] font-medium text-slate-500">{sub}</span>
                          )}
                        </span>
                        {active && <Check className="h-4 w-4 shrink-0" strokeWidth={2.6} />}
                      </button>
                    );
                  })}
                </div>
                {canOpenOutlets(user) && (
                  <Link
                    href="/dashboard/outlet"
                    className="mt-1.5 flex items-center gap-2 border-t border-slate-100 px-2.5 pt-2.5 pb-1.5 text-xs font-bold text-slate-600 transition hover:text-brand"
                  >
                    <Settings2 className="h-4 w-4" />
                    Lihat daftar outlet
                  </Link>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {plan && view && (
        <button
          type="button"
          onClick={onOpenPlan}
          title="Kelola paket dan saldo"
          className={`home-ticket-plan group flex h-[76px] cursor-pointer flex-col justify-center pr-3 pl-5 text-left text-white transition-[filter] duration-150 hover:brightness-110 ${
            current ? "ticket-stub" : "rounded-2xl"
          } ${view.tone}`}
        >
          <span className="flex w-full items-center justify-between gap-1">
            <span className="truncate text-[11px] leading-4 font-semibold text-white/90">{view.label}</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
          </span>
            {plan.status !== "EXPIRED" && plan.daysLeft > 0 ? (
              <span className="mt-0.5 flex items-baseline gap-1.5 leading-none whitespace-nowrap">
                <span className="text-[26px] font-extrabold tracking-tight tabular-nums">{plan.daysLeft}</span>
                <span className="text-xs font-bold">hari lagi</span>
              </span>
            ) : (
              <span className="block truncate text-sm leading-5 font-extrabold">{view.action}</span>
            )}
        </button>
      )}
    </div>
  );
}
