"use client";

import type { ReactNode } from "react";

export default function AdminPageHeader({
  title,
  description,
  badge,
  actions,
}: {
  title: string;
  description: string;
  badge?: string | ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200/80 bg-white px-5 py-4 shadow-2xs">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="border-l-[3.5px] border-brand pl-3 font-heading text-xl font-bold text-gray-900 sm:text-2xl">
            {title}
          </h1>
          {badge !== undefined && badge !== null && (
            <span className="inline-flex items-center rounded-full bg-[#fdecec] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-brand">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-1 pl-4 text-xs text-gray-500 sm:text-sm">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}
