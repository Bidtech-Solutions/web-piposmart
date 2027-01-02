"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { Building2, CalendarCheck, Crown, type LucideIcon } from "lucide-react";

import { dashFetch, formatDateID } from "@/lib/dashboard/client";

export type PlanActivation = {
  planName: string;
  outletName: string;
  months: number | null;
  until: string | null;
};

/** Baca status terbaru supaya tanggal berakhir di kartu sesuai server. */
export async function loadPlanActivation(
  outletId: string,
  outletName: string,
  bought: { planName: string; months: number | null },
): Promise<PlanActivation> {
  const res = await dashFetch<{ access?: { plan_nama?: string; expires_at?: string | null } }>(
    `subscriptions/status?outlet_id=${encodeURIComponent(outletId)}`,
  ).catch(() => null);
  return {
    planName: bought.planName || res?.access?.plan_nama || "",
    months: bought.months,
    outletName,
    until: res?.access?.expires_at ?? null,
  };
}

const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 7) % 10) / 14,
  turn: i % 2 ? 320 : -260,
  size: 6 + (i % 3) * 2,
  color: ["#ffffff", "#ffc9cd", "#ffd75e", "#ff8a90"][i % 4],
}));

/** Layar sukses setelah paket aktif, mengikuti membership_success.dart di aplikasi mobile. */
export default function PlanActiveDialog({
  activation,
  onClose,
}: {
  activation: PlanActivation | null;
  onClose: () => void;
}) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  const open = activation !== null;
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      closeRef.current();
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  const plan = activation?.planName ? `Paket ${activation.planName}` : "Paket";
  const rows: { icon: LucideIcon; text: string }[] = activation
    ? [
        ...(activation.outletName ? [{ icon: Building2, text: activation.outletName }] : []),
        { icon: Crown, text: activation.months ? `${plan} · ${activation.months} bulan` : plan },
        ...(activation.until
          ? [{ icon: CalendarCheck, text: `Aktif sampai ${formatDateID(activation.until)}` }]
          : []),
      ]
    : [];

  return (
    <AnimatePresence>
      {activation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-active-title"
          className="fixed inset-0 z-[95] flex items-center justify-center overflow-y-auto p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[3px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 320, damping: 27 }}
            className="relative z-10 my-auto w-full max-w-[420px] overflow-hidden rounded-3xl bg-white shadow-2xl shadow-slate-900/25"
          >
            <div className="plan-active-head absolute inset-x-0 top-0 h-[300px]" aria-hidden="true">
              <span className="plan-active-burst" />
              {CONFETTI.map((c, i) => (
                <span
                  key={i}
                  className="plan-active-confetti"
                  style={{
                    left: `${c.left}%`,
                    width: c.size,
                    height: c.size * 1.5,
                    background: c.color,
                    animationDelay: `${c.delay}s`,
                    ["--turn" as string]: `${c.turn}deg`,
                  }}
                />
              ))}
            </div>

            <div className="relative px-5 pt-7 pb-5">
              <motion.div
                initial={{ y: 40, opacity: 0, scale: 0.85 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 17, delay: 0.1 }}
                className="flex justify-center"
              >
                <Image
                  src="/assets/dashboard/membership/pipo-paket-aktif.webp"
                  alt=""
                  width={604}
                  height={560}
                  priority
                  unoptimized
                  className="h-44 w-auto select-none"
                />
              </motion.div>

              <motion.div
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.18 }}
                className="plan-active-ticket mt-4"
              >
                <div className="plan-active-ticket-top bg-white px-6 pt-6 pb-5 text-center">
                  <h2 id="plan-active-title" className="font-heading text-2xl font-extrabold text-slate-900">
                    {plan} aktif
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-5 font-medium text-slate-600">
                    Semua fitur paket ini sudah dapat digunakan
                    {activation.outletName ? ` di ${activation.outletName}` : ""}.
                  </p>
                </div>
                <ul className="plan-active-ticket-bottom space-y-3 bg-white px-6 pt-5 pb-6">
                  {rows.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-3 text-[13px] font-bold text-slate-900">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-brand">
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <span className="min-w-0 break-words">{text}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>

              <button
                type="button"
                autoFocus
                onClick={onClose}
                className="mt-5 min-h-12 w-full cursor-pointer rounded-xl bg-brand px-4 text-sm font-bold text-white transition hover:bg-brand-dark active:scale-[0.98]"
              >
                Selesai
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
