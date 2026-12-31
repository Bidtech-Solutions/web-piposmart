"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { formatNumber, formatRp } from "@/lib/dashboard/client";
import { DONUT_PALETTE, formatRpCompact } from "@/lib/dashboard/report-utils";

export type DonutSlice = {
  name: string;
  value: number;
  color?: string;
};

type Props = {
  slices: DonutSlice[];
  centerLabel?: string;
  valueType?: "rupiah" | "number";
  height?: number;
  emptyText?: string;
  showLegend?: boolean;
};

export default function AnalyticsDonutChart({
  slices,
  centerLabel = "Total",
  valueType = "rupiah",
  height = 220,
  emptyText = "Belum ada komposisi data.",
  showLegend = true,
}: Props) {
  const valid = slices.filter((s) => Number.isFinite(s.value) && s.value > 0);
  const total = valid.reduce((acc, s) => acc + s.value, 0);

  if (valid.length === 0 || total <= 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-xs text-slate-500"
        style={{ height }}
      >
        {emptyText}
      </div>
    );
  }

  return (
    <div className="@container">
      <div className="flex flex-col gap-4 @[440px]:flex-row @[440px]:items-center @[440px]:justify-center @[440px]:gap-6">
        <div className="relative mx-auto shrink-0 @[440px]:mx-0" style={{ width: 168, height: 168 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={valid}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={74}
                paddingAngle={2}
                stroke="none"
                animationDuration={450}
                animationEasing="ease-out"
              >
                {valid.map((entry, idx) => (
                  <Cell
                    key={`${entry.name}-${idx}`}
                    fill={entry.color ?? DONUT_PALETTE[idx % DONUT_PALETTE.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E2E8F0",
                  borderRadius: "10px",
                  boxShadow: "0 10px 25px rgba(15, 23, 42, 0.08)",
                  fontSize: "12px",
                }}
                formatter={(val, name) => {
                  const num = typeof val === "number" ? val : Number(val ?? 0);
                  const pct = total > 0 ? ((num / total) * 100).toFixed(1) : "0.0";
                  return [
                    `${valueType === "rupiah" ? formatRp(num) : formatNumber(num)} (${pct}%)`,
                    String(name),
                  ];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {centerLabel}
            </span>
            <span className="mt-0.5 font-heading text-sm font-extrabold tabular-nums text-slate-900">
              {valueType === "rupiah" ? formatRpCompact(total) : formatNumber(total)}
            </span>
          </div>
        </div>

        {showLegend && (
          <ul className="min-w-0 flex-1 space-y-1.5 @[440px]:max-w-sm">
            {valid.slice(0, 6).map((item, idx) => {
              const pct = ((item.value / total) * 100).toFixed(1);
              const color = item.color ?? DONUT_PALETTE[idx % DONUT_PALETTE.length];
              return (
                <li
                  key={`${item.name}-${idx}`}
                  className="dash-row-hover flex items-center justify-between gap-3 rounded-lg px-2 py-1 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                    <span className="truncate font-medium text-slate-700">{item.name}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-right tabular-nums">
                    <span className="font-semibold text-slate-900">
                      {valueType === "rupiah" ? formatRp(item.value) : formatNumber(item.value)}
                    </span>
                    <span className="w-10 text-right text-[11px] font-medium text-slate-400">{pct}%</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
