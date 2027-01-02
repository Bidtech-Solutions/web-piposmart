"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";

import { useDashboard } from "@/components/dashboard/DashboardContext";
import { takeLoginSuccess } from "@/lib/dashboard/login-toast";

const SHOW_MS = 5000;

/** Toast sambutan, muncul sekali setelah login berhasil. Berhenti menghitung saat disorot kursor. */
export default function LoginToast() {
  const { user, activeOutlet } = useDashboard();
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (takeLoginSuccess()) setOpen(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, []);

  const name = user.name?.trim() || "Juragan";
  const outlet = activeOutlet?.name?.trim();

  return (
    <MotionConfig reducedMotion="user">
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-[84px] z-[80] flex justify-center sm:left-auto sm:right-6 sm:justify-end"
      >
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97, transition: { duration: 0.18 } }}
              transition={{ type: "spring", stiffness: 380, damping: 26 }}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              className="pointer-events-auto relative flex w-full max-w-[380px] items-center gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white py-3 pl-3 pr-10 shadow-xl shadow-slate-900/15"
            >
              <div className="relative shrink-0">
                <motion.div
                  initial={{ rotate: -14 }}
                  animate={{ rotate: [-14, 10, -6, 0] }}
                  transition={{ duration: 0.8, delay: 0.15 }}
                >
                  <Image
                    src="/images/mascot_robot.png"
                    alt=""
                    width={56}
                    height={56}
                    className="h-14 w-14 object-contain"
                  />
                </motion.div>
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18, delay: 0.35 }}
                  className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white"
                >
                  <Check className="h-3 w-3" strokeWidth={3.5} />
                </motion.span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-emerald-600">Login berhasil</p>
                <p className="truncate font-heading text-base font-extrabold leading-snug text-slate-900">
                  Halo, {name}!
                </p>
                <p className="truncate text-xs font-medium text-slate-500">
                  {outlet ? `Anda masuk ke ${outlet}` : "Selamat datang di Piposmart Pro"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup notifikasi"
                className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>

              <span
                aria-hidden="true"
                onAnimationEnd={() => setOpen(false)}
                className="login-toast-timer absolute inset-x-0 bottom-0 h-[3px] origin-left bg-emerald-500"
                style={{
                  animationDuration: `${SHOW_MS}ms`,
                  animationPlayState: paused ? "paused" : "running",
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
