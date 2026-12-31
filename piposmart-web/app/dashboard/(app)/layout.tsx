import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { DashboardProvider } from "@/components/dashboard/DashboardContext";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { getDashboardAuthContext } from "@/lib/dashboard/api";

export const dynamic = "force-dynamic";

export default async function DashboardAppLayout({ children }: { children: ReactNode }) {
  const ctx = await getDashboardAuthContext();
  if (!ctx) {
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
      <DashboardShell>{children}</DashboardShell>
    </DashboardProvider>
  );
}
