"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Landmark,
  Loader2,
  RefreshCw,
  Upload,
  Wallet,
  X,
} from "lucide-react";

import { CardWatermark } from "@/components/dashboard/LaundryWatermark";
import PlanActiveDialog, { loadPlanActivation, type PlanActivation } from "@/components/dashboard/PlanActiveDialog";
import PaymentMethodLogo from "@/components/dashboard/PaymentMethodLogo";
import {
  dashFetch,
  formatDateID,
  formatDateTimeID,
  formatRp,
  pickNumber,
  pickString,
} from "@/lib/dashboard/client";

export type QuickPlanProduct = {
  product_id: string;
  plan_code: string;
  duration_months: number;
  bonus_months: number;
  price_idr: number;
  compare_price_idr: number;
  badge: string;
};

export type QuickSubscriptionPlan = {
  code: string;
  nama: string;
  deskripsi: string;
  features: string[];
  max_pegawai: number;
  products: QuickPlanProduct[];
};

export type QuickOutletAccess = {
  outlet_id: string;
  status: string;
  plan_code: string;
  plan_nama: string;
  features: string[];
  max_pegawai: number;
  expires_at: string | null;
  days_left: number;
  can_transact: boolean;
};

export type QuickBankAccount = {
  bank: string;
  number: string;
  name: string;
};

export type QuickPaymentOptions = {
  duitku_enabled: boolean;
  manual_enabled: boolean;
  bank_accounts: QuickBankAccount[];
};

export type QuickPaymentOrder = {
  id: string;
  outlet_id: string;
  product_id: string;
  plan_code: string;
  duration_months: number;
  base_amount: number;
  unique_code: number;
  bonus: number;
  amount: number;
  kind: string;
  method: string;
  status: string;
  redirect_url?: string;
  proof_url?: string;
  proof_note?: string;
  reject_reason?: string;
  expires_at?: string;
  paid_at?: string;
  created_at?: string;
};

export type QuickTopupPackage = {
  id: string | number;
  name?: string;
  label?: string;
  amount: number;
  bonus: number;
  badge?: string;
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
};

type ModalTab = "plan" | "topup";
type CheckoutMethod = "WALLET" | "MANUAL" | "DUITKU";

const TOPUP_CUSTOM_ID = "CUSTOM";
const TOPUP_CUSTOM_MIN = 50_000;
const TOPUP_CUSTOM_MAX = 50_000_000;
const TOPUP_CUSTOM_STEP = 1_000;

export function toneGradient(code: string): string {
  switch (code.toUpperCase()) {
    case "BASIC":
      return "bg-[linear-gradient(135deg,#8E3410_0%,#B0531F_40%,#C9763E_66%,#B4501E_84%,#8A2E0E_100%)]";
    case "BUSINESS":
      return "bg-[linear-gradient(135deg,#5E5748_0%,#746C5B_40%,#A79F8C_66%,#7D7462_84%,#5A5344_100%)]";
    default:
      return "bg-[linear-gradient(135deg,#8A6206_0%,#A77D10_40%,#D8AE3C_66%,#B8860B_84%,#7F5A05_100%)]";
  }
}

export function toneBorder(code: string): string {
  switch (code.toUpperCase()) {
    case "BASIC":
      return "border-[#B0531F] bg-[#B0531F]/8 ring-[#B0531F]/20";
    case "BUSINESS":
      return "border-[#746C5B] bg-[#746C5B]/8 ring-[#746C5B]/20";
    default:
      return "border-[#B8860B] bg-[#B8860B]/10 ring-[#B8860B]/20";
  }
}

