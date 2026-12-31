"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  History,
  Landmark,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Upload,
  Wallet,
  X,
} from "lucide-react";

import { useDashboard } from "@/components/dashboard/DashboardContext";
import {
  MotionCard,
  MotionSection,
} from "@/components/dashboard/DashboardMotion";
import { CardWatermark } from "@/components/dashboard/LaundryWatermark";
import PaymentMethodLogo from "@/components/dashboard/PaymentMethodLogo";
import SubscriptionQuickModal, {
  unwrapOrderResponse,
  unwrapWalletResponse,
} from "@/components/dashboard/SubscriptionQuickModal";
import {
  dashFetch,
  formatDateID,
  formatDateTimeID,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
} from "@/lib/dashboard/client";
import { canAny } from "@/lib/dashboard/permissions";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

// Gradasi logam identik dengan membership_plan_stack.dart mobile
function toneGradient(code: string): string {
  switch (code.toUpperCase()) {
    case "BASIC":
      return "bg-[linear-gradient(135deg,#8E3410_0%,#B0531F_40%,#C9763E_66%,#B4501E_84%,#8A2E0E_100%)]";
    case "BUSINESS":
      return "bg-[linear-gradient(135deg,#5E5748_0%,#746C5B_40%,#A79F8C_66%,#7D7462_84%,#5A5344_100%)]";
    default:
      return "bg-[linear-gradient(135deg,#8A6206_0%,#A77D10_40%,#D8AE3C_66%,#B8860B_84%,#7F5A05_100%)]";
  }
}

function toneBorder(code: string): string {
  switch (code.toUpperCase()) {
    case "BASIC":
      return "border-[#B0531F] bg-[#B0531F]/6 ring-[#B0531F]/20";
    case "BUSINESS":
      return "border-[#746C5B] bg-[#746C5B]/6 ring-[#746C5B]/20";
    default:
      return "border-[#B8860B] bg-[#B8860B]/8 ring-[#B8860B]/20";
  }
}

const FEATURE_LABELS: Record<string, string> = {
  REPORT_OMSET: "Ringkasan penjualan & analisa omset",
  REPORT_DEPOSIT: "Deposit pelanggan & laporannya",
  INVENTORY: "Inventori & stok bahan",
  DIGITAL_NOTA: "Nota digital & link nota online",
  REPORT_DEBT: "Laporan piutang pelanggan",
  ATTENDANCE: "Absensi karyawan",
  PAYROLL: "Penggajian & laporannya",
  KARYAWAN_PERFORMANCE: "Performa karyawan",
  REPORT_LOYALTY: "Loyalitas pelanggan",
  REPORT_SERVICE_SUMMARY: "Laporan transaksi per layanan",
  REPORT_INCOME_DETAIL: "Rincian laporan pendapatan",
  REPORT_PROFIT_LOSS: "Laporan laba rugi",
};

const CORE_BENEFITS = [
  "Transaksi tanpa batas",
  "Struk teks WhatsApp & cetak thermal",
  "Status pesanan & manajemen rak",
  "Kelola pelanggan & riwayat transaksi",
  "Layanan, harga, diskon & parfum",
  "Multi cabang & hak akses karyawan",
  "Laporan penjualan, pengeluaran & keuntungan",
  "Ekspor laporan PDF & Excel",
];

type PlanProduct = {
  product_id: string;
  plan_code: string;
  duration_months: number;
  bonus_months: number;
  price_idr: number;
  compare_price_idr: number;
  badge: string;
};

type SubscriptionPlan = {
  code: string;
  nama: string;
  deskripsi: string;
  features: string[];
  max_pegawai: number;
  products: PlanProduct[];
};

type OutletAccess = {
  outlet_id: string;
  status: string;
  plan_code: string;
  plan_nama: string;
  features: string[];
  max_pegawai: number;
  expires_at: string | null;
  days_left: number;
  can_transact: boolean;
  had_membership: boolean;
  daily_tx_limit: number;
  tx_today: number;
};

type BankAccount = {
  bank: string;
  number: string;
  name: string;
};

type PaymentOptions = {
  duitku_enabled: boolean;
  manual_enabled: boolean;
  bank_accounts: BankAccount[];
};

type PaymentOrder = {
  id: string;
  outlet_id: string;
  product_id: string;
  plan_code: string;
  duration_months: number;
  base_amount: number;
  unique_code: number;
  bonus: number;
  amount: number;
  kind: string; // MEMBERSHIP, TOPUP, UPGRADE
  method: string; // DUITKU, MANUAL
  status: string; // PENDING, WAITING_REVIEW, PAID, REJECTED, EXPIRED, CANCELLED, REFUNDED
  redirect_url?: string;
  proof_url?: string;
  proof_note?: string;
  reject_reason?: string;
  expires_at?: string;
  paid_at?: string;
  created_at?: string;
};

type WalletEntry = {
  id: string | number;
  type: string;
  amount: number;
  balance_after: number;
  note: string;
  created_at: string;
};

type HistoryRecord = {
  plan_code: string;
  duration_months: number;
  store: string;
  period_start?: string;
  period_end?: string;
  purchased_at?: string;
  amount_paid?: number;
  is_upgrade?: boolean;
};

type UpgradeQuote = {
  downgrade: boolean;
  remaining_days: number;
  extra_days: number;
};

type RemainderQuote = {
  available: boolean;
  amount: number;
  remaining_days: number;
  normal_amount?: number;
};

type CheckoutMethod = "WALLET" | "DUITKU" | "MANUAL";

function normalizePlans(raw: unknown): SubscriptionPlan[] {
  const arr = Array.isArray(raw) ? (raw as Record<string, unknown>[]) : [];
  return arr.map((p) => {
    const prodsRaw = Array.isArray(p.products) ? (p.products as Record<string, unknown>[]) : [];
    const products: PlanProduct[] = prodsRaw
      .map((pr) => ({
        product_id: pickString(pr, ["product_id", "id"], ""),
        plan_code: pickString(pr, ["plan_code"], pickString(p, ["code"], "")),
        duration_months: pickNumber(pr, ["duration_months"]) || 1,
        bonus_months: pickNumber(pr, ["bonus_months"]),
        price_idr: pickNumber(pr, ["price_idr", "price"]),
        compare_price_idr: pickNumber(pr, ["compare_price_idr", "compare_idr"]),
        badge: pickString(pr, ["badge"], ""),
      }))
      .sort((a, b) => a.duration_months + a.bonus_months - (b.duration_months + b.bonus_months));
    return {
      code: pickString(p, ["code"], ""),
      nama: pickString(p, ["nama", "name"], ""),
      deskripsi: pickString(p, ["deskripsi", "description"], ""),
      features: Array.isArray(p.features) ? p.features.map(String) : [],
      max_pegawai: pickNumber(p, ["max_pegawai"]),
      products,
    };
  });
}

