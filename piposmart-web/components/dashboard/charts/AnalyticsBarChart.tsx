"use client";

import {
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

export type BarSeriesConfig = {
  key: string;
  label: string;
  color: string;
};

type Props = {
  data: Record<string, unknown>[];
  xKey: string;
  series: BarSeriesConfig[];
  layout?: "horizontal" | "vertical";
  height?: number;
  valueType?: "rupiah" | "number";
  emptyText?: string;
};

export default function AnalyticsBarChart({
  data,
  xKey,
  series,
  layout = "horizontal",
  height = 280,
  valueType = "rupiah",
  emptyText = "Belum ada data grafik untuk periode yang dipilih.",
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

  const isVertical = layout === "vertical";

  return (
    <div style={{ width: "100%", height }} aria-label="Grafik batang perbandingan">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout={isVertical ? "vertical" : "horizontal"}
          margin={isVertical ? { top: 6, right: 18, left: 8, bottom: 0 } : { top: 10, right: 12, left: 4, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={isVertical}
            horizontal={!isVertical}
            stroke="#E2E8F0"
          />
          {isVertical ? (
            <>
              <XAxis
                type="number"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#64748B" }}
                tickFormatter={(v: number) =>
                  valueType === "rupiah" ? formatRpCompact(v) : formatNumber(v)
                }
              />
              <YAxis
                type="category"
                dataKey={xKey}
                width={132}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#334155" }}
              />
            </>
          ) : (
            <>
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
            </>
          )}
          <Tooltip
            cursor={{ fill: "rgba(229, 20, 24, 0.045)" }}
            contentStyle={{
              backgroundColor: "#FFFFFF",
              borderColor: "#E2E8F0",
              borderRadius: "12px",
              boxShadow: "0 10px 30px rgba(15, 23, 42, 0.08)",
              fontSize: "12px",
            }}
            labelStyle={{ fontWeight: 700, color: "#0F172A", marginBottom: 4 }}
            formatter={(val, name) => {
              const num = typeof val === "number" ? val : Number(val ?? 0);
              const matched = series.find((s) => s.key === String(name) || s.label === String(name));
              return [
                valueType === "rupiah" ? formatRp(num) : formatNumber(num),
                matched?.label ?? String(name),
              ];
            }}
          />
          {series.map((s) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              fill={s.color}
              radius={isVertical ? [0, 6, 6, 0] : [6, 6, 0, 0]}
              maxBarSize={isVertical ? 22 : 34}
              animationDuration={450}
              animationEasing="ease-out"
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