export function normalizePlans(raw: unknown): QuickSubscriptionPlan[] {
  const arr = Array.isArray(raw) ? (raw as Record<string, unknown>[]) : [];
  return arr.map((p) => {
    const prodsRaw = Array.isArray(p.products) ? (p.products as Record<string, unknown>[]) : [];
    const products: QuickPlanProduct[] = prodsRaw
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

export function unwrapWalletResponse(raw: Record<string, unknown> | null): {
  balance: number;
  packages: QuickTopupPackage[];
  entries: Record<string, unknown>[];
  paymentOptions: QuickPaymentOptions | null;
} {
  if (!raw) {
    return { balance: 0, packages: [], entries: [], paymentOptions: null };
  }
  const w = (raw.wallet && typeof raw.wallet === "object"
    ? (raw.wallet as Record<string, unknown>)
    : raw) as Record<string, unknown>;
  const po =
    raw.payment_options && typeof raw.payment_options === "object"
      ? (raw.payment_options as Record<string, unknown>)
      : null;

  return {
    balance: pickNumber(w, ["balance"]),
    packages: Array.isArray(w.packages) ? (w.packages as QuickTopupPackage[]) : [],
    entries: Array.isArray(w.entries) ? (w.entries as Record<string, unknown>[]) : [],
    paymentOptions: po
      ? {
          duitku_enabled: Boolean(po.duitku_enabled),
          manual_enabled: Boolean(po.manual_enabled),
          bank_accounts: Array.isArray(po.bank_accounts)
            ? (po.bank_accounts as QuickBankAccount[])
            : [],
        }
      : null,
  };
}

export function unwrapOrderResponse(raw: unknown): {
  order: QuickPaymentOrder;
  bankAccounts?: QuickBankAccount[];
  access?: QuickOutletAccess;
} {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const order = (obj.order && typeof obj.order === "object"
    ? obj.order
    : obj) as QuickPaymentOrder;
  const bankAccounts = Array.isArray(obj.bank_accounts)
    ? (obj.bank_accounts as QuickBankAccount[])
    : undefined;
  const access =
    obj.access && typeof obj.access === "object"
      ? (obj.access as QuickOutletAccess)
      : undefined;
  return { order, bankAccounts, access };
}

export function orderStatusMeta(status: string, method?: string): { label: string; cls: string } {
  const isManual = (method ?? "").toUpperCase() === "MANUAL";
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
      return { label: "Dana Dikembalikan", cls: "bg-blue-50 text-blue-700 border-blue-200" };
    default:
      return {
        label: isManual ? "Menunggu Transfer" : "Menunggu Pembayaran",
        cls: "bg-blue-50 text-blue-700 border-blue-200",
      };
  }
}

function isRecentlyExpiredOrder(order: QuickPaymentOrder): boolean {
  if (order.status.toUpperCase() !== "EXPIRED" || !order.expires_at) return false;
  const due = Date.parse(order.expires_at);
  if (!Number.isFinite(due)) return false;
  const diff = Date.now() - due;
  return diff >= 0 && diff < 24 * 60 * 60 * 1000;
}

function shortNominalLabel(v: number): string {
  if (v >= 1_000_000 && v % 100_000 === 0) {
    const jt = v / 1_000_000;
    const text = Number.isInteger(jt) ? String(jt) : jt.toFixed(1).replace(".", ",");
    return `${text} jt`;
  }
  if (v >= 1_000 && v % 1_000 === 0) {
    return `${Math.round(v / 1_000)} rb`;
  }
  return formatRp(v);
}

function formatThousandsInput(digits: string): string {
  const clean = digits.replace(/\D/g, "");
  if (!clean) return "";
  return Number(clean).toLocaleString("id-ID");
}

type Props = {
  open: boolean;
  onClose: () => void;
  outletId: string;
  outletName?: string;
  canManage: boolean;
  initialTab?: ModalTab;
  hideTabBar?: boolean;
  onChanged?: () => void;
  onToast?: (msg: string, isError?: boolean) => void;
};

export default function SubscriptionQuickModal(props: Props) {
  return (
    <AnimatePresence>
      {props.open && (
        <SubscriptionQuickModalBody
          key={`${props.outletId}-${props.initialTab ?? "plan"}-${props.hideTabBar ? "single" : "dual"}`}
          {...props}
        />
      )}
    </AnimatePresence>
  );
}

function SubscriptionQuickModalBody({
  onClose,
  outletId,
  outletName,
  canManage,
  initialTab = "plan",
  hideTabBar = false,
  onChanged,
  onToast,
}: Props) {
  const [tab, setTab] = useState<ModalTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [localMsg, setLocalMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  const [access, setAccess] = useState<QuickOutletAccess | null>(null);
  const [plans, setPlans] = useState<QuickSubscriptionPlan[]>([]);
  const [minDuration, setMinDuration] = useState(1);
  const [payOptions, setPayOptions] = useState<QuickPaymentOptions>({
    duitku_enabled: false,
    manual_enabled: false,
    bank_accounts: [],
  });
  const [walletBalance, setWalletBalance] = useState(0);
  const [topupPackages, setTopupPackages] = useState<QuickTopupPackage[]>([]);
  const [orders, setOrders] = useState<QuickPaymentOrder[]>([]);

  // Plan selector state
  const [selectedPlanCode, setSelectedPlanCode] = useState("");
  const [selectedMonths, setSelectedMonths] = useState(12);
  const [planPayMethod, setPlanPayMethod] = useState<CheckoutMethod>("MANUAL");
  const [quoteBundle, setQuoteBundle] = useState<{
    key: string;
    upgrade: UpgradeQuote | null;
    remainder: RemainderQuote | null;
  } | null>(null);
  const [useRemainder, setUseRemainder] = useState(false);

  // Topup state (persis _TopupSheet mobile: 1 grid paket + "Nominal lain")
  const [selectedTopupPkgId, setSelectedTopupPkgId] = useState<string>("");
  const [customDigits, setCustomDigits] = useState("100000");
  const [topupMethod, setTopupMethod] = useState<"MANUAL" | "DUITKU">("MANUAL");

  // Active order step (after creating or resuming order)
  const [activeOrder, setActiveOrder] = useState<QuickPaymentOrder | null>(null);
  const [activation, setActivation] = useState<PlanActivation | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofNote, setProofNote] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const notify = useCallback(
    (text: string, isError = false) => {
      setLocalMsg({ text, isError });
      onToast?.(text, isError);
      window.setTimeout(() => setLocalMsg((cur) => (cur?.text === text ? null : cur)), 4200);
    },
    [onToast],
  );

  const fetchModalData = useCallback(async () => {
    if (!outletId) return null;
    const qs = `outlet_id=${encodeURIComponent(outletId)}`;
    const [plansRes, statusRes, optsRes, minRes, walletRes, ordersRes] = await Promise.all([
      dashFetch<unknown>("subscriptions/plans").catch(() => []),
      dashFetch<Record<string, unknown>>(`subscriptions/status?${qs}`).catch(() => null),
      dashFetch<QuickPaymentOptions>("subscriptions/payment-options").catch(() => null),
      dashFetch<unknown>(`subscriptions/min-duration?${qs}`).catch(() => null),
      dashFetch<Record<string, unknown>>(`subscriptions/wallet?${qs}`).catch(() => null),
      dashFetch<Record<string, unknown>>(`subscriptions/orders?${qs}`).catch(() => null),
    ]);
    return { plansRes, statusRes, optsRes, minRes, walletRes, ordersRes };
  }, [outletId]);

  const applyModalData = useCallback(
    (res: NonNullable<Awaited<ReturnType<typeof fetchModalData>>>) => {
      const normPlans = normalizePlans(res.plansRes);
      setPlans(normPlans);

      const acc = (res.statusRes?.access ?? null) as QuickOutletAccess | null;
      setAccess(acc);

      const w = unwrapWalletResponse(res.walletRes);
      setWalletBalance(w.balance);
      setTopupPackages(w.packages);
      setSelectedTopupPkgId((prev) => {
        if (prev === TOPUP_CUSTOM_ID) return prev;
        if (prev && w.packages.some((p) => String(p.id) === prev)) return prev;
        if (w.packages.length > 0) {
          // Mobile default: pilih paket kedua bila ada (>1), else pertama
          return String(w.packages[w.packages.length > 1 ? 1 : 0].id);
        }
        return TOPUP_CUSTOM_ID;
      });

      const ordersArr = Array.isArray(res.ordersRes?.orders)
        ? (res.ordersRes.orders as QuickPaymentOrder[])
        : Array.isArray(res.ordersRes)
          ? (res.ordersRes as QuickPaymentOrder[])
          : [];
      setOrders(ordersArr);

      const ordersBanks = Array.isArray(res.ordersRes?.bank_accounts)
        ? (res.ordersRes.bank_accounts as QuickBankAccount[])
        : [];

      const baseOpts: QuickPaymentOptions = w.paymentOptions ?? res.optsRes ?? {
        duitku_enabled: false,
        manual_enabled: false,
        bank_accounts: [],
      };
      const mergedOpts: QuickPaymentOptions = {
        duitku_enabled: baseOpts.duitku_enabled,
        manual_enabled: baseOpts.manual_enabled,
        bank_accounts:
          baseOpts.bank_accounts.length > 0 ? baseOpts.bank_accounts : ordersBanks,
      };
      setPayOptions(mergedOpts);

      // Mobile order: Transfer bank urutan pertama, lalu Duitku
      setTopupMethod((prev) => {
        if (prev === "MANUAL" && mergedOpts.manual_enabled) return "MANUAL";
        if (prev === "DUITKU" && mergedOpts.duitku_enabled) return "DUITKU";
        return mergedOpts.manual_enabled ? "MANUAL" : "DUITKU";
      });

      const minVal =
        typeof res.minRes === "number"
          ? res.minRes
          : pickNumber(res.minRes, ["min_duration_months", "min_months", "months"]) || 1;
      setMinDuration(minVal);

      setSelectedPlanCode((prev) => {
        if (prev && normPlans.some((p) => p.code === prev)) return prev;
        if (acc?.status === "ACTIVE" && normPlans.some((p) => p.code === acc.plan_code)) {
          return acc.plan_code;
        }
        return normPlans.find((p) => p.code === "PRO")?.code ?? normPlans[0]?.code ?? "";
      });

      setPlanPayMethod((prev) => {
        if (prev === "WALLET" && w.balance > 0) return "WALLET";
        if (prev === "MANUAL" && mergedOpts.manual_enabled) return "MANUAL";
        if (prev === "DUITKU" && mergedOpts.duitku_enabled) return "DUITKU";
        if (mergedOpts.manual_enabled) return "MANUAL";
        if (mergedOpts.duitku_enabled) return "DUITKU";
        return "WALLET";
      });
    },
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchModalData();
      if (res) applyModalData(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memuat data paket & saldo.", true);
    } finally {
      setLoading(false);
    }
  }, [applyModalData, fetchModalData, notify]);

  useEffect(() => {
    let alive = true;
    fetchModalData()
      .then((res) => {
        if (alive && res) applyModalData(res);
      })
      .catch((err) => {
        if (alive) {
          notify(err instanceof Error ? err.message : "Gagal memuat data paket & saldo.", true);
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [applyModalData, fetchModalData, notify]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const orderedTabs = useMemo(() => [...plans].reverse(), [plans]); // PRO | BUSINESS | BASIC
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
  }, [minDuration, selectedPlan]);

  const selectedProduct = useMemo(
    () =>
      availableProducts.find((p) => p.duration_months === selectedMonths) ??
      availableProducts[0] ??
      null,
    [availableProducts, selectedMonths],
  );

  const isCurrentPlan = access?.status === "ACTIVE" && access.plan_code === selectedPlan?.code;
  const isSwitchingPlan = Boolean(
    access?.status === "ACTIVE" && selectedPlan && access.plan_code !== selectedPlan.code,
  );

  const quoteKey =
    tab === "plan" && isSwitchingPlan && selectedPlan && selectedProduct && outletId
      ? `${outletId}:${selectedPlan.code}:${selectedProduct.product_id}`
      : "";

  const upgradeQuote = quoteKey && quoteBundle?.key === quoteKey ? quoteBundle.upgrade : null;
  const remainderQuote = quoteKey && quoteBundle?.key === quoteKey ? quoteBundle.remainder : null;

  useEffect(() => {
    if (!quoteKey || !selectedPlan || !selectedProduct || !outletId) return;
    let alive = true;
    Promise.all([
      dashFetch<UpgradeQuote>(
        `subscriptions/upgrade-quote?outlet_id=${encodeURIComponent(outletId)}&product_id=${encodeURIComponent(selectedProduct.product_id)}`,
      ).catch(() => null),
      dashFetch<RemainderQuote>(
        `subscriptions/upgrade-remainder?outlet_id=${encodeURIComponent(outletId)}&to_plan=${encodeURIComponent(selectedPlan.code)}`,
      ).catch(() => null),
    ]).then(([q, rem]) => {
      if (!alive) return;
      setQuoteBundle({ key: quoteKey, upgrade: q, remainder: rem });
    });
    return () => {
      alive = false;
    };
  }, [outletId, quoteKey, selectedPlan, selectedProduct]);

  const openTopupOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.kind.toUpperCase() === "TOPUP" &&
          (["PENDING", "WAITING_REVIEW", "REJECTED"].includes(o.status.toUpperCase()) ||
            isRecentlyExpiredOrder(o)),
      ),
    [orders],
  );

  // Selected top up nominal calculation (identical to _TopupSheet mobile)
  const isTopupCustom = selectedTopupPkgId === TOPUP_CUSTOM_ID || topupPackages.length === 0;
  const customAmountNum = Number(customDigits.replace(/\D/g, "") || 0);
  const selectedTopupPkg = useMemo(() => {
    if (isTopupCustom) {
      return {
        id: TOPUP_CUSTOM_ID,
        amount: customAmountNum,
        bonus: 0,
      };
    }
    return (
      topupPackages.find((p) => String(p.id) === selectedTopupPkgId) ??
      topupPackages[0] ?? {
        id: TOPUP_CUSTOM_ID,
        amount: 0,
        bonus: 0,
      }
    );
  }, [customAmountNum, isTopupCustom, selectedTopupPkgId, topupPackages]);

  const customError = useMemo(() => {
    if (!isTopupCustom) return null;
    if (customAmountNum < TOPUP_CUSTOM_MIN) {
      return `Minimal ${formatRp(TOPUP_CUSTOM_MIN)}`;
    }
    if (customAmountNum > TOPUP_CUSTOM_MAX) {
      return `Maksimal ${formatRp(TOPUP_CUSTOM_MAX)}`;
    }
    if (customAmountNum % TOPUP_CUSTOM_STEP !== 0) {
      return "Gunakan kelipatan Rp 1.000";
    }
    return null;
  }, [customAmountNum, isTopupCustom]);

  const handleRefreshOrder = useCallback(
    async (order: QuickPaymentOrder, silent = false) => {
      if (!silent) setBusy(true);
      try {
        const rawRes = await dashFetch<unknown>(
          `subscriptions/orders/${encodeURIComponent(order.id)}?outlet_id=${encodeURIComponent(order.outlet_id)}`,
        );
        const { order: updated, access: nextAcc } = unwrapOrderResponse(rawRes);
        setActiveOrder(updated);
        if (nextAcc) setAccess(nextAcc);
        if (updated.status.toUpperCase() === "PAID") {
          if (updated.kind.toUpperCase() === "TOPUP") {
            notify("Pembayaran diterima! Saldo Anda telah bertambah.");
          } else {
            setActivation(
              await loadPlanActivation(updated.outlet_id, outletName ?? "", {
                planName: plans.find((p) => p.code === updated.plan_code)?.nama ?? "",
                months: updated.kind.toUpperCase() === "UPGRADE" ? null : updated.duration_months || null,
              }),
            );
          }
          await loadData();
          onChanged?.();
        } else if (!silent) {
          notify(`Status order: ${orderStatusMeta(updated.status, updated.method).label}`);
          onChanged?.();
        }
      } catch (err) {
        if (!silent) {
          notify(err instanceof Error ? err.message : "Gagal cek status order.", true);
        }
      } finally {
        if (!silent) setBusy(false);
      }
    },
    [loadData, notify, onChanged, outletName, plans],
  );

  // Auto-sync saat pengguna kembali ke tab browser setelah bayar di Duitku
  // (persis didChangeAppLifecycleState di payment_order_screen.dart mobile)
  useEffect(() => {
    if (
      !activeOrder ||
      activeOrder.method.toUpperCase() === "MANUAL" ||
      activeOrder.status.toUpperCase() !== "PENDING"
    ) {
      return;
    }
    function onVisible() {
      if (document.visibilityState === "visible" && activeOrder) {
        void handleRefreshOrder(activeOrder, true);
      }
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [activeOrder, handleRefreshOrder]);

  async function handleSubmitPlan() {
    if (!selectedPlan || !selectedProduct || !outletId || !canManage) return;
    if (upgradeQuote?.downgrade && !useRemainder) {
      notify(
        `Paket ${access?.plan_nama} masih aktif. Tidak bisa turun paket sebelum masa aktif berakhir.`,
        true,
      );
      return;
    }

    const activeKind = useRemainder && remainderQuote?.available ? "UPGRADE" : "MEMBERSHIP";
    const activeProductId =
      activeKind === "UPGRADE" ? selectedPlan.code : selectedProduct.product_id;
    const payPrice =
      activeKind === "UPGRADE" && remainderQuote
        ? remainderQuote.amount
        : selectedProduct.price_idr;

    if (planPayMethod === "WALLET" && walletBalance < payPrice) {
      setTab("topup");
      notify("Saldo owner belum cukup. Silakan top up terlebih dahulu.", true);
      return;
    }

    setBusy(true);
    try {
      if (planPayMethod === "WALLET") {
        await dashFetch("subscriptions/wallet/pay", {
          method: "POST",
          body: JSON.stringify({
            outlet_id: outletId,
            product_id: activeProductId,
            kind: activeKind,
          }),
        });
        setActivation(
          await loadPlanActivation(outletId, outletName ?? "", {
            planName: selectedPlan.nama,
            months: activeKind === "UPGRADE" ? null : selectedProduct.duration_months,
          }),
        );
        onChanged?.();
        await loadData();
        return;
      }

      const rawRes = await dashFetch<unknown>("subscriptions/orders", {
        method: "POST",
        body: JSON.stringify({
          outlet_id: outletId,
          product_id: activeProductId,
          method: planPayMethod,
          kind: activeKind,
        }),
      });
      const { order, bankAccounts } = unwrapOrderResponse(rawRes);
      if (bankAccounts && bankAccounts.length > 0) {
        setPayOptions((prev) => ({ ...prev, bank_accounts: bankAccounts }));
      }
      setActiveOrder(order);
      setProofFile(null);
      setProofNote("");
      if (planPayMethod === "DUITKU" && order.redirect_url) {
        window.open(order.redirect_url, "_blank", "noopener,noreferrer");
      }
      notify("Order pembayaran paket berhasil dibuat.");
      onChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memproses pembelian paket.", true);
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitTopup() {
    if (!outletId || !canManage) return;
    if (customError) {
      notify(customError, true);
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        outlet_id: outletId,
        product_id: String(selectedTopupPkg.id),
        method: topupMethod,
        kind: "TOPUP",
      };
      if (isTopupCustom) {
        payload.amount = customAmountNum;
      }

      const rawRes = await dashFetch<unknown>("subscriptions/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const { order, bankAccounts } = unwrapOrderResponse(rawRes);
      if (bankAccounts && bankAccounts.length > 0) {
        setPayOptions((prev) => ({ ...prev, bank_accounts: bankAccounts }));
      }
      setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
      setActiveOrder(order);
      setProofFile(null);
      setProofNote("");
      if (topupMethod === "DUITKU" && order.redirect_url) {
        window.open(order.redirect_url, "_blank", "noopener,noreferrer");
      }
      notify("Order Top Up Saldo berhasil dibuat.");
      onChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal membuat order top up.", true);
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadProof() {
    if (!activeOrder || !proofFile) return;
    setBusy(true);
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
      const { order: updated } = unwrapOrderResponse(json.data ?? activeOrder);
      setActiveOrder(updated);
      setOrders((prev) => [updated, ...prev.filter((o) => o.id !== updated.id)]);
      setProofFile(null);
      setProofNote("");
      notify("Bukti transfer terkirim, menunggu verifikasi admin.");
      onChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal mengunggah bukti transfer.", true);
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelOrder(order: QuickPaymentOrder) {
    setBusy(true);
    try {
      await dashFetch(`subscriptions/orders/${encodeURIComponent(order.id)}/cancel`, {
        method: "POST",
        body: JSON.stringify({ outlet_id: order.outlet_id }),
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: "CANCELLED" } : o)),
      );
      setActiveOrder(null);
      notify("Order pembayaran dibatalkan.");
      onChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal membatalkan order.", true);
    } finally {
      setBusy(false);
    }
  }

  function copyText(text: string, key: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(""), 2000);
  }

  const effectivePrice =
    useRemainder && remainderQuote?.available
      ? remainderQuote.amount
      : selectedProduct?.price_idr ?? 0;

  const planMethods: { id: CheckoutMethod; label: string; icon: typeof Wallet }[] = useMemo(() => {
    const list: { id: CheckoutMethod; label: string; icon: typeof Wallet }[] = [
      { id: "WALLET", label: "Saldo", icon: Wallet },
    ];
    if (payOptions.manual_enabled) list.push({ id: "MANUAL", label: "Transfer", icon: Landmark });
    if (payOptions.duitku_enabled) list.push({ id: "DUITKU", label: "Duitku", icon: CreditCard });
    return list;
  }, [payOptions.duitku_enabled, payOptions.manual_enabled]);

  const durationGridCls =
    availableProducts.length <= 1
      ? "grid-cols-1"
      : availableProducts.length === 2
        ? "grid-cols-2"
        : "grid-cols-2 sm:grid-cols-3";

  const bannerCls =
    access?.status === "EXPIRED"
      ? "bg-gradient-to-br from-[#E0455F] to-[#C8193A]"
      : access?.status === "TRIAL"
        ? "bg-gradient-to-br from-sky-500 to-blue-600"
        : toneGradient(access?.plan_code || "PRO");

  const bannerTitle =
    access?.status === "ACTIVE"
      ? `Sudah Berlangganan · Paket ${access.plan_nama}`
      : access?.status === "TRIAL"
        ? "Belum Berlangganan · Masa Trial"
        : access?.status === "EXPIRED"
          ? "Langganan Berakhir"
          : "Status Paket";

  const bannerSub =
    access?.status === "EXPIRED"
      ? "Perpanjang agar transaksi kembali berjalan normal"
      : access?.expires_at
        ? `Sisa ${access.days_left} hari · sampai ${formatDateID(access.expires_at)}`
        : access?.days_left
          ? `Sisa ${access.days_left} hari`
          : "Kelola paket & saldo langsung dari sini";

  const canUploadOrderProof = Boolean(
    activeOrder &&
      activeOrder.method.toUpperCase() === "MANUAL" &&
      ["PENDING", "REJECTED", "EXPIRED", "CANCELLED"].includes(activeOrder.status.toUpperCase()),
  );
  const isLateProofUpload = Boolean(
    activeOrder &&
      activeOrder.method.toUpperCase() === "MANUAL" &&
      ["EXPIRED", "CANCELLED"].includes(activeOrder.status.toUpperCase()),
  );

  const modalHeightCls = hideTabBar ? "h-[544px]" : "h-[600px]";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Paket & Top Up Saldo"
      className="fixed inset-0 z-[75] flex items-center justify-center p-4"
    >
      <motion.button
        type="button"
        aria-label="Tutup pop-up"
        onClick={() => !busy && onClose()}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 cursor-pointer bg-slate-900/50 backdrop-blur-[2px]"
      />

      {/* Bingkai Modal Terkunci (0px bergeser saat ganti tab, tier, atau mode) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 6 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className={`relative z-10 flex w-full max-w-[540px] max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl ${modalHeightCls}`}
      >
        {/* LOCKED HEADER (h-[68px] shrink-0) */}
        <div className="flex h-[68px] shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-5">
          <div className="flex min-w-0 items-center gap-2">
            {activeOrder && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setActiveOrder(null)}
                aria-label="Kembali"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate font-heading text-base font-extrabold text-slate-900">
                  {activeOrder
                    ? activeOrder.method.toUpperCase() === "MANUAL"
                      ? "Transfer Bank"
                      : "Pembayaran Online"
                    : hideTabBar && tab === "topup"
                      ? "Top Up Saldo Aplikasi"
                      : "Paket & Saldo Outlet"}
                </h3>
                {activeOrder && (
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${orderStatusMeta(activeOrder.status, activeOrder.method).cls}`}
                  >
                    {orderStatusMeta(activeOrder.status, activeOrder.method).label}
                  </span>
                )}
              </div>
              <p className="truncate text-[11.5px] font-medium text-slate-500">
                {activeOrder ? activeOrder.id : outletName || "Outlet aktif"}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* LOCKED FULL-WIDTH TAB BAR (h-[56px] shrink-0) */}
        {!activeOrder && !hideTabBar && (
          <div className="flex h-[56px] shrink-0 items-center border-b border-slate-100 bg-slate-50/75 px-5">
            <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-slate-200/90 bg-white p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setTab("plan")}
                className={`cursor-pointer rounded-lg py-1.5 text-center transition ${
                  tab === "plan"
                    ? "bg-brand text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Pilih / Perpanjang Paket
              </button>
              <button
                type="button"
                onClick={() => setTab("topup")}
                className={`cursor-pointer rounded-lg py-1.5 text-center transition ${
                  tab === "topup"
                    ? "bg-brand text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Top Up Saldo
              </button>
            </div>
          </div>
        )}

        {/* LOCKED SCROLLABLE BODY (flex-1 overflow-y-auto) */}
        <div className="dash-scroll flex-1 overflow-y-auto p-5 text-xs">
          {loading ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-brand" />
              <span className="font-semibold">Memuat paket &amp; saldo…</span>
            </div>
          ) : activeOrder ? (
            /* ─── STEP 2: INSTRUKSI PEMBAYARAN & UPLOAD BUKTI (MANUAL / DUITKU) ─── */
            <div className="space-y-4">
              <div className="relative flex items-center justify-between gap-2 overflow-hidden rounded-xl bg-rose-50/80 p-4">
                <CardWatermark
                  variant="wallet"
                  className="pointer-events-none absolute top-1/2 right-2 h-16 w-16 -translate-y-1/2 text-brand opacity-[0.07]"
                />
                <div className="relative z-10">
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
                  className="relative z-10 inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 font-bold text-brand"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedKey === "amount" ? "Disalin!" : "Salin"}
                </button>
              </div>

              {activeOrder.expires_at && activeOrder.status.toUpperCase() === "PENDING" && (
                <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-slate-600">
                  <Clock className="h-4 w-4 text-amber-500" />
                  <span>
                    Batas bayar: <strong>{formatDateTimeID(activeOrder.expires_at)}</strong>
                  </span>
                </div>
              )}

              {activeOrder.reject_reason && activeOrder.status.toUpperCase() === "REJECTED" && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 font-medium text-brand">
                  <strong>Alasan penolakan:</strong> {activeOrder.reject_reason}. Silakan unggah
                  ulang bukti transfer yang jelas.
                </div>
              )}

              {activeOrder.method.toUpperCase() === "MANUAL" && (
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

                  {canUploadOrderProof && (
                    <div className="space-y-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
                      <div className="font-bold text-slate-800">
                        {isLateProofUpload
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
                        disabled={!proofFile || busy}
                        onClick={() => void handleUploadProof()}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 font-bold text-white transition hover:bg-brand-dark disabled:opacity-50"
                      >
                        {busy ? (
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

              {activeOrder.method.toUpperCase() === "DUITKU" && activeOrder.redirect_url && (
                <div className="space-y-2.5">
                  <a
                    href={activeOrder.redirect_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-extrabold text-white transition hover:bg-blue-700"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Buka Halaman Pembayaran Duitku
                  </a>
                  <p className="text-center text-[11px] font-medium text-slate-500">
                    Setelah bayar dan kembali ke tab ini, status pembayaran diperiksa otomatis.
                  </p>
                </div>
              )}
            </div>
          ) : tab === "plan" ? (
            /* ─── TAB 1: PILIH / PERPANJANG PAKET ─── */
            <div className="space-y-3.5">
              {/* Status banner + saldo (fixed min-h-[82px]) */}
              <div
                className={`relative flex min-h-[82px] items-center justify-between gap-3 overflow-hidden rounded-2xl p-4 text-white shadow-md ${bannerCls}`}
              >
                <CardWatermark
                  variant={
                    access?.status === "EXPIRED"
                      ? "alert"
                      : access?.status === "TRIAL"
                        ? "clock"
                        : "trophy"
                  }
                  className="pointer-events-none absolute top-1/2 right-2 h-18 w-18 -translate-y-1/2 text-white opacity-[0.16]"
                />
                <div className="relative z-10 min-w-0">
                  <div className="font-heading text-sm font-extrabold">{bannerTitle}</div>
                  <div className="mt-0.5 text-[11.5px] font-medium text-white/90">{bannerSub}</div>
                </div>
                <div className="relative z-10 shrink-0 rounded-xl bg-black/20 px-3 py-1.5 text-right backdrop-blur-xs">
                  <div className="text-[10.5px] font-medium text-white/80">Saldo</div>
                  <div className="font-heading text-xs font-extrabold tabular-nums">
                    {formatRp(walletBalance)}
                  </div>
                </div>
              </div>

              {plans.length > 0 && selectedPlan ? (
                <>
                  {/* Metallic Tier Switcher */}
                  <div
                    className="grid gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"
                    style={{
                      gridTemplateColumns: `repeat(${orderedTabs.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {orderedTabs.map((p) => {
                      const isSel = selectedPlan.code === p.code;
                      return (
                        <button
                          key={p.code}
                          type="button"
                          onClick={() => {
                            setSelectedPlanCode(p.code);
                            setUseRemainder(false);
                            const allowed = p.products.filter(
                              (pr) => pr.duration_months >= minDuration,
                            );
                            const pool = allowed.length > 0 ? allowed : p.products;
                            if (
                              pool.length > 0 &&
                              !pool.some((pr) => pr.duration_months === selectedMonths)
                            ) {
                              setSelectedMonths(pool[pool.length - 1].duration_months);
                            }
                          }}
                          className={`cursor-pointer rounded-lg py-2 text-[11.5px] font-extrabold uppercase tracking-wider transition ${
                            isSel
                              ? `${toneGradient(p.code)} text-white shadow-sm`
                              : "text-slate-500 hover:bg-white hover:text-slate-800"
                          }`}
                        >
                          {p.nama}
                        </button>
                      );
                    })}
                  </div>

                  {/* Proportional Locked-Height Duration Grid */}
                  <div className={`grid gap-2.5 ${durationGridCls}`}>
                    {availableProducts.map((pr) => {
                      const active = selectedProduct?.product_id === pr.product_id;
                      return (
                        <button
                          key={pr.product_id}
                          type="button"
                          onClick={() => {
                            setSelectedMonths(pr.duration_months);
                            setUseRemainder(false);
                          }}
                          className={`relative flex h-[74px] cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-3 text-left transition ${
                            active
                              ? `ring-2 ${toneBorder(selectedPlan.code)}`
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-heading text-xs font-extrabold text-slate-900">
                              {pr.duration_months} Bln
                            </span>
                            {pr.bonus_months > 0 && (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                                +{pr.bonus_months}
                              </span>
                            )}
                          </div>
                          <div className="font-heading text-sm font-extrabold tabular-nums text-slate-900">
                            {pr.price_idr > 0 ? formatRp(pr.price_idr) : "Hub. Admin"}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {isSwitchingPlan && upgradeQuote && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/75 p-2.5 text-[11.5px] font-medium text-blue-900">
                      {upgradeQuote.downgrade
                        ? `Paket ${access?.plan_nama} masih aktif. Tidak bisa turun paket sebelum masa aktif berakhir.`
                        : upgradeQuote.extra_days > 0
                          ? `Sisa ${upgradeQuote.remaining_days} hari dikonversi menjadi +${upgradeQuote.extra_days} hari paket ${selectedPlan.nama}.`
                          : `Masa aktif paket ${selectedPlan.nama} dihitung mulai hari ini.`}
                    </div>
                  )}

                  {isSwitchingPlan && remainderQuote?.available && remainderQuote.amount > 0 && (
                    <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-[11.5px]">
                      <input
                        type="checkbox"
                        checked={useRemainder}
                        onChange={(e) => setUseRemainder(e.target.checked)}
                        className="mt-0.5 accent-brand"
                      />
                      <span>
                        <strong>
                          Upgrade sisa masa aktif ({formatRp(remainderQuote.amount)})
                        </strong>{" "}
                        — bayar selisih untuk sisa {remainderQuote.remaining_days} hari.
                      </span>
                    </label>
                  )}

                  {/* Fixed-Height Payment Methods */}
                  <div className="space-y-1.5">
                    <div className="font-bold text-slate-800">Metode Pembayaran</div>
                    <div
                      className="grid gap-2"
                      style={{
                        gridTemplateColumns: `repeat(${planMethods.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {planMethods.map((m) => {
                        const Icon = m.icon;
                        const active = planPayMethod === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPlanPayMethod(m.id)}
                            className={`flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-[11.5px] font-bold transition ${
                              active
                                ? "border-brand bg-rose-50/60 text-brand"
                                : "border-slate-200 text-slate-600 hover:border-slate-300"
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-0.5 text-[11.5px]">
                    <span className="text-slate-500">
                      {selectedPlan.max_pegawai === 0
                        ? "Karyawan tanpa batas"
                        : `Maks ${selectedPlan.max_pegawai} karyawan`}{" "}
                      · {selectedPlan.features.length} fitur unggulan
                    </span>
                    <Link
                      href="/dashboard/membership"
                      onClick={onClose}
                      className="inline-flex items-center gap-0.5 font-bold text-brand hover:underline"
                    >
                      <span>Detail lengkap</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-slate-500">
                  Daftar paket belum tersedia.
                </div>
              )}
            </div>
          ) : (
            /* ─── TAB 2: TOP UP SALDO APLIKASI (1:1 SELARAS MOBILE wallet_screen.dart) ─── */
            <div className="space-y-3.5">
              {/* Strip Order Top Up Terbuka / Baru Kedaluwarsa (< 24 jam) */}
              {openTopupOrders.length > 0 && (
                <div className="space-y-1.5">
                  {openTopupOrders.slice(0, 2).map((o) => {
                    const st = orderStatusMeta(o.status, o.method);
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          setActiveOrder(o);
                          setProofFile(null);
                          setProofNote("");
                        }}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-2 text-left transition hover:border-amber-300"
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-bold text-amber-800">{st.label} · </span>
                          <span className="font-heading font-extrabold tabular-nums text-slate-900">
                            {formatRp(o.amount)}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800">
                          Lanjutkan
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Hero Nominal Display (persis _TopupSheet mobile) */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/80 px-4 py-3.5 text-center">
                <CardWatermark
                  variant="wallet"
                  className="pointer-events-none absolute top-1/2 right-2 h-15 w-15 -translate-y-1/2 text-slate-900 opacity-[0.045]"
                />
                <div className="relative z-10 text-[11px] font-bold text-slate-500">
                  Nominal Top Up Saldo Aplikasi
                </div>
                <div className="relative z-10 mt-0.5 font-heading text-2xl font-extrabold tracking-tight tabular-nums text-slate-900">
                  {formatRp(selectedTopupPkg.amount)}
                </div>
                <div
                  className={`relative z-10 mt-0.5 text-[11.5px] font-bold ${
                    selectedTopupPkg.bonus > 0 ? "text-emerald-700" : "text-slate-500"
                  }`}
                >
                  {selectedTopupPkg.bonus > 0
                    ? `+ bonus ${formatRp(selectedTopupPkg.bonus)} · Saldo jadi ${formatRp(walletBalance + selectedTopupPkg.amount + selectedTopupPkg.bonus)}`
                    : `Saldo jadi ${formatRp(walletBalance + selectedTopupPkg.amount)}`}
                </div>
              </div>

              {/* 1 Grid Chip Nominal + "Nominal lain" (persis _AmountChip mobile) */}
              <div className="grid grid-cols-3 gap-2">
                {topupPackages.map((pkg) => {
                  const idStr = String(pkg.id);
                  const active = !isTopupCustom && selectedTopupPkgId === idStr;
                  return (
                    <button
                      key={idStr}
                      type="button"
                      onClick={() => setSelectedTopupPkgId(idStr)}
                      className={`relative flex h-[46px] cursor-pointer items-center justify-center rounded-xl border px-2 font-heading text-xs font-extrabold transition ${
                        active
                          ? "border-brand bg-brand text-white shadow-xs"
                          : "border-slate-200 bg-slate-50/80 text-slate-800 hover:border-slate-300 hover:bg-white"
                      }`}
                    >
                      <span>{shortNominalLabel(pkg.amount)}</span>
                      {pkg.bonus > 0 && (
                        <span
                          className={`absolute -top-1.5 right-1.5 rounded-full px-1.5 py-0.2 text-[9.5px] font-extrabold ${
                            active
                              ? "bg-emerald-300 text-slate-950"
                              : "bg-emerald-600 text-white"
                          }`}
                        >
                          +bonus
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSelectedTopupPkgId(TOPUP_CUSTOM_ID)}
                  className={`flex h-[46px] cursor-pointer items-center justify-center rounded-xl border px-2 font-heading text-xs font-extrabold transition ${
                    topupPackages.length % 3 === 1 ? "col-span-2" : ""
                  } ${
                    isTopupCustom
                      ? "border-brand bg-brand text-white shadow-xs"
                      : "border-slate-200 bg-slate-50/80 text-slate-800 hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  Nominal lain
                </button>
              </div>

              {/* Input Nominal Bebas (hanya saat Nominal lain dipilih) */}
              {isTopupCustom && (
                <div className="space-y-1">
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-heading text-sm font-extrabold text-slate-400">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatThousandsInput(customDigits)}
                      onChange={(e) => setCustomDigits(e.target.value.replace(/\D/g, ""))}
                      placeholder="0"
                      className={`w-full rounded-xl border bg-slate-50/70 py-2.5 pl-10 pr-3.5 font-heading text-base font-extrabold tabular-nums text-slate-900 outline-none focus:bg-white ${
                        customAmountNum > 0 && customError
                          ? "border-brand focus:border-brand"
                          : "border-slate-200 focus:border-brand"
                      }`}
                    />
                  </div>
                  <p
                    className={`text-[11px] font-medium ${
                      customAmountNum > 0 && customError ? "font-bold text-brand" : "text-slate-500"
                    }`}
                  >
                    {customAmountNum > 0 && customError
                      ? customError
                      : `Min ${formatRp(TOPUP_CUSTOM_MIN)} · maks ${formatRp(TOPUP_CUSTOM_MAX)} · kelipatan Rp 1.000`}
                  </p>
                </div>
              )}

              {/* Metode Pembayaran — Urutan Mobile: Transfer Bank dulu, lalu Duitku */}
              <div className="space-y-1.5">
                <div className="font-bold text-slate-800">Bayar dengan</div>
                <div className="overflow-hidden divide-y divide-slate-200/80 rounded-xl border border-slate-200">
                  {payOptions.manual_enabled && (
                    <button
                      type="button"
                      onClick={() => setTopupMethod("MANUAL")}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition ${
                        topupMethod === "MANUAL" ? "bg-rose-50/55" : "bg-white hover:bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                          <Landmark className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="font-extrabold text-slate-900">Transfer bank</div>
                          <div className="text-[11px] font-medium text-slate-500">
                            Kode unik + unggah bukti transfer
                          </div>
                        </div>
                      </div>
                      <span
                        className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 ${
                          topupMethod === "MANUAL"
                            ? "border-brand bg-brand text-white"
                            : "border-slate-300"
                        }`}
                      >
                        {topupMethod === "MANUAL" && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                      </span>
                    </button>
                  )}

                  {payOptions.duitku_enabled && (
                    <button
                      type="button"
                      onClick={() => setTopupMethod("DUITKU")}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition ${
                        topupMethod === "DUITKU" ? "bg-rose-50/55" : "bg-white hover:bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          <CreditCard className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="font-extrabold text-slate-900">
                            QRIS / VA / E-Wallet (Duitku)
                          </div>
                          <div className="text-[11px] font-medium text-slate-500">
                            Verifikasi otomatis instan
                          </div>
                        </div>
                      </div>
                      <span
                        className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 ${
                          topupMethod === "DUITKU"
                            ? "border-brand bg-brand text-white"
                            : "border-slate-300"
                        }`}
                      >
                        {topupMethod === "DUITKU" && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                      </span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] font-medium text-slate-500">
                  Saldo aplikasi berlaku di semua outlet milik owner &amp; tidak dapat ditarik
                  kembali.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* FLOATING TOAST (ZERO LAYOUT SHIFT) */}
        <AnimatePresence>
          {localMsg && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className={`pointer-events-none absolute inset-x-5 bottom-[72px] z-20 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold shadow-lg ${
                localMsg.isError
                  ? "border-rose-300 bg-brand text-white"
                  : "border-emerald-300 bg-emerald-600 text-white"
              }`}
            >
              {localMsg.isError ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              <span className="leading-snug">{localMsg.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* LOCKED FOOTER (h-[64px] shrink-0) */}
        <div className="flex h-[64px] shrink-0 items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/75 px-5">
          {activeOrder ? (
            <>
              {activeOrder.status.toUpperCase() === "PENDING" ||
              activeOrder.status.toUpperCase() === "REJECTED" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCancelOrder(activeOrder)}
                  className="cursor-pointer rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-brand hover:bg-rose-50 disabled:opacity-50"
                >
                  Batalkan Order
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setActiveOrder(null)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Kembali
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRefreshOrder(activeOrder)}
                className="inline-flex min-w-[160px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:border-brand/40 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} />
                Cek Status
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Tutup
              </button>

              {tab === "plan" ? (
                <button
                  type="button"
                  disabled={
                    busy ||
                    loading ||
                    !canManage ||
                    !selectedPlan ||
                    !selectedProduct ||
                    effectivePrice <= 0
                  }
                  onClick={() => void handleSubmitPlan()}
                  className={`inline-flex min-w-[180px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                    selectedPlan ? toneGradient(selectedPlan.code) : "bg-brand"
                  }`}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  {!canManage
                    ? "Tanpa Izin Membership"
                    : isCurrentPlan
                      ? `Perpanjang ${effectivePrice > 0 ? formatRp(effectivePrice) : ""}`
                      : `Beli ${effectivePrice > 0 ? formatRp(effectivePrice) : ""}`}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={
                    busy ||
                    loading ||
                    !canManage ||
                    Boolean(customError) ||
                    selectedTopupPkg.amount <= 0 ||
                    (!payOptions.manual_enabled && !payOptions.duitku_enabled)
                  }
                  onClick={() => void handleSubmitTopup()}
                  className="inline-flex min-w-[180px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {topupMethod === "MANUAL"
                    ? `Buat order transfer ${formatRp(selectedTopupPkg.amount)}`
                    : `Bayar ${formatRp(selectedTopupPkg.amount)}`}
                </button>
              )}
            </>
          )}
        </div>
      </motion.div>

      {/* Setelah paket aktif, "Selesai" sekaligus menutup pop-up ini */}
      <PlanActiveDialog activation={activation} onClose={onClose} />
    </div>
  );
}
