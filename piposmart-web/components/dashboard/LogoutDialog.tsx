"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import type { ReactNode } from "react";
import { Loader2, LogOut } from "lucide-react";

/** Konfirmasi keluar dengan maskot Pipo. Dirender di dalam `.dash-canvas` agar ikut mode gelap. */
export default function LogoutDialog({
  open,
  busy,
  name,
  role,
  avatar,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  busy: boolean;
  name: string;
  role: string;
  avatar: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-dialog-title"
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
        >
          <motion.button
            type="button"
            aria-label="Tutup konfirmasi keluar"
            disabled={busy}
            onClick={onCancel}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 cursor-pointer bg-slate-900/50 backdrop-blur-[3px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-[400px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15"
          >
            <div className="relative h-40 overflow-hidden bg-[linear-gradient(150deg,#a50d1d_0%,#d91218_50%,#f0413f_100%)]">
              <span className="absolute -left-8 -top-10 h-32 w-32 rounded-full bg-white/10" />
              <span className="absolute -bottom-14 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-white/10" />
              <span className="absolute right-8 top-6 h-5 w-5 rounded-full border border-white/35" />
              <span className="absolute right-16 top-14 h-2.5 w-2.5 rounded-full border border-white/35" />
              <span className="absolute left-14 top-16 h-3.5 w-3.5 rounded-full border border-white/35" />
              <motion.div
                initial={{ y: 90, rotate: 0 }}
                animate={{ y: 0, rotate: [0, -5, 4, -3, 0] }}
                transition={{
                  y: { type: "spring", stiffness: 260, damping: 20, delay: 0.08 },
                  rotate: { duration: 1.1, delay: 0.3 },
                }}
                style={{ originY: 1 }}
                className="absolute inset-x-0 top-4 flex justify-center"
              >
                <Image
                  src="/assets/dashboard/login/pipo-hero.webp"
                  alt=""
                  width={452}
                  height={691}
                  priority
                  unoptimized
                  className="h-52 w-auto select-none"
                />
              </motion.div>
            </div>

            <div className="p-6">
              <h2 id="logout-dialog-title" className="text-center font-heading text-xl font-extrabold text-slate-900">
                {busy ? "Sampai jumpa lagi!" : "Yakin ingin keluar?"}
              </h2>
              <p className="mt-1.5 text-center text-[13px] leading-relaxed font-medium text-slate-500">
                Data outlet tetap aman. Masuk lagi kapan saja untuk melihat laporannya.
              </p>

              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                {avatar}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-bold text-slate-900">{name}</div>
                  <div className="text-[11.5px] font-medium text-slate-500">{role}</div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  autoFocus
                  disabled={busy}
                  onClick={onCancel}
                  className="min-h-11 cursor-pointer rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-bold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60"
                >
                  Tetap di sini
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onConfirm}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 text-[13px] font-bold text-white transition hover:bg-brand-dark active:scale-[0.98] disabled:opacity-80"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                  {busy ? "Keluar..." : "Ya, keluar"}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