function orderStatusMeta(status: string): { label: string; cls: string } {
  switch (status.toUpperCase()) {
    case "PAID":
      return { label: "Lunas", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    case "WAITING_REVIEW":
      return { label: "Menunggu Verifikasi", cls: "bg-amber-50 text-amber-800 border-amber-200" };
    case "REJECTED":
      return { label: "Bukti Ditolak", cls: "bg-rose-50 text-brand border-rose-200" };
    case "EXPIRED":
      return { label: "Kedaluwarsa", cls: "bg-slate-100 text-slate-600 border-slate-200" };
    case "CANCELLED":
      return { label: "Dibatalkan", cls: "bg-slate-100 text-slate-600 border-slate-200" };
    case "REFUNDED":
      return { label: "Dikembalikan", cls: "bg-blue-50 text-blue-700 border-blue-200" };
    default:
      return { label: "Menunggu Pembayaran", cls: "bg-blue-50 text-blue-700 border-blue-200" };
  }
}

function calcEstimatedEnd(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + Math.max(0, days));
  return formatDateID(d.toISOString());
}

function calcSavingPercent(plan: SubscriptionPlan, product: PlanProduct): number {
  if (product.price_idr <= 0) return 0;
  if (product.compare_price_idr > product.price_idr) {
    const pct = Math.round((1 - product.price_idr / product.compare_price_idr) * 100);
    return pct >= 5 ? pct : 0;
  }
  const sorted = [...plan.products].sort((a, b) => a.duration_months - b.duration_months);
  const base = sorted[0];
  if (!base || base.product_id === product.product_id || base.price_idr <= 0) return 0;
  const basePerMonth = base.price_idr / (base.duration_months + base.bonus_months);
  const thisPerMonth = product.price_idr / (product.duration_months + product.bonus_months);
  const pct = Math.round((1 - thisPerMonth / basePerMonth) * 100);
  return pct >= 5 ? pct : 0;
}

