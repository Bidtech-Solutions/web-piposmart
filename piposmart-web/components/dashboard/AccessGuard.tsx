"use client";

import { Lock } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useDashboard } from "@/components/dashboard/DashboardContext";
import { lockedPage } from "@/lib/dashboard/access";
import { dashFetch, FORBIDDEN_EVENT } from "@/lib/dashboard/client";
import { accessFingerprint, readEmployeeAccess } from "@/lib/dashboard/permissions";

const CHECK_INTERVAL_MS = 60_000;
const MIN_GAP_MS = 5_000;

/**
 * Mengunci halaman sesuai izin role, dan mengambil izin terbaru supaya perubahan
 * dari owner langsung berlaku tanpa karyawan login ulang.
 */
export default function AccessGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useDashboard();
  const isEmployee = user.actorType === "pegawai" && !user.isDemo;
  const current = accessFingerprint(user);

  useEffect(() => {
    if (!isEmployee) return;
    let alive = true;
    let lastCheck = 0;

    async function check() {
      if (document.visibilityState !== "visible" || Date.now() - lastCheck < MIN_GAP_MS) return;
      lastCheck = Date.now();
      try {
        const me = await dashFetch<Record<string, unknown>>("auth/me");
        if (alive && accessFingerprint(readEmployeeAccess(me)) !== current) router.refresh();
      } catch {
        // Izin lama tetap dipakai; API tetap menolak data yang sudah dikunci.
      }
    }

    void check();
    const timer = window.setInterval(() => void check(), CHECK_INTERVAL_MS);
    const onCheck = () => void check();
    document.addEventListener("visibilitychange", onCheck);
    window.addEventListener(FORBIDDEN_EVENT, onCheck);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onCheck);
      window.removeEventListener(FORBIDDEN_EVENT, onCheck);
    };
  }, [current, isEmployee, pathname, router]);

  const locked = lockedPage(user, pathname);
  if (!locked) return <>{children}</>;

  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/85 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-heading text-lg font-extrabold text-slate-900">{locked.label} terkunci</h1>
        <p className="mt-1.5 text-xs leading-relaxed font-medium text-slate-500">
          Akses ini belum diberikan untuk role <strong>{user.roleName || "Karyawan"}</strong>. Minta owner membukanya
          di aplikasi mobile. Setelah dibuka, halaman ini tampil otomatis.
        </p>
      </div>
    </div>
  );
}
