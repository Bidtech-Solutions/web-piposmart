import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import AccessGuard from "@/components/dashboard/AccessGuard";
import { DashboardProvider } from "@/components/dashboard/DashboardContext";
import DashboardShell from "@/components/dashboard/DashboardShell";
import IdleTimeout from "@/components/dashboard/IdleTimeout";
import LoginToast from "@/components/dashboard/LoginToast";
import { getDashboardAuthContext } from "@/lib/dashboard/api";
import { DASH_PATH_HEADER, idleLogoutUrl } from "@/lib/dashboard/idle";
import { isSessionIdle, readStoredSession } from "@/lib/dashboard/session";

export const dynamic = "force-dynamic";

export default async function DashboardAppLayout({ children }: { children: ReactNode }) {
  const ctx = await getDashboardAuthContext();
  if (!ctx) {
    if ((await readStoredSession()) && (await isSessionIdle())) {
      redirect(idleLogoutUrl((await headers()).get(DASH_PATH_HEADER)));
    }
    redirect("/dashboard/login");
  }

  return (
    <DashboardProvider
      user={ctx.user}
      outlets={ctx.outlets}
      activeOutlet={ctx.activeOutlet}
      accountStatus={ctx.accountStatus}
      apiEnv={ctx.apiEnv}
    >
      <DashboardShell>
        <AccessGuard>{children}</AccessGuard>
        <IdleTimeout />
        <LoginToast />
      </DashboardShell>
    </DashboardProvider>
  );
}
