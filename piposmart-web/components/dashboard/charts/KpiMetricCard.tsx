"use client";

import type { ReactNode } from "react";

export type KpiTone = "blue" | "emerald" | "red" | "amber" | "slate";

const TONE_MAP: Record<KpiTone, { iconBg: string; badgeBg: string; borderHover: string }> = {
  blue: {
    iconBg: "bg-blue-50 text-blue-600",
    badgeBg: "bg-blue-50 text-blue-700",
    borderHover: "hover:border-blue-200",
  },
  emerald: {
    iconBg: "bg-emerald-50 text-emerald-600",
    badgeBg: "bg-emerald-50 text-emerald-700",
    borderHover: "hover:border-emerald-200",
  },
  red: {
    iconBg: "bg-[#fdecec] text-brand",
    badgeBg: "bg-[#fdecec] text-brand",
    borderHover: "hover:border-brand/30",
  },
  amber: {
    iconBg: "bg-amber-50 text-amber-600",
    badgeBg: "bg-amber-50 text-amber-700",
    borderHover: "hover:border-amber-200",
  },
  slate: {
    iconBg: "bg-slate-100 text-slate-600",
    badgeBg: "bg-slate-100 text-slate-700",
    borderHover: "hover:border-slate-300",
  },
};

export default function KpiMetricCard({
  label,
  value,
  sub,
  badge,
  icon,
  tone = "slate",
}: {
  label: string;
  value: string;
  sub?: string;
  badge?: string;
  icon: ReactNode;
  tone?: KpiTone;
}) {
  const styles = TONE_MAP[tone];
  return (
    <article
      className={`rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition duration-200 ${styles.borderHover}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${styles.iconBg}`}>
          {icon}
        </span>
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <div className="font-heading text-xl font-extrabold tracking-tight tabular-nums text-slate-900 sm:text-[22px]">
          {value}
        </div>
        {badge && (
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${styles.badgeBg}`}>
            {badge}
          </span>
        )}
      </div>
      {sub && <div className="mt-1 text-[11px] text-slate-400">{sub}</div>}
    </article>
  );
}
