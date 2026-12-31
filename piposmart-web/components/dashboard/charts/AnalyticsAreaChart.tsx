"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatNumber, formatRp } from "@/lib/dashboard/client";
import { formatRpCompact } from "@/lib/dashboard/report-utils";

export type AreaSeriesConfig = {
  key: string;
  label: string;
  color: string;
};

type Props = {
  data: Record<string, unknown>[];
  xKey: string;
  series: AreaSeriesConfig[];
  height?: number;
  valueType?: "rupiah" | "number";
  emptyText?: string;
};

export default function AnalyticsAreaChart({
  data,
  xKey,
  series,
  height = 280,
  valueType = "rupiah",
  emptyText = "Belum ada data tren untuk periode yang dipilih.",
}: Props) {
  if (!data || data.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-xs text-slate-500"
        style={{ height }}
      >
        {emptyText}
      </div>
    );
  }

  const isSinglePoint = data.length === 1;
  const showDots = data.length <= 14;

  const tooltipContentStyle = {
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
    borderRadius: "12px",
    boxShadow: "0 10px 30px rgba(15, 23, 42, 0.08)",
    fontSize: "12px",
  };

  const formatTooltip = (val: unknown, name: unknown) => {
    const num = typeof val === "number" ? val : Number(val ?? 0);
    const matched = series.find((s) => s.key === String(name) || s.label === String(name));
    return [
      valueType === "rupiah" ? formatRp(num) : formatNumber(num),
      matched?.label ?? String(name),
    ];
  };

  return (
    <div style={{ width: "100%", height }} aria-label="Grafik tren analitik">
      <ResponsiveContainer width="100%" height="100%">
        {isSinglePoint ? (
          <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }} barGap={8}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis
              dataKey={xKey}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#64748B" }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={68}
              tick={{ fontSize: 11, fill: "#64748B" }}
              tickFormatter={(v: number) =>
                valueType === "rupiah" ? formatRpCompact(v) : formatNumber(v)
              }
            />
            <Tooltip
              cursor={{ fill: "rgba(15, 23, 42, 0.04)" }}
              contentStyle={tooltipContentStyle}
              labelStyle={{ fontWeight: 700, color: "#0F172A", marginBottom: 4 }}
              formatter={formatTooltip}
            />
            {series.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={s.color}
                maxBarSize={56}
                radius={[8, 8, 0, 0]}
                animationDuration={400}
              />
            ))}
          </BarChart>
        ) : (
          <AreaChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={s.color} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={s.color} stopOpacity={0.01} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis
              dataKey={xKey}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#64748B" }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={68}
              tick={{ fontSize: 11, fill: "#64748B" }}
              tickFormatter={(v: number) =>
                valueType === "rupiah" ? formatRpCompact(v) : formatNumber(v)
              }
            />
            <Tooltip
              cursor={{ stroke: "#CBD5E1", strokeDasharray: "3 3" }}
              contentStyle={tooltipContentStyle}
              labelStyle={{ fontWeight: 700, color: "#0F172A", marginBottom: 4 }}
              formatter={formatTooltip}
            />
            {series.map((s) => (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2.25}
                fill={`url(#grad-${s.key})`}
                dot={showDots ? { r: 3.5, fill: s.color, stroke: "#FFFFFF", strokeWidth: 1.5 } : false}
                activeDot={{ r: 5, strokeWidth: 2, stroke: "#FFFFFF" }}
                animationDuration={450}
                animationEasing="ease-out"
              />
            ))}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
