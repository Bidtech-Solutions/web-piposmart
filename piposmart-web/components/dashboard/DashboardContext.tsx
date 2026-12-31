"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";

import type { AccountStatus, DashboardUser, normalizeOutlet } from "@/lib/dashboard/permissions";

export type NormalizedOutlet = ReturnType<typeof normalizeOutlet>;

type DashboardContextValue = {
  user: DashboardUser;
  outlets: NormalizedOutlet[];
  activeOutlet: NormalizedOutlet | null;
  accountStatus: AccountStatus | null;
  apiEnv: "prod" | "dev";
  switchingOutlet: boolean;
  switchOutlet: (outletId: string) => Promise<void>;
  logout: () => Promise<void>;
};

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({
  user,
  outlets,
  activeOutlet,
  accountStatus = null,
  apiEnv = "prod",
  children,
}: {
  user: DashboardUser;
  outlets: NormalizedOutlet[];
  activeOutlet: NormalizedOutlet | null;
  accountStatus?: AccountStatus | null;
  apiEnv?: "prod" | "dev";
  children: ReactNode;
}) {
  const router = useRouter();
  const [switchingOutlet, setSwitchingOutlet] = useState(false);

  async function switchOutlet(outletId: string) {
    if (!outletId || outletId === activeOutlet?.id) return;
    setSwitchingOutlet(true);
    try {
      const res = await fetch("/dashboard/api/auth/switch-outlet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outlet_id: outletId }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message || "Gagal berpindah outlet");
      }
      router.refresh();
      window.location.reload();
    } finally {
      setSwitchingOutlet(false);
    }
  }

  async function logout() {
    try {
      await fetch("/dashboard/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/dashboard/login");
      router.refresh();
    }
  }

  return (
    <DashboardContext.Provider
      value={{ user, outlets, activeOutlet, accountStatus, apiEnv, switchingOutlet, switchOutlet, logout }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used inside DashboardProvider");
  return ctx;
}
