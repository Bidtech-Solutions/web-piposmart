import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    default: "Dashboard Piposmart Pro",
    template: "%s | Dashboard Piposmart Pro",
  },
  robots: { index: false, follow: false },
};

export default function DashboardRootLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-[#f5f7fb] text-slate-900">{children}</div>;
}