export default function MembershipClient() {
  const { user, activeOutlet } = useDashboard();
  const outletId = activeOutlet?.id ?? user.outletId;
  const canManage = canAny(user, "membership", ["update"]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [nonce, setNonce] = useState(0);

  const [access, setAccess] = useState<OutletAccess | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [payOptions, setPayOptions] = useState<PaymentOptions>({
    duitku_enabled: false,
    manual_enabled: false,
    bank_accounts: [],
  });
  const [minDuration, setMinDuration] = useState(1);
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [walletEntries, setWalletEntries] = useState<WalletEntry[]>([]);

  const [selectedPlanCode, setSelectedPlanCode] = useState<string>("");
  const [selectedMonths, setSelectedMonths] = useState<number>(12);

  // Modals / Drawers
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutMethod, setCheckoutMethod] = useState<CheckoutMethod>("DUITKU");
  const [upgradeQuote, setUpgradeQuote] = useState<UpgradeQuote | null>(null);
  const [remainderQuote, setRemainderQuote] = useState<RemainderQuote | null>(null);
  const [useRemainder, setUseRemainder] = useState(false);

  const [activeOrder, setActiveOrder] = useState<PaymentOrder | null>(null);
  const [orderBusy, setOrderBusy] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofNote, setProofNote] = useState("");
  const [copiedKey, setCopiedKey] = useState<string>("");

  const [topupOpen, setTopupOpen] = useState(false);
  const [showCoreBenefits, setShowCoreBenefits] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [walletDrawerOpen, setWalletDrawerOpen] = useState(false);

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    if (!outletId) return;
    let alive = true;
    const qs = `outlet_id=${encodeURIComponent(outletId)}`;

    async function loadAll() {
      setLoading(true);
      setError("");
      try {
        const [plansRes, statusRes, optsRes, minRes, ordersRes, histRes, walletRes] =
          await Promise.all([
            dashFetch<unknown>("subscriptions/plans"),
            dashFetch<Record<string, unknown>>(`subscriptions/status?${qs}`),
            dashFetch<PaymentOptions>("subscriptions/payment-options").catch(() => null),
            dashFetch<unknown>(`subscriptions/min-duration?${qs}`).catch(() => null),
            dashFetch<Record<string, unknown>>(`subscriptions/orders?${qs}`).catch(() => null),
            dashFetch<unknown>(`subscriptions/history?${qs}`).catch(() => null),
            dashFetch<Record<string, unknown>>(`subscriptions/wallet?${qs}`).catch(() => null),
          ]);
        if (!alive) return;

        const normPlans = normalizePlans(plansRes);
        setPlans(normPlans);

        const acc = (statusRes?.access ?? null) as OutletAccess | null;
        setAccess(acc);

        const walletData = unwrapWalletResponse(walletRes);
        const mergedPayOpts = walletData.paymentOptions ?? optsRes;
        if (mergedPayOpts) {
          setPayOptions({
            duitku_enabled: Boolean(mergedPayOpts.duitku_enabled),
            manual_enabled: Boolean(mergedPayOpts.manual_enabled),
            bank_accounts: Array.isArray(mergedPayOpts.bank_accounts)
              ? mergedPayOpts.bank_accounts
              : [],
          });
        }

        const minVal =
          typeof minRes === "number"
            ? minRes
            : pickNumber(minRes, ["min_duration_months", "min_months", "months"]) || 1;
        setMinDuration(minVal);

        const ordersArr = Array.isArray(ordersRes?.orders)
          ? (ordersRes.orders as PaymentOrder[])
          : Array.isArray(ordersRes)
            ? (ordersRes as PaymentOrder[])
            : [];
        setOrders(ordersArr);

        setHistory(Array.isArray(histRes) ? (histRes as HistoryRecord[]) : []);

        setWalletBalance(walletData.balance);
        setWalletEntries(walletData.entries as unknown as WalletEntry[]);

        setSelectedPlanCode((prev) => {
          if (prev && normPlans.some((p) => p.code === prev)) return prev;
          if (acc?.status === "ACTIVE" && normPlans.some((p) => p.code === acc.plan_code)) {
            return acc.plan_code;
          }
          const biz = normPlans.find((p) => p.code === "BUSINESS");
          return biz?.code ?? normPlans[normPlans.length - 1]?.code ?? "";
        });
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Gagal memuat informasi langganan.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    void loadAll();
    return () => {
      alive = false;
    };
  }, [outletId, nonce]);

  const orderedTabs = useMemo(() => [...plans].reverse(), [plans]); // Pro, Business, Basic
  const selectedPlan = useMemo(
    () => plans.find((p) => p.code === selectedPlanCode) ?? plans[0] ?? null,
    [plans, selectedPlanCode],
  );

  const availableProducts = useMemo(() => {
    if (!selectedPlan) return [];
    const sorted = [...selectedPlan.products].sort(
      (a, b) => b.duration_months + b.bonus_months - (a.duration_months + a.bonus_months),
    );
    const filtered = sorted.filter((p) => p.duration_months >= minDuration);
    return filtered.length > 0 ? filtered : sorted;
  }, [selectedPlan, minDuration]);

  const selectedProduct = useMemo(
    () =>
      availableProducts.find((p) => p.duration_months === selectedMonths) ??
      availableProducts[0] ??
      null,
    [availableProducts, selectedMonths],
  );

  const openOrders = useMemo(
    () =>
      orders.filter((o) =>
        ["PENDING", "WAITING_REVIEW", "REJECTED"].includes(o.status.toUpperCase()),
      ),
    [orders],
  );

  const planNameOf = useCallback(
    (code: string) => plans.find((p) => p.code === code)?.nama ?? code,
    [plans],
  );

  const allFeatureKeys = useMemo(
    () => Object.keys(FEATURE_LABELS).filter((k) => plans.some((p) => p.features.includes(k))),
    [plans],
  );

  const isCurrentPlan = access?.status === "ACTIVE" && access.plan_code === selectedPlan?.code;
  const isSwitchingPlan = Boolean(
    access?.status === "ACTIVE" && selectedPlan && access.plan_code !== selectedPlan.code,
  );

  async function handleOpenCheckout() {
    if (!selectedPlan || !selectedProduct || !outletId) return;
    setUseRemainder(false);
    setUpgradeQuote(null);
    setRemainderQuote(null);

    // Default metode pembayaran
    if (walletBalance >= selectedProduct.price_idr && selectedProduct.price_idr > 0) {
      setCheckoutMethod("WALLET");
    } else if (payOptions.duitku_enabled) {
      setCheckoutMethod("DUITKU");
    } else if (payOptions.manual_enabled) {
      setCheckoutMethod("MANUAL");
    } else {
      setCheckoutMethod("WALLET");
    }

    setCheckoutOpen(true);

    if (isSwitchingPlan) {
      setCheckoutLoading(true);
      try {
        const [q, rem] = await Promise.all([
          dashFetch<UpgradeQuote>(
            `subscriptions/upgrade-quote?outlet_id=${encodeURIComponent(outletId)}&product_id=${encodeURIComponent(selectedProduct.product_id)}`,
          ).catch(() => null),
          dashFetch<RemainderQuote>(
            `subscriptions/upgrade-remainder?outlet_id=${encodeURIComponent(outletId)}&to_plan=${encodeURIComponent(selectedPlan.code)}`,
          ).catch(() => null),
        ]);
        setUpgradeQuote(q);
        setRemainderQuote(rem);
      } finally {
        setCheckoutLoading(false);
      }
    }
  }

  async function handleSubmitCheckout() {
    if (!selectedPlan || !selectedProduct || !outletId) return;
    if (upgradeQuote?.downgrade && !useRemainder) {
      showToast(
        `Paket ${access?.plan_nama} masih aktif. Paket lebih rendah bisa dibeli setelah masa aktif selesai.`,
        true,
      );
      return;
    }

    const activeKind = useRemainder && remainderQuote?.available ? "UPGRADE" : "MEMBERSHIP";
    const activeProductId = activeKind === "UPGRADE" ? selectedPlan.code : selectedProduct.product_id;
    const payPrice =
      activeKind === "UPGRADE" && remainderQuote
        ? remainderQuote.amount
        : selectedProduct.price_idr;

    setCheckoutLoading(true);
    try {
      if (checkoutMethod === "WALLET") {
        if (walletBalance < payPrice) {
          setCheckoutOpen(false);
          setTopupOpen(true);
          showToast("Saldo owner belum cukup. Silakan top up terlebih dahulu.", true);
          return;
        }
        await dashFetch("subscriptions/wallet/pay", {
          method: "POST",
          body: JSON.stringify({
            outlet_id: outletId,
            product_id: activeProductId,
            kind: activeKind,
          }),
        });
        setCheckoutOpen(false);
        showToast(`Paket ${selectedPlan.nama} berhasil diaktifkan dengan Saldo!`);
        setNonce((n) => n + 1);
        return;
      }

      const rawOrderRes = await dashFetch<unknown>("subscriptions/orders", {
        method: "POST",
        body: JSON.stringify({
          outlet_id: outletId,
          product_id: activeProductId,
          method: checkoutMethod,
          kind: activeKind,
        }),
      });
      const { order, bankAccounts } = unwrapOrderResponse(rawOrderRes);
      if (bankAccounts && bankAccounts.length > 0) {
        setPayOptions((prev) => ({ ...prev, bank_accounts: bankAccounts }));
      }
      setCheckoutOpen(false);
      setActiveOrder(order);
      setProofFile(null);
      setProofNote("");
      showToast("Order pembayaran berhasil dibuat.");
      setNonce((n) => n + 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal memproses pembayaran.", true);
    } finally {
      setCheckoutLoading(false);
    }
  }

  async function handleRefreshOrder(order: PaymentOrder) {
    setOrderBusy(true);
    try {
      const res = await dashFetch<Record<string, unknown>>(
        `subscriptions/orders/${encodeURIComponent(order.id)}?outlet_id=${encodeURIComponent(order.outlet_id)}`,
      );
      const updated = (res?.order ?? res) as PaymentOrder;
      setActiveOrder(updated);
      if (updated.status === "PAID") {
        showToast(
          updated.kind === "TOPUP"
            ? "Pembayaran diterima! Saldo Anda telah bertambah."
            : "Pembayaran diterima! Membership berhasil diaktifkan.",
        );
      } else {
        showToast(`Status order: ${orderStatusMeta(updated.status).label}`);
      }
      setNonce((n) => n + 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal cek status order.", true);
    } finally {
      setOrderBusy(false);
    }
  }

  async function handleUploadProof() {
    if (!activeOrder || !proofFile) return;
    setOrderBusy(true);
    try {
      const fd = new FormData();
      fd.append("outlet_id", activeOrder.outlet_id);
      fd.append("proof", proofFile);
      if (proofNote.trim()) fd.append("note", proofNote.trim());

      const res = await fetch(
        `/dashboard/api/subscriptions/orders/${encodeURIComponent(activeOrder.id)}/proof`,
        {
          method: "POST",
          body: fd,
        },
      );
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok || json.status === false) {
        throw new Error(String(json.message ?? "Gagal mengunggah bukti transfer."));
      }
      const updated = (json.data ?? activeOrder) as PaymentOrder;
      setActiveOrder(updated);
      setProofFile(null);
      setProofNote("");
      showToast("Bukti transfer terkirim! Menunggu verifikasi admin.");
      setNonce((n) => n + 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mengunggah bukti transfer.", true);
    } finally {
      setOrderBusy(false);
    }
  }

  async function handleCancelOrder(order: PaymentOrder) {
    setOrderBusy(true);
    try {
      await dashFetch(`subscriptions/orders/${encodeURIComponent(order.id)}/cancel`, {
        method: "POST",
        body: JSON.stringify({ outlet_id: order.outlet_id }),
      });
      setActiveOrder(null);
      showToast("Order pembayaran dibatalkan.");
      setNonce((n) => n + 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal membatalkan order.", true);
    } finally {
      setOrderBusy(false);
    }
  }

  function copyText(text: string, key: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(""), 2000);
  }

  const estimatedCheckoutDays = useMemo(() => {
    if (!selectedProduct) return 0;
    const totalNew = (selectedProduct.duration_months + selectedProduct.bonus_months) * 30;
    const carry =
      !isSwitchingPlan && access?.status === "ACTIVE" ? Math.max(0, access.days_left) : 0;
    const extra = isSwitchingPlan ? upgradeQuote?.extra_days ?? 0 : 0;
    return carry + totalNew + extra;
  }, [access?.days_left, access?.status, isSwitchingPlan, selectedProduct, upgradeQuote?.extra_days]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Berlangganan &amp; Saldo
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Kelola paket membership <strong className="text-slate-700">{activeOutlet?.name}</strong>,
            saldo owner, dan pembayaran langsung dari web.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-brand/40 hover:text-brand"
          >
            <History className="h-3.5 w-3.5" />
            Riwayat
          </button>
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            aria-label="Muat ulang"
            className="flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`fixed bottom-5 right-5 z-[80] flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-bold shadow-xl ${
              toast.isError
                ? "border-rose-200 bg-rose-50 text-brand"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {toast.isError ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70 lg:col-span-7" />
          <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70 lg:col-span-5" />
        </div>
      ) : (
        <>
          {/* Baris Atas: Sama Tinggi (items-stretch) + Watermark */}
          <section className="grid grid-cols-1 items-stretch gap-3.5 lg:grid-cols-12">
            <MotionCard index={0} className="lg:col-span-7">
              {(() => {
                const isActive = access?.status === "ACTIVE";
                const isTrial = access?.status === "TRIAL";
                const isSoon = isActive && (access?.days_left ?? 0) <= 7;
                const borderCls = isTrial
                  ? "border-sky-300"
                  : isSoon
                    ? "border-amber-300"
                    : isActive
                      ? "border-emerald-300"
                      : "border-rose-300";
                const iconBoxCls = isTrial
                  ? "bg-sky-50 text-sky-600"
                  : isSoon
                    ? "bg-amber-50 text-amber-600"
                    : isActive
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-rose-50 text-brand";
                const wmColorCls = isTrial
                  ? "text-sky-600"
                  : isSoon
                    ? "text-amber-600"
                    : isActive
                      ? "text-emerald-600"
                      : "text-brand";
                const title = isActive
                  ? `Paket ${access?.plan_nama} aktif`
                  : isTrial
                    ? "Masa coba gratis"
                    : "Membership Anda sudah berakhir";
                const detail = isActive
                  ? access?.expires_at
                    ? `Sampai ${formatDateID(access.expires_at)} · sisa ${access.days_left} hari${isSoon ? " · segera perpanjang" : ""}`
                    : "Masa aktif berjalan"
                  : isTrial
                    ? access?.expires_at
                      ? `Berakhir ${formatDateID(access.expires_at)} · sisa ${access.days_left} hari`
                      : "Coba semua fitur sebelum berlangganan"
                    : "Transaksi dibatasi sementara sampai paket diperpanjang.";

                return (
                  <div
                    className={`relative flex h-full min-h-[92px] items-center gap-3.5 overflow-hidden rounded-2xl border bg-white p-4.5 ${CARD_SHADOW_CLS} ${borderCls}`}
                  >
                    <CardWatermark
                      variant={isActive ? "done" : isTrial ? "clock" : "alert"}
                      className={`pointer-events-none absolute top-1/2 right-2 h-20 w-20 -translate-y-1/2 select-none opacity-[0.06] ${wmColorCls}`}
                    />
                    <span
                      className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconBoxCls}`}
                    >
                      {isActive ? (
                        <CheckCircle2 className="h-6 w-6" />
                      ) : isTrial ? (
                        <Clock className="h-6 w-6" />
                      ) : (
                        <AlertCircle className="h-6 w-6" />
                      )}
                    </span>
                    <div className="relative z-10 min-w-0 flex-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-brand">
                        <Building2 className="h-3.5 w-3.5" />
                        <span className="truncate">{activeOutlet?.name}</span>
                      </div>
                      <div className="font-heading text-base font-extrabold text-slate-900">
                        {title}
                      </div>
                      <div className="mt-0.5 text-xs font-medium text-slate-500">{detail}</div>
                    </div>
                  </div>
                );
              })()}
            </MotionCard>

            {/* Saldo Owner / Wallet Ringkas + Watermark */}
            <MotionCard index={1} className="lg:col-span-5">
              <div
                className={`relative flex h-full min-h-[92px] items-center justify-between gap-3 overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}
              >
                <CardWatermark
                  variant="wallet"
                  className="pointer-events-none absolute top-1/2 right-2 h-20 w-20 -translate-y-1/2 select-none text-slate-900 opacity-[0.045]"
                />
                <div className="relative z-10 flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <Wallet className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-500">Saldo Owner</div>
                    <div className="truncate font-heading text-lg font-extrabold tabular-nums text-slate-900">
                      {formatRp(walletBalance)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setWalletDrawerOpen(true)}
                      className="cursor-pointer text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      Lihat mutasi ›
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canManage}
                  onClick={() => setTopupOpen(true)}
                  className="relative z-10 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Top Up
                </button>
              </div>
            </MotionCard>
          </section>

          {/* Strip Order Menunggu Tindakan (Ringkas 1 baris per order) */}
          {openOrders.length > 0 && (
            <MotionSection delay={0.05} className="space-y-2">
              {openOrders.map((o) => {
                const st = orderStatusMeta(o.status);
                const isTopup = o.kind === "TOPUP";
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      setActiveOrder(o);
                      setProofFile(null);
                      setProofNote("");
                    }}
                    className={`flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/90 bg-amber-50/55 px-4 py-2.5 text-left text-xs transition hover:border-amber-300 ${CARD_SHADOW_CLS}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
                      <span className="font-extrabold text-slate-900">
                        {isTopup
                          ? `Top Up Saldo (${o.method === "MANUAL" ? "Transfer" : "Duitku"})`
                          : `${o.kind === "UPGRADE" ? "Upgrade" : "Paket"} ${planNameOf(o.plan_code)}${o.duration_months > 0 ? ` · ${o.duration_months} bln` : ""}`}
                      </span>
                      <span className="font-bold tabular-nums text-brand">
                        {formatRp(o.amount)}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-500">
                        {o.id}
                      </span>
                    </div>
                    <span className="rounded-lg border border-amber-200 bg-white px-3 py-1 font-bold text-slate-800">
                      Lanjutkan
                    </span>
                  </button>
                );
              })}
            </MotionSection>
          )}

          {/* Upgrade Paket Anda — Nuansa Logam Identik Mobile */}
          {plans.length > 0 && selectedPlan && (
            <MotionSection delay={0.08} className="space-y-4">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-slate-900">
                  Upgrade Paket Anda
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  {minDuration > 1
                    ? `Minimal ${minDuration} bulan, mengikuti langganan terakhir.`
                    : "Setiap paket punya berbagai pilihan durasi."}
                </p>
              </div>

              {/* Tab Paket Logam: PRO | BUSINESS | BASIC */}
              <div
                className={`grid gap-1 rounded-2xl border border-slate-200/85 bg-white p-1 ${CARD_SHADOW_CLS}`}
                style={{ gridTemplateColumns: `repeat(${orderedTabs.length}, minmax(0, 1fr))` }}
              >
                {orderedTabs.map((p) => {
                  const isSel = selectedPlan.code === p.code;
                  const isCur = access?.status === "ACTIVE" && access.plan_code === p.code;
                  return (
                    <button
                      key={p.code}
                      type="button"
                      onClick={() => {
                        setSelectedPlanCode(p.code);
                        const nextPlan = plans.find((x) => x.code === p.code);
                        if (nextPlan && nextPlan.products.length > 0) {
                          const allowed = nextPlan.products.filter(
                            (pr) => pr.duration_months >= minDuration,
                          );
                          const pool = allowed.length > 0 ? allowed : nextPlan.products;
                          if (!pool.some((pr) => pr.duration_months === selectedMonths)) {
                            setSelectedMonths(pool[pool.length - 1].duration_months);
                          }
                        }
                      }}
                      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold tracking-wider uppercase transition ${
                        isSel
                          ? `${toneGradient(p.code)} text-white shadow-md`
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                      }`}
                    >
                      <span>{p.nama}</span>
                      {isCur && (
                        <span
                          className={`h-2 w-2 rounded-full ${isSel ? "bg-white" : "bg-emerald-500"}`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
                {/* Kiri (6 col): Metallic Hero Plan Card + Benefit 2-Kolom + Fitur Dasar Collapsible */}
                <div className="flex flex-col gap-3.5 lg:col-span-6">
                  <div
                    className={`relative flex min-h-[154px] flex-col justify-between overflow-hidden rounded-2xl p-5 text-white shadow-lg ${toneGradient(selectedPlan.code)}`}
                  >
                    <CardWatermark
                      variant="trophy"
                      className="pointer-events-none absolute top-1/2 right-2 h-22 w-22 -translate-y-1/2 select-none text-white opacity-[0.15]"
                    />
                    {/* Garis tren dekoratif samar seperti _TrendLinePainter mobile */}
                    <svg
                      viewBox="0 0 240 120"
                      className="pointer-events-none absolute bottom-0 right-16 h-24 w-48 opacity-20"
                      fill="none"
                    >
                      <path
                        d="M0 108 L48 92 L90 98 L142 62 L185 70 L236 24"
                        stroke="white"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>

                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Trophy className="h-5 w-5 text-white drop-shadow-xs" />
                          <span className="font-heading text-lg font-extrabold tracking-wider uppercase drop-shadow-xs">
                            {selectedPlan.nama}
                          </span>
                        </div>
                        {isCurrentPlan && (
                          <span className="rounded-lg bg-black/20 px-2.5 py-1 text-[11px] font-extrabold text-white backdrop-blur-xs">
                            Paket aktif
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 text-[11px] font-bold tracking-wider uppercase text-white/90">
                        {selectedPlan.max_pegawai === 0
                          ? "KARYAWAN TANPA BATAS"
                          : `HINGGA ${selectedPlan.max_pegawai} KARYAWAN`}{" "}
                        · {availableProducts.length} PILIHAN DURASI
                      </div>

                      <div className="mt-4 flex flex-wrap items-baseline gap-2">
                        <span className="font-heading text-2xl font-extrabold tabular-nums drop-shadow-xs">
                          {selectedProduct && selectedProduct.price_idr > 0
                            ? formatRp(selectedProduct.price_idr)
                            : "Harga belum tersedia"}
                        </span>
                        {selectedProduct && (
                          <span className="text-xs font-medium text-white/90">
                            / {selectedProduct.duration_months} bln
                            {selectedProduct.bonus_months > 0
                              ? ` +${selectedProduct.bonus_months} bonus`
                              : ""}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Benefit Paket — 2 Kolom Ringkas + Fitur Dasar Collapsible */}
                  <div
                    className={`flex flex-1 flex-col rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-heading text-sm font-extrabold text-slate-900">
                        <Sparkles className="h-4 w-4 text-amber-500" />
                        <span>Benefit Paket {selectedPlan.nama}</span>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                        {selectedPlan.features.length} / {allFeatureKeys.length} fitur
                      </span>
                    </div>
                    {selectedPlan.deskripsi && (
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        {selectedPlan.deskripsi}
                      </p>
                    )}

                    <div className="mt-3 grid grid-cols-1 gap-x-3 gap-y-2 text-xs sm:grid-cols-2">
                      {allFeatureKeys.map((key) => {
                        const included = selectedPlan.features.includes(key);
                        return (
                          <div
                            key={key}
                            className={`flex items-center gap-2 ${
                              included
                                ? "font-semibold text-slate-800"
                                : "text-slate-400 line-through"
                            }`}
                          >
                            <span
                              className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full ${
                                included
                                  ? "bg-emerald-100 text-emerald-600"
                                  : "bg-slate-100 text-slate-400"
                              }`}
                            >
                              {included ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                            </span>
                            <span className="leading-snug">{FEATURE_LABELS[key]}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-auto border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => setShowCoreBenefits((v) => !v)}
                        className="flex w-full cursor-pointer items-center justify-between text-[11.5px] font-bold text-slate-500 transition hover:text-slate-800"
                      >
                        <span>Sudah termasuk {CORE_BENEFITS.length} fitur dasar</span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${showCoreBenefits ? "rotate-180" : ""}`}
                        />
                      </button>
                      {showCoreBenefits && (
                        <ul className="mt-2.5 grid grid-cols-1 gap-1.5 text-[11.5px] font-medium text-slate-500 sm:grid-cols-2">
                          {CORE_BENEFITS.map((b) => (
                            <li key={b} className="flex items-center gap-1.5">
                              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>

                {/* Kanan (6 col): Pilih Durasi + CTA Bar sejajar bawah (mt-auto) + Trust Row */}
                <div className="flex flex-col gap-3 lg:col-span-6">
                  <div className="font-heading text-sm font-extrabold text-slate-900">
                    Pilih durasi
                  </div>

                  <div className="space-y-2.5">
                    {availableProducts.map((pr) => {
                      const active = selectedProduct?.product_id === pr.product_id;
                      const totalM = pr.duration_months + pr.bonus_months;
                      const saving = calcSavingPercent(selectedPlan, pr);
                      const perMonth = pr.price_idr > 0 ? Math.round(pr.price_idr / totalM) : 0;
                      return (
                        <button
                          key={pr.product_id}
                          type="button"
                          onClick={() => setSelectedMonths(pr.duration_months)}
                          className={`relative flex min-h-[78px] w-full cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-2xl border p-4 text-left transition ${CARD_SHADOW_CLS} ${
                            active
                              ? `ring-2 ${toneBorder(selectedPlan.code)}`
                              : "border-slate-200/85 bg-white hover:border-slate-300"
                          }`}
                        >
                          <CardWatermark
                            variant="calendar"
                            className="pointer-events-none absolute top-1/2 right-2 h-15 w-15 -translate-y-1/2 select-none text-slate-900 opacity-[0.04]"
                          />
                          <div className="relative z-10 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-heading text-base font-extrabold text-slate-900">
                                {pr.duration_months} Bulan
                              </span>
                              {pr.bonus_months > 0 && (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-700">
                                  +{pr.bonus_months} Bln
                                </span>
                              )}
                              {(pr.badge || saving > 0) && (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                                    pr.badge === "BEST_SELLER"
                                      ? "bg-brand text-white"
                                      : pr.badge === "RECOMMENDED"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-emerald-50 text-emerald-700"
                                  }`}
                                >
                                  {pr.badge === "BEST_SELLER"
                                    ? "Terlaris"
                                    : pr.badge === "RECOMMENDED"
                                      ? "Rekomendasi"
                                      : `Hemat ${saving}%`}
                                </span>
                              )}
                            </div>
                            {perMonth > 0 && totalM > 1 && (
                              <div className="mt-0.5 text-xs font-medium text-slate-500">
                                Setara {formatRp(perMonth)} / bulan
                              </div>
                            )}
                          </div>

                          <div className="relative z-10 shrink-0 text-right">
                            {pr.compare_price_idr > pr.price_idr && pr.price_idr > 0 && (
                              <div className="text-[11px] font-medium text-slate-400 line-through">
                                {formatRp(pr.compare_price_idr)}
                              </div>
                            )}
                            <div className="font-heading text-lg font-extrabold tabular-nums text-slate-900">
                              {pr.price_idr > 0 ? formatRp(pr.price_idr) : "Hubungi Admin"}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Ringkasan CTA Bar Bergaya Mobile — Sejajar Bawah (mt-auto) */}
                  <div className="mt-auto space-y-2.5 pt-1">
                    <div
                      className={`relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}
                    >
                      <CardWatermark
                        variant="wallet"
                        className="pointer-events-none absolute top-1/2 right-2 h-16 w-16 -translate-y-1/2 select-none text-slate-900 opacity-[0.045]"
                      />
                      <div className="relative z-10">
                        <div className="text-xs font-semibold text-slate-500">
                          {selectedPlan.nama.toUpperCase()} ·{" "}
                          {selectedProduct ? `${selectedProduct.duration_months} bln` : ""}
                          {selectedProduct && selectedProduct.bonus_months > 0
                            ? ` +${selectedProduct.bonus_months} bonus`
                            : ""}
                        </div>
                        <div className="font-heading text-2xl font-extrabold tabular-nums text-slate-900">
                          {selectedProduct && selectedProduct.price_idr > 0
                            ? formatRp(selectedProduct.price_idr)
                            : "—"}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canManage || !selectedProduct || selectedProduct.price_idr <= 0}
                        onClick={() => void handleOpenCheckout()}
                        className={`relative z-10 cursor-pointer rounded-xl px-6 py-3 text-xs font-extrabold text-white shadow-md transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 ${toneGradient(selectedPlan.code)}`}
                      >
                        {!canManage
                          ? "Tanpa Izin Membership"
                          : isCurrentPlan
                            ? "Perpanjang"
                            : "Beli sekarang"}
                      </button>
                    </div>

                    {/* Catatan Kepercayaan Ringkas */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11.5px] font-medium text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <RefreshCw className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        Tidak diperpanjang otomatis
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        Saldo Owner · QRIS/VA · Transfer Bank
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </MotionSection>
          )}
        </>
      )}

      {/* Modal Checkout */}
      <AnimatePresence>
        {checkoutOpen && selectedPlan && selectedProduct && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          >
            <motion.button
              type="button"
              aria-label="Tutup checkout"
              onClick={() => !checkoutLoading && setCheckoutOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 cursor-pointer bg-slate-900/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <h3 className="font-heading text-base font-extrabold text-slate-900">
                    Konfirmasi Pembelian
                  </h3>
                  <p className="text-xs font-medium text-slate-500">{activeOutlet?.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="dash-scroll max-h-[70vh] space-y-4 overflow-y-auto p-5 text-xs">
                <div className="space-y-1.5 rounded-xl bg-slate-50 p-3.5">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>Paket</span>
                    <span>
                      {selectedPlan.nama}
                      {!useRemainder &&
                        ` · ${selectedProduct.duration_months + selectedProduct.bonus_months} bulan`}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Estimasi Aktif Hingga</span>
                    <span className="font-bold text-emerald-700">
                      {useRemainder && access?.expires_at
                        ? formatDateID(access.expires_at)
                        : calcEstimatedEnd(estimatedCheckoutDays)}
                    </span>
                  </div>
                </div>

                {isSwitchingPlan && upgradeQuote && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-blue-900">
                    {upgradeQuote.downgrade ? (
                      <span className="font-semibold">
                        Paket {access?.plan_nama} masih aktif. Tidak bisa turun paket sebelum masa
                        aktif berakhir.
                      </span>
                    ) : upgradeQuote.extra_days > 0 ? (
                      <span>
                        Sisa {upgradeQuote.remaining_days} hari paket {access?.plan_nama}{" "}
                        dikonversi menjadi <strong>+{upgradeQuote.extra_days} hari</strong> paket{" "}
                        {selectedPlan.nama}.
                      </span>
                    ) : (
                      <span>Masa aktif paket {selectedPlan.nama} dihitung mulai hari ini.</span>
                    )}
                  </div>
                )}

                {isSwitchingPlan && remainderQuote?.available && remainderQuote.amount > 0 && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                    <input
                      type="checkbox"
                      checked={useRemainder}
                      onChange={(e) => setUseRemainder(e.target.checked)}
                      className="mt-0.5 accent-brand"
                    />
                    <div>
                      <div className="font-bold text-amber-900">
                        Upgrade sisa masa aktif saja ({formatRp(remainderQuote.amount)})
                      </div>
                      <div className="text-[11px] text-amber-800">
                        Bayar selisih untuk sisa {remainderQuote.remaining_days} hari, tanggal
                        berakhir tetap sama.
                      </div>
                    </div>
                  </label>
                )}

                <div className="space-y-2">
                  <div className="font-bold text-slate-800">Pilih Metode Pembayaran</div>

                  <button
                    type="button"
                    onClick={() => setCheckoutMethod("WALLET")}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl border p-3 text-left transition ${
                      checkoutMethod === "WALLET"
                        ? "border-brand bg-rose-50/45 ring-1 ring-brand/20"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Wallet className="h-4.5 w-4.5 text-emerald-600" />
                      <div>
                        <div className="font-bold text-slate-900">Saldo Owner</div>
                        <div className="text-[11px] text-slate-500">
                          Tersedia {formatRp(walletBalance)} · Aktif instan
                        </div>
                      </div>
                    </div>
                    {checkoutMethod === "WALLET" && <Check className="h-4 w-4 text-brand" />}
                  </button>

                  {payOptions.duitku_enabled && (
                    <button
                      type="button"
                      onClick={() => setCheckoutMethod("DUITKU")}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl border p-3 text-left transition ${
                        checkoutMethod === "DUITKU"
                          ? "border-brand bg-rose-50/45 ring-1 ring-brand/20"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <CreditCard className="h-4.5 w-4.5 text-blue-600" />
                        <div>
                          <div className="font-bold text-slate-900">Pembayaran Online (Duitku)</div>
                          <div className="text-[11px] text-slate-500">
                            QRIS, Virtual Account, E-Wallet · Verifikasi otomatis
                          </div>
                        </div>
                      </div>
                      {checkoutMethod === "DUITKU" && <Check className="h-4 w-4 text-brand" />}
                    </button>
                  )}

                  {payOptions.manual_enabled && (
                    <button
                      type="button"
                      onClick={() => setCheckoutMethod("MANUAL")}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl border p-3 text-left transition ${
                        checkoutMethod === "MANUAL"
                          ? "border-brand bg-rose-50/45 ring-1 ring-brand/20"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Landmark className="h-4.5 w-4.5 text-amber-600" />
                        <div>
                          <div className="font-bold text-slate-900">Transfer Bank Manual</div>
                          <div className="text-[11px] text-slate-500">
                            Transfer + unggah bukti, diverifikasi admin
                          </div>
                        </div>
                      </div>
                      {checkoutMethod === "MANUAL" && <Check className="h-4 w-4 text-brand" />}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3.5">
                <div>
                  <div className="text-[11px] font-medium text-slate-500">Total Bayar</div>
                  <div className="font-heading text-lg font-extrabold tabular-nums text-brand">
                    {formatRp(
                      useRemainder && remainderQuote?.available
                        ? remainderQuote.amount
                        : selectedProduct.price_idr,
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={checkoutLoading}
                  onClick={() => void handleSubmitCheckout()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-dark disabled:opacity-60"
                >
                  {checkoutLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lanjutkan Bayar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Top Up Saldo (komponen reusable bersama Dashboard) */}
      <SubscriptionQuickModal
        open={topupOpen}
        onClose={() => setTopupOpen(false)}
        outletId={outletId}
        outletName={activeOutlet?.name}
        canManage={canManage}
        initialTab="topup"
        hideTabBar
        onChanged={() => setNonce((n) => n + 1)}
        onToast={showToast}
      />

      {/* Modal Detail Order Pembayaran (Transfer Manual / Duitku) */}
      <AnimatePresence>
        {activeOrder && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[75] flex items-center justify-center p-4"
          >
            <motion.button
              type="button"
              aria-label="Tutup detail order"
              onClick={() => !orderBusy && setActiveOrder(null)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 cursor-pointer bg-slate-900/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-base font-extrabold text-slate-900">
                      {activeOrder.method === "MANUAL" ? "Transfer Bank" : "Pembayaran Online"}
                    </h3>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${orderStatusMeta(activeOrder.status).cls}`}
                    >
                      {orderStatusMeta(activeOrder.status).label}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] font-semibold text-slate-500">
                    {activeOrder.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveOrder(null)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="dash-scroll max-h-[72vh] space-y-4 overflow-y-auto p-5 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-rose-50/70 p-4">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-600">
                      Total yang Harus Dibayar
                    </div>
                    <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-brand">
                      {formatRp(activeOrder.amount)}
                    </div>
                    {activeOrder.unique_code > 0 && (
                      <div className="text-[11px] font-medium text-slate-600">
                        Termasuk kode unik <strong>+{activeOrder.unique_code}</strong> agar mudah
                        diverifikasi.
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(String(activeOrder.amount), "amount")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 font-bold text-brand"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedKey === "amount" ? "Disalin!" : "Salin"}
                  </button>
                </div>

                {activeOrder.expires_at && activeOrder.status === "PENDING" && (
                  <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-slate-600">
                    <Clock className="h-4 w-4 text-amber-500" />
                    <span>
                      Batas waktu pembayaran:{" "}
                      <strong>{formatDateTimeID(activeOrder.expires_at)}</strong>
                    </span>
                  </div>
                )}

                {activeOrder.reject_reason && activeOrder.status === "REJECTED" && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 font-medium text-brand">
                    <strong>Alasan penolakan:</strong> {activeOrder.reject_reason}. Silakan unggah
                    ulang bukti transfer yang jelas.
                  </div>
                )}

                {/* Transfer Manual: daftar rekening + upload bukti */}
                {activeOrder.method === "MANUAL" && (
                  <div className="space-y-3">
                    {payOptions.bank_accounts.length > 0 && (
                      <div className="space-y-2">
                        <div className="font-bold text-slate-800">Rekening Tujuan Transfer</div>
                        {payOptions.bank_accounts.map((acc) => (
                          <div
                            key={`${acc.bank}-${acc.number}`}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3"
                          >
                            <div className="flex items-center gap-3">
                              <PaymentMethodLogo name={acc.bank} size="md" />
                              <div>
                                <div className="font-extrabold text-slate-900">{acc.bank}</div>
                                <div className="font-mono text-sm font-bold text-slate-800">
                                  {acc.number}
                                </div>
                                <div className="text-[11px] text-slate-500">a.n. {acc.name}</div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyText(acc.number, acc.number)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-brand/40 hover:text-brand"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              {copiedKey === acc.number ? "Disalin!" : "Salin"}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {["PENDING", "REJECTED", "EXPIRED", "CANCELLED"].includes(
                      activeOrder.status.toUpperCase(),
                    ) && (
                      <div className="space-y-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-4">
                        <div className="font-bold text-slate-800">
                          {["EXPIRED", "CANCELLED"].includes(activeOrder.status.toUpperCase())
                            ? "Terlanjur transfer? Unggah bukti susulan"
                            : "Unggah Bukti Transfer"}
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                          className="block w-full text-xs text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                        />
                        <input
                          type="text"
                          value={proofNote}
                          onChange={(e) => setProofNote(e.target.value)}
                          placeholder="Catatan opsional (mis. nama pengirim)"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand"
                        />
                        <button
                          type="button"
                          disabled={!proofFile || orderBusy}
                          onClick={() => void handleUploadProof()}
                          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 font-bold text-white transition hover:bg-brand-dark disabled:opacity-50"
                        >
                          {orderBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          Kirim Bukti Transfer
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Duitku Online Payment */}
                {activeOrder.method === "DUITKU" && activeOrder.redirect_url && (
                  <a
                    href={activeOrder.redirect_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-extrabold text-white transition hover:bg-blue-700"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Buka Halaman Pembayaran Duitku
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                {(activeOrder.status === "PENDING" || activeOrder.status === "REJECTED") ? (
                  <button
                    type="button"
                    disabled={orderBusy}
                    onClick={() => void handleCancelOrder(activeOrder)}
                    className="cursor-pointer rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-brand hover:bg-rose-50"
                  >
                    Batalkan Order
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={orderBusy}
                    onClick={() => void handleRefreshOrder(activeOrder)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:border-brand/40"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${orderBusy ? "animate-spin" : ""}`} />
                    Cek Status
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Drawer Riwayat Langganan */}
      <AnimatePresence>
        {historyOpen && (
          <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true">
            <motion.button
              type="button"
              aria-label="Tutup riwayat"
              onClick={() => setHistoryOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 cursor-pointer bg-slate-900/40 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <h3 className="font-heading text-base font-extrabold text-slate-900">
                  Riwayat Langganan
                </h3>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="dash-scroll flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
                {history.length === 0 ? (
                  <div className="py-10 text-center text-slate-400">
                    Belum ada riwayat langganan untuk outlet ini.
                  </div>
                ) : (
                  history.map((h, idx) => (
                    <div
                      key={`${h.plan_code}-${idx}`}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-heading font-extrabold text-slate-900">
                          {h.duration_months > 0
                            ? `${planNameOf(h.plan_code)} · ${h.duration_months} bulan`
                            : h.is_upgrade
                              ? `Upgrade ke ${planNameOf(h.plan_code)}`
                              : planNameOf(h.plan_code)}
                        </div>
                        <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {h.store || "MANUAL"}
                        </span>
                      </div>
                      {h.period_start && h.period_end && (
                        <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                          <CalendarDays className="h-3.5 w-3.5" />
                          <span>
                            {formatDateID(h.period_start)} – {formatDateID(h.period_end)}
                          </span>
                        </div>
                      )}
                      {typeof h.amount_paid === "number" && h.amount_paid > 0 && (
                        <div className="mt-1 font-bold tabular-nums text-emerald-700">
                          {formatRp(h.amount_paid)}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Drawer Mutasi Saldo Owner */}
      <AnimatePresence>
        {walletDrawerOpen && (
          <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true">
            <motion.button
              type="button"
              aria-label="Tutup mutasi saldo"
              onClick={() => setWalletDrawerOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 cursor-pointer bg-slate-900/40 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div>
                  <h3 className="font-heading text-base font-extrabold text-slate-900">
                    Mutasi Saldo Owner
                  </h3>
                  <p className="text-xs font-medium text-slate-500">
                    Saldo: {formatRp(walletBalance)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWalletDrawerOpen(false)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="dash-scroll flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
                {walletEntries.length === 0 ? (
                  <div className="py-10 text-center text-slate-400">
                    Belum ada riwayat mutasi saldo.
                  </div>
                ) : (
                  walletEntries.map((e) => {
                    const isPlus = e.amount >= 0;
                    return (
                      <div
                        key={String(e.id)}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              isPlus
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-rose-50 text-brand"
                            }`}
                          >
                            {isPlus ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-bold text-slate-900">{e.note}</div>
                            <div className="text-[10.5px] font-medium text-slate-500">
                              {e.created_at ? formatDateTimeID(e.created_at) : ""} · Saldo{" "}
                              {formatRp(e.balance_after)}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 font-heading font-extrabold tabular-nums ${
                            isPlus ? "text-emerald-600" : "text-brand"
                          }`}
                        >
                          {isPlus ? "+" : ""}
                          {formatRp(e.amount)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-right">
                <span className="text-[11px] font-medium text-slate-500">
                  {formatNumber(walletEntries.length)} mutasi terakhir
                </span>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
