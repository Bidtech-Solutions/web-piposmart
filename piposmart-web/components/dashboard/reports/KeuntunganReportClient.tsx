"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";

import AnalyticsDonutChart from "@/components/dashboard/charts/AnalyticsDonutChart";
import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import ExportMenuButton from "@/components/dashboard/charts/ExportMenuButton";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import {
  MotionCard,
  MotionSection,
} from "@/components/dashboard/DashboardMotion";
import DateRangeBar from "@/components/dashboard/DateRangeBar";
import {
  CardWatermark,
  type WatermarkVariant,
} from "@/components/dashboard/LaundryWatermark";
import {
  dashFetch,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/dashboard/client";
import { CHART_COLORS } from "@/lib/dashboard/report-utils";

export default function KeuntunganReportClient({
  reportSwitcher,
}: {
  reportSwitcher: ReactNode;
}) {
  const { activeOutlet } = useDashboard();
  const initialRange = rangeFromPreset("30d");
  const [preset, setPreset] = useState<DatePreset>("month");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [nonce, setNonce] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [periodRaw, setPeriodRaw] = useState<Record<string, unknown> | null>(null);
  const [plRaw, setPlRaw] = useState<Record<string, unknown> | null>(null);

  // Selaras dengan keuntungan_data.dart mobile: gabungan period-summary + report-profit-loss
  useEffect(() => {
    let alive = true;
    const qs = `start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [period, pl] = await Promise.all([
          dashFetch<Record<string, unknown>>(`finance/report-omset/period-summary?${qs}`).catch(() => null),
          dashFetch<Record<string, unknown>>(`finance/report-profit-loss?${qs}`),
        ]);
        if (!alive) return;
        setPeriodRaw(period);
        setPlRaw(pl);
      } catch (err) {
        if (alive) {
          setPeriodRaw(null);
          setPlRaw(null);
          setError(err instanceof Error ? err.message : "Gagal memuat laporan keuntungan.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, [startDate, endDate, nonce]);

  const parsed = useMemo(() => {
    const keu = ((periodRaw?.keuangan ?? {}) as Record<string, unknown>);
    const trx = ((periodRaw?.transaksi ?? {}) as Record<string, unknown>);
    const sum = ((plRaw?.summary ?? plRaw ?? {}) as Record<string, unknown>);

    const pendapatanKotor =
      pickNumber(sum, ["total_pendapatan", "pendapatan_kotor"]) ||
      pickNumber(keu, ["pendapatan_kotor"]);
    const bebanOperasional =
      pickNumber(sum, ["beban_operasional", "total_pengeluaran", "pengeluaran"]);
    // Nota batal sudah tidak ada di pendapatan kotor, jadi pendapatan bersih = kotor - beban operasional
    const pendapatanBersih = pendapatanKotor - bebanOperasional;

    const piutangDp = pickNumber(keu, ["total_dp", "piutang_dp"]);
    const piutangBelumLunas = pickNumber(keu, ["total_belum_lunas", "piutang_belum_lunas"]);
    const piutangTotal = piutangDp + piutangBelumLunas;
    const topUpDeposit = pickNumber(keu, ["top_up_deposit", "total_deposit"]);
    const pembatalan = pickNumber(keu, ["pembatalan", "total_batal"]);

    const totalTransaksi = pickNumber(trx, ["total"]);
    const transaksiSelesai = pickNumber(trx, ["selesai", "lunas"]);
    const transaksiBelumLunas = pickNumber(trx, ["belum_lunas"]);

    const metodeList = (
      Array.isArray(plRaw?.metode_pembayaran) ? (plRaw.metode_pembayaran as Record<string, unknown>[]) : []
    ).map((m, idx) => ({
      nama: pickString(m, ["nama", "metode_nama", "metode"], `Metode ${idx + 1}`),
      total: pickNumber(m, ["nominal", "total"]),
    }));

    const kategoriList = (
      Array.isArray(plRaw?.kategori_pengeluaran)
        ? (plRaw.kategori_pengeluaran as Record<string, unknown>[])
        : []
    ).map((k, idx) => ({
      nama: pickString(k, ["nama", "kategori"], `Kategori ${idx + 1}`),
      total: pickNumber(k, ["total", "total_biaya", "nominal"]),
    }));

    const harianList = (
      Array.isArray(plRaw?.harian) ? (plRaw.harian as Record<string, unknown>[]) : []
    ).map((h, idx) => {
      const pemasukan = pickNumber(h, ["pemasukan", "pendapatan"]);
      const pengeluaran = pickNumber(h, ["pengeluaran", "total_biaya"]);
      const laba =
        h.laba_rugi !== undefined ? pickNumber(h, ["laba_rugi", "laba_bersih"]) : pemasukan - pengeluaran;
      return {
        tanggal: pickString(h, ["tanggal", "date", "label"], `P${idx + 1}`),
        pemasukan,
        pengeluaran,
        laba,
      };
    });

    return {
      pendapatanBersih,
      pendapatanKotor,
      bebanOperasional,
      piutangDp,
      piutangBelumLunas,
      piutangTotal,
      topUpDeposit,
      pembatalan,
      totalTransaksi,
      transaksiSelesai,
      transaksiBelumLunas,
      metodeList,
      kategoriList,
      harianList,
    };
  }, [periodRaw, plRaw]);

  const exportPayload = useMemo(
    () => ({
      filename: `piposmart-laporan-keuntungan-${startDate}_${endDate}`,
      title: "Laporan Keuntungan",
      outletName: activeOutlet?.name,
      periodLabel: `${startDate} s/d ${endDate}`,
      summary: [
        { label: "Pendapatan Bersih", value: formatRp(parsed.pendapatanBersih) },
        { label: "Pendapatan Kotor", value: formatRp(parsed.pendapatanKotor) },
        { label: "Beban Operasional", value: formatRp(parsed.bebanOperasional) },
        { label: "Total Piutang", value: formatRp(parsed.piutangTotal) },
      ],
      headers: ["Kelompok", "Keterangan", "Nilai"],
      rows: [
        ["Operasional", "Total Transaksi", `${formatNumber(parsed.totalTransaksi)} Transaksi`],
        ["Operasional", "Transaksi Selesai", `${formatNumber(parsed.transaksiSelesai)} Transaksi`],
        ["Operasional", "Transaksi Belum Lunas", `${formatNumber(parsed.transaksiBelumLunas)} Transaksi`],
        ["Operasional", "Top Up Deposit", formatRp(parsed.topUpDeposit)],
        ["Piutang & Pembatalan", "Piutang DP", formatRp(parsed.piutangDp)],
        ["Piutang & Pembatalan", "Piutang Belum Lunas", formatRp(parsed.piutangBelumLunas)],
        ["Piutang & Pembatalan", "Total Piutang", formatRp(parsed.piutangTotal)],
        ["Piutang & Pembatalan", "Pembatalan (Info)", formatRp(parsed.pembatalan)],
        ...parsed.metodeList.map((m) => ["Metode Pembayaran", m.nama, formatRp(m.total)]),
        ...parsed.kategoriList.map((k) => ["Kategori Pengeluaran", k.nama, formatRp(k.total)]),
      ],
    }),
    [activeOutlet?.name, endDate, parsed, startDate],
  );

  const topCards: { label: string; value: string; valueCls: string; watermark: WatermarkVariant }[] = [
    {
      label: "Pendapatan Bersih",
      value: formatRp(parsed.pendapatanBersih),
      valueCls: parsed.pendapatanBersih >= 0 ? "text-emerald-600" : "text-brand",
      watermark: "done",
    },
    {
      label: "Pendapatan Kotor",
      value: formatRp(parsed.pendapatanKotor),
      valueCls: "text-blue-600",
      watermark: "sales",
    },
    {
      label: "Beban Operasional",
      value: formatRp(parsed.bebanOperasional),
      valueCls: "text-brand",
      watermark: "receipt",
    },
    {
      label: "Total Piutang",
      value: formatRp(parsed.piutangTotal),
      valueCls: "text-amber-600",
      watermark: "wallet",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Laporan Keuntungan
          </h1>
          {reportSwitcher}
        </div>
        <div className="flex items-center gap-2">
          <ExportMenuButton payload={exportPayload} disabled={loading} />
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            aria-label="Muat ulang"
            className="flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-brand/40 hover:text-brand active:scale-95"
          >
            <RefreshCw className={`h-3.5 w-3.5 transition-transform duration-300 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <DateRangeBar
        preset={preset}
        startDate={startDate}
        endDate={endDate}
        onChange={({ preset: p, startDate: s, endDate: e }) => {
          setPreset(p);
          setStartDate(s);
          setEndDate(e);
        }}
      />

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={4} withChart withTable />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {topCards.map((card, idx) => (
              <MotionCard key={card.label} index={idx}>
                <div className="dash-card-interactive h-full rounded-2xl border border-slate-200/80 bg-white p-4.5">
                  <CardWatermark
                    variant={card.watermark}
                    className="dash-watermark pointer-events-none absolute -bottom-3 -right-3 h-22 w-22 select-none text-slate-900 opacity-[0.045]"
                  />
                  <div className="relative z-10">
                    <div className="text-xs text-slate-500">{card.label}</div>
                    <div className={`mt-2 font-heading text-xl font-extrabold tracking-tight tabular-nums ${card.valueCls}`}>
                      {card.value}
                    </div>
                  </div>
                </div>
              </MotionCard>
            ))}
          </section>

          {/* Blok Tengah: Komposisi Untung & Beban + Ringkasan Operasional */}
          <MotionSection delay={0.08}>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-6">
                <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">
                  Komposisi Untung &amp; Beban Operasional
                </h2>
                <AnalyticsDonutChart
                  centerLabel="Bersih"
                  slices={[
                    { name: "Pendapatan Bersih", value: Math.max(0, parsed.pendapatanBersih), color: CHART_COLORS.pendapatan },
                    { name: "Beban Operasional", value: parsed.bebanOperasional, color: CHART_COLORS.pengeluaran },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-6">
                <h2 className="mb-3 font-heading text-sm font-bold text-slate-900">
                  Ringkasan Operasional &amp; Deposit
                </h2>
                <div className="divide-y divide-slate-100 text-xs">
                  {[
                    ["Total Transaksi", `${formatNumber(parsed.totalTransaksi)} Transaksi`, "text-slate-900"],
                    ["Transaksi Selesai / Lunas", `${formatNumber(parsed.transaksiSelesai)} Transaksi`, "text-emerald-600"],
                    ["Transaksi Belum Lunas", `${formatNumber(parsed.transaksiBelumLunas)} Transaksi`, "text-amber-600"],
                    ["Top Up Deposit", formatRp(parsed.topUpDeposit), "text-blue-600"],
                  ].map(([lbl, val, cls]) => (
                    <div key={lbl} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2.5">
                      <span className="text-slate-500">{lbl}</span>
                      <span className={`font-bold tabular-nums ${cls}`}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </MotionSection>

          {/* Kartu Terpisah: Rincian 2 Kolom Lega */}
          <MotionSection delay={0.14}>
            <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
              <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5">
                <div>
                  <h2 className="mb-2 font-heading text-sm font-bold text-slate-900">Metode Pembayaran</h2>
                  {parsed.metodeList.length === 0 ? (
                    <div className="py-3 text-slate-400">Belum ada rincian metode pembayaran.</div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {parsed.metodeList.map((m, idx) => (
                        <div key={`${m.nama}-${idx}`} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                          <span className="text-slate-600">{m.nama}</span>
                          <span className="font-semibold tabular-nums text-slate-900">{formatRp(m.total)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <h2 className="mb-2 font-heading text-sm font-bold text-slate-900">Piutang &amp; Pembatalan</h2>
                  <div className="divide-y divide-slate-100">
                    <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                      <span className="text-slate-500">Piutang DP</span>
                      <span className="font-semibold tabular-nums text-slate-900">{formatRp(parsed.piutangDp)}</span>
                    </div>
                    <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                      <span className="text-slate-500">Piutang Belum Lunas</span>
                      <span className="font-semibold tabular-nums text-slate-900">{formatRp(parsed.piutangBelumLunas)}</span>
                    </div>
                    <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2 font-bold">
                      <span className="text-amber-600">Total Piutang</span>
                      <span className="tabular-nums text-amber-600">{formatRp(parsed.piutangTotal)}</span>
                    </div>
                    <div className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                      <span className="text-slate-500">Pembatalan (Info)</span>
                      <span className="font-semibold tabular-nums text-brand">{formatRp(parsed.pembatalan)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5">
                <div>
                  <h2 className="mb-2 font-heading text-sm font-bold text-slate-900">Kategori Pengeluaran</h2>
                  {parsed.kategoriList.length === 0 ? (
                    <div className="py-3 text-slate-400">Belum ada rincian kategori pengeluaran.</div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {parsed.kategoriList.map((k, idx) => (
                        <div key={`${k.nama}-${idx}`} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                          <span className="text-slate-600">{k.nama}</span>
                          <span className="font-semibold tabular-nums text-brand">{formatRp(k.total)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {parsed.harianList.length > 0 && (
                  <div className="border-t border-slate-100 pt-4">
                    <h2 className="mb-2 font-heading text-sm font-bold text-slate-900">Ringkasan Harian</h2>
                    <div className="divide-y divide-slate-100 tabular-nums">
                      {parsed.harianList.slice(0, 7).map((h, idx) => (
                        <div key={`${h.tanggal}-${idx}`} className="dash-row-hover flex justify-between gap-3 rounded-lg px-2 py-2">
                          <span className="text-slate-500">{h.tanggal}</span>
                          <span className={`font-bold ${h.laba >= 0 ? "text-emerald-600" : "text-brand"}`}>
                            {formatRp(h.laba)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </MotionSection>
        </>
      )}
    </div>
  );
}
