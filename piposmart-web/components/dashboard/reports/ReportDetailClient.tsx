"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Award,
  Banknote,
  BarChart3,
  Check,
  ChevronDown,
  CircleDollarSign,
  CreditCard,
  Lock,
  Receipt,
  Scale,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

import { useDashboard } from "@/components/dashboard/DashboardContext";
import AnalisaOmsetClient from "@/components/dashboard/reports/AnalisaOmsetClient";
import CustomerReportClient from "@/components/dashboard/reports/CustomerReportClient";
import DepositReportClient from "@/components/dashboard/reports/DepositReportClient";
import ExpenseReportClient from "@/components/dashboard/reports/ExpenseReportClient";
import IncomeReportClient from "@/components/dashboard/reports/IncomeReportClient";
import KeuntunganReportClient from "@/components/dashboard/reports/KeuntunganReportClient";
import LoyaltyReportClient from "@/components/dashboard/reports/LoyaltyReportClient";
import PiutangReportClient from "@/components/dashboard/reports/PiutangReportClient";
import ProfitLossReportClient from "@/components/dashboard/reports/ProfitLossReportClient";
import SalesReportClient from "@/components/dashboard/reports/SalesReportClient";
import ServiceReportClient from "@/components/dashboard/reports/ServiceReportClient";
import TransactionsClient from "@/components/dashboard/TransactionsClient";
import {
  findReportCatalogItem,
  REPORT_CATALOG,
  type ReportSlug,
} from "@/lib/dashboard/reports-catalog";

function reportIconForSlug(slug: ReportSlug, cls: string): ReactNode {
  switch (slug) {
    case "penjualan":
      return <TrendingUp className={cls} strokeWidth={1.85} />;
    case "analisa-omset":
      return <BarChart3 className={cls} strokeWidth={1.85} />;
    case "pendapatan":
      return <Wallet className={cls} strokeWidth={1.85} />;
    case "pengeluaran":
      return <TrendingDown className={cls} strokeWidth={1.85} />;
    case "deposit":
      return <Banknote className={cls} strokeWidth={1.85} />;
    case "piutang":
      return <CreditCard className={cls} strokeWidth={1.85} />;
    case "laba-rugi":
      return <Scale className={cls} strokeWidth={1.85} />;
    case "keuntungan":
      return <CircleDollarSign className={cls} strokeWidth={1.85} />;
    case "transaksi":
      return <Receipt className={cls} strokeWidth={1.85} />;
    case "layanan":
      return <Sparkles className={cls} strokeWidth={1.85} />;
    case "pelanggan":
      return <Users className={cls} strokeWidth={1.85} />;
    case "loyalitas":
      return <Award className={cls} strokeWidth={1.85} />;
  }
}

export default function ReportDetailClient({ slug }: { slug: ReportSlug }) {
  const router = useRouter();
  const { user } = useDashboard();
  const meta = findReportCatalogItem(slug);
  const allowedReports = useMemo(() => REPORT_CATALOG.filter((r) => r.allowed(user)), [user]);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!switcherOpen) return;
    function handleOutside(e: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSwitcherOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [switcherOpen]);

  if (!meta) return null;

  const allowed = meta.allowed(user);
  if (!allowed) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <div className="flex items-center gap-2 font-bold">
          <Lock className="h-4 w-4" />
          Akses {meta.title} Terkunci
        </div>
        <p className="mt-1 text-xs text-amber-800">
          Role akun Anda tidak memiliki izin untuk membuka laporan ini.
        </p>
      </div>
    );
  }

  const keuanganReports = allowedReports.filter((r) => r.group === "keuangan");
  const trxPelangganReports = allowedReports.filter((r) => r.group === "transaksi_pelanggan");

  const reportSwitcher = (
    <div ref={switcherRef} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={switcherOpen}
        aria-label="Pilih jenis laporan"
        onClick={() => setSwitcherOpen((v) => !v)}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
          switcherOpen
            ? "border-brand/40 bg-white text-slate-900 shadow-2xs ring-2 ring-brand/10"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900"
        }`}
      >
        {reportIconForSlug(slug, "h-3.5 w-3.5 shrink-0 text-brand")}
        <span>{meta.shortLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
            switcherOpen ? "rotate-180 text-brand" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {switcherOpen && (
          <motion.div
            role="listbox"
            aria-label="Daftar jenis laporan"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 top-full z-50 mt-2 w-64 max-w-[85vw] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
          >
            <div className="dash-scroll max-h-80 space-y-1.5 overflow-y-auto">
              {keuanganReports.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Laporan Usaha · Keuangan
                  </div>
                  <div className="space-y-0.5">
                    {keuanganReports.map((r) => {
                      const active = r.slug === slug;
                      return (
                        <button
                          key={r.slug}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setSwitcherOpen(false);
                            if (!active) router.push(`/dashboard/laporan/${r.slug}`);
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                            active
                              ? "bg-[#fef0f0] font-semibold text-brand"
                              : "font-medium text-slate-700 hover:bg-rose-50/60 hover:text-slate-900"
                          }`}
                        >
                          {reportIconForSlug(
                            r.slug,
                            `h-[15px] w-[15px] shrink-0 ${active ? "text-brand" : "text-slate-400"}`,
                          )}
                          <span className="flex-1 truncate">{r.shortLabel}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {trxPelangganReports.length > 0 && (
                <div className={keuanganReports.length > 0 ? "border-t border-slate-100 pt-1.5" : ""}>
                  <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Laporan Usaha · Transaksi &amp; Pelanggan
                  </div>
                  <div className="space-y-0.5">
                    {trxPelangganReports.map((r) => {
                      const active = r.slug === slug;
                      return (
                        <button
                          key={r.slug}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setSwitcherOpen(false);
                            if (!active) router.push(`/dashboard/laporan/${r.slug}`);
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                            active
                              ? "bg-[#fef0f0] font-semibold text-brand"
                              : "font-medium text-slate-700 hover:bg-rose-50/60 hover:text-slate-900"
                          }`}
                        >
                          {reportIconForSlug(
                            r.slug,
                            `h-[15px] w-[15px] shrink-0 ${active ? "text-brand" : "text-slate-400"}`,
                          )}
                          <span className="flex-1 truncate">{r.shortLabel}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  switch (slug) {
    case "penjualan":
      return <SalesReportClient reportSwitcher={reportSwitcher} />;
    case "analisa-omset":
      return <AnalisaOmsetClient reportSwitcher={reportSwitcher} />;
    case "pengeluaran":
      return <ExpenseReportClient reportSwitcher={reportSwitcher} />;
    case "pendapatan":
      return <IncomeReportClient reportSwitcher={reportSwitcher} />;
    case "deposit":
      return <DepositReportClient reportSwitcher={reportSwitcher} />;
    case "piutang":
      return <PiutangReportClient reportSwitcher={reportSwitcher} />;
    case "laba-rugi":
      return <ProfitLossReportClient reportSwitcher={reportSwitcher} />;
    case "keuntungan":
      return <KeuntunganReportClient reportSwitcher={reportSwitcher} />;
    case "transaksi":
      return <TransactionsClient reportSwitcher={reportSwitcher} />;
    case "layanan":
      return <ServiceReportClient reportSwitcher={reportSwitcher} />;
    case "pelanggan":
      return <CustomerReportClient reportSwitcher={reportSwitcher} />;
    case "loyalitas":
      return <LoyaltyReportClient reportSwitcher={reportSwitcher} />;
  }
}
