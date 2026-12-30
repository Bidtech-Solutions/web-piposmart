import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getDashboardAuthContext } from "@/lib/dashboard/api";

export const dynamic = "force-dynamic";

export default async function DashboardAuthLayout({ children }: { children: ReactNode }) {
  const ctx = await getDashboardAuthContext();
  if (ctx) {
    redirect("/dashboard");
  }
  return <>{children}</>;
}
