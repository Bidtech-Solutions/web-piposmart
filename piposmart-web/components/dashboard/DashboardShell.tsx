"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  PieChart,
  Award,
  Banknote,
  BarChart3,
  Building2,
  Check,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Crown,
  FlaskConical,
  LayoutDashboard,
  LineChart,
  Loader2,
  LogOut,
  Menu,
  MonitorSmartphone,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Store,
  TrendingDown,
  TrendingUp,
  UserCheck,
  UserCog,
  Users,
  Wallet,
  X,
} from "lucide-react";

import { useDashboard } from "@/components/dashboard/DashboardContext";
import { MotionAccordion } from "@/components/dashboard/DashboardMotion";
import ThemeToggle from "@/components/ThemeToggle";
import AccountAvatar, { useAvatarGender } from "@/components/dashboard/AccountAvatar";
import {
  canAccess,
  canAny,
  canReadServices,
  type DashboardUser,
} from "@/lib/dashboard/permissions";

type SubLink = {
  href: string;
  label: string;
  exact?: boolean;
  icon: (cls: string) => ReactNode;
  visible: (u: DashboardUser) => boolean;
};

type DropdownGroup = {
  id: string;
  section?: string;
  label: string;
  defaultOpen?: boolean;
  icon: (cls: string) => ReactNode;
  items: SubLink[];
};

const GROUP_PASTEL: Record<
  string,
  { rowActive: string; iconActive: string; iconHover: string }
> = {
  "laporan-keuangan": {
    rowActive: "bg-rose-50/95 text-rose-600",
    iconActive: "bg-rose-100/95 text-rose-600",
    iconHover: "group-hover:text-rose-500",
  },
  "transaksi-pelanggan": {
    rowActive: "bg-sky-50/95 text-sky-700",
    iconActive: "bg-sky-100/95 text-sky-600",
    iconHover: "group-hover:text-sky-600",
  },
  "operasional-outlet": {
    rowActive: "bg-violet-50/95 text-violet-700",
    iconActive: "bg-violet-100/95 text-violet-600",
    iconHover: "group-hover:text-violet-600",
  },
};

const DROPDOWN_GROUPS: DropdownGroup[] = [
  {
    id: "laporan-keuangan",
    section: "Laporan Usaha",
    label: "Keuangan",
    defaultOpen: true,
    icon: (cls) => <LineChart className={cls} strokeWidth={2.4} />,
    items: [
      {
        href: "/dashboard/laporan/penjualan",
        label: "Penjualan",
        icon: (cls) => <TrendingUp className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "laporan", "read_omset"),
      },
      {
        href: "/dashboard/laporan/analisa-omset",
        label: "Analisa Omset",
        icon: (cls) => <BarChart3 className={cls} strokeWidth={2.4} />,
        visible: (u) => canAny(u, "laporan", ["read_analisa_omset", "read_omset"]),
      },
      {
        href: "/dashboard/laporan/pengeluaran",
        label: "Pengeluaran",
        icon: (cls) => <TrendingDown className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "laporan", "read_pengeluaran"),
      },
      {
        href: "/dashboard/laporan/pendapatan",
        label: "Pendapatan",
        icon: (cls) => <Wallet className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "laporan", "read_pendapatan"),
      },
      {
        href: "/dashboard/laporan/deposit",
        label: "Deposit",
        icon: (cls) => <Banknote className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "laporan", "read_pendapatan"),
      },
      {
        href: "/dashboard/laporan/piutang",
        label: "Piutang Pelanggan",
        icon: (cls) => <CreditCard className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "laporan", "read_debt"),
      },
      {
        href: "/dashboard/laporan/laba-rugi",
        label: "Laba & Rugi",
        icon: (cls) => <Scale className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "laporan", "read_profit_loss"),
      },
      {
        href: "/dashboard/laporan/keuntungan",
        label: "Keuntungan",
        icon: (cls) => <CircleDollarSign className={cls} strokeWidth={2.4} />,
        visible: (u) => canAny(u, "laporan", ["read_keuntungan", "read_profit_loss"]),
      },
    ],
  },
  {
    id: "transaksi-pelanggan",
    label: "Transaksi & Pelanggan",
    defaultOpen: false,
    icon: (cls) => <Users className={cls} strokeWidth={2.4} />,
    items: [
      {
        href: "/dashboard/laporan/transaksi",
        label: "Semua Transaksi",
        icon: (cls) => <Receipt className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "laporan", "read_transaction") || canAccess(u, "transaksi", "read"),
      },
      {
        href: "/dashboard/laporan/layanan",
        label: "Ringkasan Layanan",
        icon: (cls) => <Sparkles className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "laporan", "read_service_summary"),
      },
      {
        href: "/dashboard/laporan/pelanggan",
        label: "Laporan Pelanggan",
        icon: (cls) => <Users className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "laporan", "read_customer"),
      },
      {
        href: "/dashboard/laporan/loyalitas",
        label: "Loyalitas Pelanggan",
        icon: (cls) => <Award className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "laporan", "read_customer"),
      },
    ],
  },
  {
    id: "operasional-outlet",
    section: "Operasional",
    label: "Operasional Outlet",
    defaultOpen: false,
    icon: (cls) => <Store className={cls} strokeWidth={2.4} />,
    items: [
      {
        href: "/dashboard/outlet",
        label: "Daftar Outlet",
        icon: (cls) => <Building2 className={cls} strokeWidth={2.4} />,
        visible: () => true,
      },
      {
        href: "/dashboard/pelanggan",
        label: "Pelanggan",
        icon: (cls) => <UserCheck className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "pelanggan", "read"),
      },
      {
        href: "/dashboard/pengeluaran",
        label: "Catatan Pengeluaran",
        icon: (cls) => <ClipboardList className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "pengeluaran", "read"),
      },
      {
        href: "/dashboard/layanan",
        label: "Layanan & Harga",
        icon: (cls) => <SlidersHorizontal className={cls} strokeWidth={2.4} />,
        visible: (u) => canReadServices(u),
      },
      {
        href: "/dashboard/karyawan",
        label: "Karyawan",
        icon: (cls) => <UserCog className={cls} strokeWidth={2.4} />,
        visible: (u) => canAccess(u, "pegawai", "read"),
      },
      {
        href: "/dashboard/hak-akses",
        label: "Hak Akses",
        icon: (cls) => <ShieldCheck className={cls} strokeWidth={2.4} />,
        visible: (u) => canAny(u, "pegawai", ["read", "create", "update"]),
      },
    ],
  },
];

const SIDEBAR_STORAGE_KEY = "piposmart_sidebar_collapsed";
const sidebarListeners = new Set<() => void>();

function subscribeSidebar(cb: () => void) {
  sidebarListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SIDEBAR_STORAGE_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    sidebarListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function setSidebarCollapsed(next: boolean) {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
  } catch {
    // ignore storage errors in private browsing
  }
  sidebarListeners.forEach((cb) => cb());
}

export default function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, outlets, activeOutlet, apiEnv, switchingOutlet, switchOutlet, logout } = useDashboard();
  const collapsed = useSyncExternalStore(subscribeSidebar, getSidebarCollapsed, () => false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [outletMenuOpen, setOutletMenuOpen] = useState(false);
  const outletMenuRef = useRef<HTMLDivElement | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [avatarGender, setAvatarGender] = useAvatarGender(user?.actorId ?? "");
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [flyout, setFlyout] = useState<{ groupId: string; top: number } | null>(null);
  const flyoutRef = useRef<HTMLDivElement | null>(null);
  const sidebarNavRef = useRef<HTMLElement | null>(null);
  const [hoveredTip, setHoveredTip] = useState<{ label: string; top: number } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [switchError, setSwitchError] = useState("");

  const canReadMembership = canAny(user, "membership", ["read", "update"]);

  useEffect(() => {
    if (!outletMenuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (outletMenuRef.current && !outletMenuRef.current.contains(e.target as Node)) {
        setOutletMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOutletMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [outletMenuOpen]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setProfileMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!logoutConfirmOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !loggingOut) setLogoutConfirmOpen(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [logoutConfirmOpen, loggingOut]);

  useEffect(() => {
    if (!flyout) return;
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        flyoutRef.current &&
        !flyoutRef.current.contains(target) &&
        sidebarNavRef.current &&
        !sidebarNavRef.current.contains(target)
      ) {
        setFlyout(null);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setFlyout(null);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [flyout]);

  function handleToggleSidebar() {
    setFlyout(null);
    setHoveredTip(null);
    setSidebarCollapsed(!collapsed);
  }

  function showTip(label: string, el: HTMLElement) {
    const rect = el.getBoundingClientRect();
    setHoveredTip({ label, top: rect.top + rect.height / 2 });
  }

  function toggleFlyoutGroup(groupId: string, el: HTMLElement) {
    setHoveredTip(null);
    if (flyout?.groupId === groupId) {
      setFlyout(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const clampedTop = Math.max(12, Math.min(rect.top, window.innerHeight - 320));
    setFlyout({ groupId, top: clampedTop });
  }

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const grp of DROPDOWN_GROUPS) {
      const hasActive = grp.items.some((it) => pathname === it.href || pathname.startsWith(`${it.href}/`));
      init[grp.id] = Boolean(grp.defaultOpen || hasActive);
    }
    return init;
  });

  function toggleGroup(id: string) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function onSelectOutlet(outletId: string) {
    setOutletMenuOpen(false);
    setSwitchError("");
    try {
      await switchOutlet(outletId);
    } catch (err) {
      setSwitchError(err instanceof Error ? err.message : "Gagal pindah cabang.");
    }
  }

  function requestLogout() {
    setProfileMenuOpen(false);
    setDrawerOpen(false);
    setLogoutConfirmOpen(true);
  }

  async function confirmLogout() {
    setLoggingOut(true);
    await logout();
  }

  function renderBrandHeader(isIconOnly: boolean) {
    return (
      <Link
        href="/dashboard"
        onClick={() => {
          setDrawerOpen(false);
          setFlyout(null);
        }}
        title={isIconOnly ? "Piposmart Pro" : undefined}
        className={`group flex items-center ${isIconOnly ? "justify-center" : ""}`}
      >
        {isIconOnly ? (
          <Image
            src="/assets/dashboard/logo-piposmart-pro-mark.png"
            alt="Piposmart Pro"
            width={36}
            height={36}
            unoptimized
            className="h-9 w-9 shrink-0 object-contain transition-transform duration-200 group-hover:scale-105"
            priority
          />
        ) : (
          // Ukuran file pas dengan kerapatan layar supaya logo dan tagline tetap tajam.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/assets/dashboard/logo/wordmark-360.webp"
            srcSet="/assets/dashboard/logo/wordmark-180.webp 1x, /assets/dashboard/logo/wordmark-225.webp 1.25x, /assets/dashboard/logo/wordmark-270.webp 1.5x, /assets/dashboard/logo/wordmark-360.webp 2x, /assets/dashboard/logo/wordmark-540.webp 3x"
            alt="Piposmart Pro"
            width={180}
            height={40}
            className="shrink-0"
          />
        )}
      </Link>
    );
  }

  const isDashboardActive = pathname === "/dashboard";
  const isRingkasanActive = pathname === "/dashboard/laporan/ringkasan";
  const canRingkasan =
    canAccess(user, "laporan", "read_daily_summary") ||
    ["read_omset", "read_pengeluaran", "read_pendapatan", "read_profit_loss"].every((a) =>
      canAccess(user, "laporan", a),
    );
  const isInventoryActive = pathname === "/dashboard/inventory";
  const isMembershipActive =
    pathname === "/dashboard/membership" || pathname.startsWith("/dashboard/membership/");
  const isDeviceActive =
    pathname === "/dashboard/perangkat" || pathname.startsWith("/dashboard/perangkat/");

  const activeFlyoutGroup = flyout ? DROPDOWN_GROUPS.find((g) => g.id === flyout.groupId) ?? null : null;
  const activeFlyoutItems = activeFlyoutGroup
    ? activeFlyoutGroup.items.filter((it) => it.visible(user))
    : [];

  function renderNav(isIconOnly: boolean) {
    return (
      <nav
        ref={isIconOnly ? sidebarNavRef : undefined}
        aria-label="Navigasi Dashboard"
        className={`space-y-1 py-3 text-[13px] ${isIconOnly ? "px-2" : "px-3"}`}
      >
        {/* 1. Dashboard (Menu Utama) */}
        <Link
          href="/dashboard"
          onClick={() => {
            setDrawerOpen(false);
            setFlyout(null);
          }}
          onMouseEnter={isIconOnly ? (e) => showTip("Dashboard", e.currentTarget) : undefined}
          onMouseLeave={isIconOnly ? () => setHoveredTip(null) : undefined}
          onFocus={isIconOnly ? (e) => showTip("Dashboard", e.currentTarget) : undefined}
          onBlur={isIconOnly ? () => setHoveredTip(null) : undefined}
          aria-current={isDashboardActive ? "page" : undefined}
          aria-label={isIconOnly ? "Dashboard" : undefined}
          className={`group flex items-center rounded-xl font-semibold transition-all duration-150 ${
            isIconOnly ? "mx-auto h-10 w-10 justify-center" : "gap-2.5 px-2.5 py-2"
          } ${
            isDashboardActive
              ? "bg-rose-50/95 text-rose-600"
              : "text-slate-700 hover:bg-slate-100/70 hover:text-slate-900"
          }`}
        >
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
              isDashboardActive
                ? "bg-rose-100/95 text-rose-600"
                : "text-slate-400 group-hover:text-rose-500"
            }`}
          >
            <LayoutDashboard className="h-[17px] w-[17px]" strokeWidth={2.4} />
          </span>
          {!isIconOnly && <span>Dashboard</span>}
        </Link>

        {/* Ringkasan usaha, tepat di bawah Dashboard */}
        {canRingkasan && (
          <Link
            href="/dashboard/laporan/ringkasan"
            onClick={() => {
              setDrawerOpen(false);
              setFlyout(null);
            }}
            onMouseEnter={isIconOnly ? (e) => showTip("Ringkasan", e.currentTarget) : undefined}
            onMouseLeave={isIconOnly ? () => setHoveredTip(null) : undefined}
            onFocus={isIconOnly ? (e) => showTip("Ringkasan", e.currentTarget) : undefined}
            onBlur={isIconOnly ? () => setHoveredTip(null) : undefined}
            aria-current={isRingkasanActive ? "page" : undefined}
            aria-label={isIconOnly ? "Ringkasan" : undefined}
            className={`group flex items-center rounded-xl font-semibold transition-all duration-150 ${
              isIconOnly ? "mx-auto h-10 w-10 justify-center" : "gap-2.5 px-2.5 py-2"
            } ${
              isRingkasanActive
                ? "bg-rose-50/95 text-rose-600"
                : "text-slate-700 hover:bg-slate-100/70 hover:text-slate-900"
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                isRingkasanActive ? "bg-rose-100/95 text-rose-600" : "text-slate-400 group-hover:text-rose-500"
              }`}
            >
              <PieChart className="h-[17px] w-[17px]" strokeWidth={2.4} />
            </span>
            {!isIconOnly && <span>Ringkasan</span>}
          </Link>
        )}

        {/* 2-4. Grup Dropdown (tanpa garis vertikal / horizontal) */}
        {DROPDOWN_GROUPS.map((grp) => {
          const visibleItems = grp.items.filter((it) => it.visible(user));
          if (visibleItems.length === 0) return null;
          const hasActiveChild = visibleItems.some((it) => pathname === it.href || pathname.startsWith(`${it.href}/`));
          const isOpen = openGroups[grp.id] ?? hasActiveChild;
          const isFlyoutOpen = isIconOnly && flyout?.groupId === grp.id;
          const pastel = GROUP_PASTEL[grp.id] ?? GROUP_PASTEL["laporan-keuangan"];

          if (isIconOnly) {
            return (
              <div key={grp.id} className={grp.section ? "mt-2 pt-1" : "pt-0.5"}>
                <button
                  type="button"
                  aria-label={grp.label}
                  aria-haspopup="menu"
                  aria-expanded={isFlyoutOpen}
                  onClick={(e) => toggleFlyoutGroup(grp.id, e.currentTarget)}
                  onMouseEnter={(e) => {
                    if (!isFlyoutOpen) showTip(grp.label, e.currentTarget);
                  }}
                  onMouseLeave={() => setHoveredTip(null)}
                  onFocus={(e) => {
                    if (!isFlyoutOpen) showTip(grp.label, e.currentTarget);
                  }}
                  onBlur={() => setHoveredTip(null)}
                  className={`group mx-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-colors duration-150 ${
                    hasActiveChild || isFlyoutOpen
                      ? pastel.iconActive
                      : "text-slate-400 hover:bg-slate-100/70 hover:text-slate-700"
                  }`}
                >
                  {grp.icon(
                    `h-[18px] w-[18px] shrink-0 transition-colors ${
                      hasActiveChild || isFlyoutOpen ? "" : pastel.iconHover
                    }`,
                  )}
                </button>
              </div>
            );
          }

          return (
            <div key={grp.id} className="pt-0.5">
              {grp.section && (
                <div className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {grp.section}
                </div>
              )}
              <button
                type="button"
                onClick={() => toggleGroup(grp.id)}
                aria-expanded={isOpen}
                className={`group flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 font-semibold transition-colors duration-150 ${
                  hasActiveChild
                    ? "text-slate-900 hover:bg-slate-100/70"
                    : "text-slate-700 hover:bg-slate-100/70 hover:text-slate-900"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      hasActiveChild
                        ? pastel.iconActive
                        : `text-slate-400 ${pastel.iconHover}`
                    }`}
                  >
                    {grp.icon("h-[17px] w-[17px] shrink-0")}
                  </span>
                  <span className="truncate">{grp.label}</span>
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
                    isOpen ? "rotate-180 text-slate-600" : ""
                  }`}
                />
              </button>

              <MotionAccordion open={isOpen}>
                <div className="mt-0.5 space-y-0.5 py-0.5 pl-4">
                  {visibleItems.map((item) => {
                    const active = pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setDrawerOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[12.5px] transition-all duration-150 ${
                          active
                            ? `${pastel.rowActive} font-bold`
                            : "font-medium text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors ${
                            active
                              ? pastel.iconActive
                              : `text-slate-400 ${pastel.iconHover}`
                          }`}
                        >
                          {item.icon("h-[15px] w-[15px] shrink-0")}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </MotionAccordion>
            </div>
          );
        })}

        {/* Inventory: menu utama, langsung membuka stok barang */}
        {canAccess(user, "inventory", "read") && (
          <Link
            href="/dashboard/inventory"
            onClick={() => {
              setDrawerOpen(false);
              setFlyout(null);
            }}
            onMouseEnter={isIconOnly ? (e) => showTip("Inventory", e.currentTarget) : undefined}
            onMouseLeave={isIconOnly ? () => setHoveredTip(null) : undefined}
            onFocus={isIconOnly ? (e) => showTip("Inventory", e.currentTarget) : undefined}
            onBlur={isIconOnly ? () => setHoveredTip(null) : undefined}
            aria-current={isInventoryActive ? "page" : undefined}
            aria-label={isIconOnly ? "Inventory" : undefined}
            className={`group flex items-center rounded-xl font-semibold transition-all duration-150 ${
              isIconOnly ? "mx-auto h-10 w-10 justify-center" : "gap-2.5 px-2.5 py-2"
            } ${
              isInventoryActive
                ? "bg-amber-50/95 text-amber-700"
                : "text-slate-700 hover:bg-slate-100/70 hover:text-slate-900"
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                isInventoryActive ? "bg-amber-100/95 text-amber-600" : "text-slate-400 group-hover:text-amber-500"
              }`}
            >
              <Package className="h-[17px] w-[17px]" strokeWidth={2.4} />
            </span>
            {!isIconOnly && <span>Inventory</span>}
          </Link>
        )}

        {/* 5. Berlangganan & Perangkat Aktif (tanpa garis pemisah & tanpa tombol Keluar) */}
        <div className="mt-2 space-y-0.5 pt-2">
          {!isIconOnly && (
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Akun &amp; Paket
            </div>
          )}

          {canReadMembership && (
            <Link
              href="/dashboard/membership"
              onClick={() => {
                setDrawerOpen(false);
                setFlyout(null);
              }}
              onMouseEnter={isIconOnly ? (e) => showTip("Berlangganan", e.currentTarget) : undefined}
              onMouseLeave={isIconOnly ? () => setHoveredTip(null) : undefined}
              onFocus={isIconOnly ? (e) => showTip("Berlangganan", e.currentTarget) : undefined}
              onBlur={isIconOnly ? () => setHoveredTip(null) : undefined}
              aria-current={isMembershipActive ? "page" : undefined}
              aria-label={isIconOnly ? "Berlangganan" : undefined}
              className={`group flex items-center rounded-xl font-medium transition-all duration-150 ${
                isIconOnly ? "mx-auto h-10 w-10 justify-center" : "gap-2.5 px-2.5 py-2"
              } ${
                isMembershipActive
                  ? "bg-amber-50/95 font-bold text-amber-700"
                  : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  isMembershipActive
                    ? "bg-amber-100/95 text-amber-600"
                    : "text-slate-400 group-hover:text-amber-500"
                }`}
              >
                <Crown className="h-[17px] w-[17px]" strokeWidth={2.4} />
              </span>
              {!isIconOnly && <span>Berlangganan</span>}
            </Link>
          )}

          <Link
            href="/dashboard/perangkat"
            onClick={() => {
              setDrawerOpen(false);
              setFlyout(null);
            }}
            onMouseEnter={isIconOnly ? (e) => showTip("Perangkat Aktif", e.currentTarget) : undefined}
            onMouseLeave={isIconOnly ? () => setHoveredTip(null) : undefined}
            onFocus={isIconOnly ? (e) => showTip("Perangkat Aktif", e.currentTarget) : undefined}
            onBlur={isIconOnly ? () => setHoveredTip(null) : undefined}
            aria-current={isDeviceActive ? "page" : undefined}
            aria-label={isIconOnly ? "Perangkat Aktif" : undefined}
            className={`group flex items-center rounded-xl font-medium transition-all duration-150 ${
              isIconOnly ? "mx-auto h-10 w-10 justify-center" : "gap-2.5 px-2.5 py-2"
            } ${
              isDeviceActive
                ? "bg-emerald-50/95 font-bold text-emerald-700"
                : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                isDeviceActive
                  ? "bg-emerald-100/95 text-emerald-600"
                  : "text-slate-400 group-hover:text-emerald-500"
              }`}
            >
              <MonitorSmartphone className="h-[17px] w-[17px]" strokeWidth={2.4} />
            </span>
            {!isIconOnly && <span>Perangkat Aktif</span>}
          </Link>
        </div>
      </nav>
    );
  }

  const roleLabel = user.roleName || (user.actorType === "user" ? "Owner" : "Pegawai");

  return (
    <MotionConfig reducedMotion="user">
      <div className="dash-canvas flex min-h-screen">
        {/* Sidebar Desktop (Collapsible: 240px <-> 72px Icon-Only) */}
        <aside
          className={`relative hidden shrink-0 border-r border-slate-200/80 bg-white transition-[width] duration-200 ease-out lg:sticky lg:top-0 lg:z-40 lg:flex lg:h-screen lg:flex-col ${
            collapsed ? "w-[72px]" : "w-64"
          }`}
        >
          {/* Tombol Pill Toggle di Tepi Kanan Sidebar */}
          <button
            type="button"
            onClick={handleToggleSidebar}
            title={collapsed ? "Lebarkan menu" : "Kecilkan menu"}
            aria-label={collapsed ? "Lebarkan menu" : "Kecilkan menu"}
            aria-expanded={!collapsed}
            className="absolute -right-3.5 top-4 z-50 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-brand/40 hover:bg-rose-50/40 hover:text-brand active:scale-95"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" />
            )}
          </button>

          <div
            className={`flex h-15 shrink-0 items-center border-b border-slate-100 ${
              collapsed ? "justify-center px-2" : "px-4"
            }`}
          >
            {renderBrandHeader(collapsed)}
          </div>
          <div className="dash-scroll flex-1 overflow-y-auto">{renderNav(collapsed)}</div>
        </aside>

        {/* Floating Tooltip untuk Icon-Only Mode */}
        <AnimatePresence>
          {collapsed && hoveredTip && !flyout && (
            <motion.div
              role="tooltip"
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -4 }}
              transition={{ duration: 0.12 }}
              style={{ top: hoveredTip.top }}
              className="pointer-events-none fixed left-[80px] z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11.5px] font-semibold text-white shadow-lg shadow-slate-900/15 lg:block"
            >
              {hoveredTip.label}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Flyout Sub-Menu Popover untuk Grup Dropdown saat Icon-Only Mode */}
        <AnimatePresence>
          {collapsed && flyout && activeFlyoutGroup && activeFlyoutItems.length > 0 && (
            <motion.div
              ref={flyoutRef}
              role="menu"
              aria-label={activeFlyoutGroup.label}
              initial={{ opacity: 0, x: -6, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -4, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              style={{ top: flyout.top }}
              className="fixed left-[80px] z-50 hidden w-56 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10 lg:block"
            >
              <div className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                {activeFlyoutGroup.label}
              </div>
              <div className="dash-scroll max-h-72 space-y-0.5 overflow-y-auto">
                {activeFlyoutItems.map((item) => {
                  const active = pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`));
                  const pastel = GROUP_PASTEL[activeFlyoutGroup.id] ?? GROUP_PASTEL["laporan-keuangan"];
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setFlyout(null)}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs transition-colors ${
                        active
                          ? `${pastel.rowActive} font-bold`
                          : "font-medium text-slate-700 hover:bg-slate-100/70 hover:text-slate-900"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                          active ? pastel.iconActive : "text-slate-400"
                        }`}
                      >
                        {item.icon("h-[15px] w-[15px] shrink-0")}
                      </span>
                      <span className="flex-1 truncate">{item.label}</span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Drawer Mobile (Slide-in + Backdrop Fade) */}
        <AnimatePresence>
          {drawerOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
                onClick={() => setDrawerOpen(false)}
                aria-hidden="true"
              />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="relative flex w-68 max-w-[84vw] flex-col bg-white shadow-xl"
              >
                <div className="flex h-15 items-center justify-between border-b border-slate-100 px-4">
                  {renderBrandHeader(false)}
                  <button
                    type="button"
                    aria-label="Tutup menu"
                    onClick={() => setDrawerOpen(false)}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="dash-scroll flex-1 overflow-y-auto">{renderNav(false)}</div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                aria-label="Buka menu"
                onClick={() => setDrawerOpen(true)}
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-slate-700 transition hover:bg-slate-50 active:scale-95 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              {/* Pemilih Cabang / Outlet — pada halaman Dashboard dipindah tepat di sebelah Paket */}
              {outlets.length > 0 && pathname !== "/dashboard" && (
                <div ref={outletMenuRef} className="relative">
                  {outlets.length > 1 ? (
                    <>
                      <button
                        type="button"
                        disabled={switchingOutlet}
                        aria-haspopup="listbox"
                        aria-expanded={outletMenuOpen}
                        aria-label="Pilih cabang aktif"
                        onClick={() => setOutletMenuOpen((v) => !v)}
                        className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 h-11 text-xs font-bold text-slate-900 transition disabled:opacity-60 ${
                          outletMenuOpen
                            ? "border-brand/40 bg-white shadow-2xs ring-2 ring-brand/10"
                            : "border-slate-200/90 bg-slate-50/70 hover:border-slate-300 hover:bg-white"
                        }`}
                      >
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-brand" />
                        <span className="max-w-[170px] truncate sm:max-w-[240px]">
                          {activeOutlet?.name ?? outlets[0].name}
                        </span>
                        {switchingOutlet ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-brand" />
                        ) : (
                          <ChevronDown
                            className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
                              outletMenuOpen ? "rotate-180 text-brand" : ""
                            }`}
                          />
                        )}
                      </button>

                      <AnimatePresence>
                        {outletMenuOpen && (
                          <motion.div
                            role="listbox"
                            aria-label="Daftar cabang outlet"
                            initial={{ opacity: 0, y: -6, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -4, scale: 0.98 }}
                            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute left-0 top-full z-50 mt-2 w-72 max-w-[85vw] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
                          >
                            <div className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                              Pilih Cabang Outlet
                            </div>
                            <div className="dash-scroll max-h-64 space-y-0.5 overflow-y-auto">
                              {outlets.map((o) => {
                                const isActive = o.id === activeOutlet?.id;
                                const sub = [o.city, o.address].filter(Boolean).join(" • ");
                                return (
                                  <button
                                    key={o.id}
                                    type="button"
                                    role="option"
                                    aria-selected={isActive}
                                    onClick={() => void onSelectOutlet(o.id)}
                                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                                      isActive
                                        ? "bg-[#fef0f0] text-brand"
                                        : "text-slate-700 hover:bg-rose-50/60 hover:text-slate-900"
                                    }`}
                                  >
                                    <span
                                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                                        isActive
                                          ? "bg-white text-brand shadow-2xs"
                                          : "bg-slate-100 text-slate-500"
                                      }`}
                                    >
                                      <Building2 className="h-3.5 w-3.5" />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span className="block truncate text-xs font-bold leading-tight">
                                        {o.name}
                                      </span>
                                      {sub && (
                                        <span className="mt-0.5 block truncate text-[11px] font-normal text-slate-400">
                                          {sub}
                                        </span>
                                      )}
                                    </span>
                                    {isActive && <Check className="h-4 w-4 shrink-0 text-brand" />}
                                  </button>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-slate-50/70 px-4 h-11">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-brand" />
                      <span className="max-w-[220px] truncate text-xs font-bold text-slate-900">
                        {activeOutlet?.name ?? outlets[0].name}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {apiEnv === "dev" && (
                <span
                  role="status"
                  title="Terhubung ke server API Development (api-dev.piposmart.com)"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold tracking-tight text-amber-800"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                  (Development)
                </span>
              )}
            </div>

            {/* Toggle Dark Mode + Menu Profil Dropdown (satu kapsul) */}
            <div className="flex h-11 shrink-0 items-center gap-1 rounded-full border border-slate-200/90 bg-white p-1 shadow-2xs">
              <ThemeToggle variant="dashboard" />
              <span aria-hidden="true" className="h-5 w-px bg-slate-200" />
              <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-label="Menu profil akun"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className={`flex h-9 cursor-pointer items-center gap-2 rounded-full pl-1 pr-1 transition sm:pr-3 ${
                  profileMenuOpen ? "bg-rose-50/60" : "hover:bg-slate-100"
                }`}
              >
                <AccountAvatar gender={avatarGender} photo={user.photo} size={32} />
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block max-w-[180px] truncate text-xs font-bold text-slate-900">
                    {user.name}
                  </span>
                  <span className="block text-[10.5px] font-medium text-slate-500">{roleLabel}</span>
                </span>
                <ChevronDown
                  className={`hidden h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 sm:block ${
                    profileMenuOpen ? "rotate-180 text-brand" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    role="menu"
                    aria-label="Opsi akun"
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[90vw] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
                  >
                    <div className="flex items-center gap-2.5 border-b border-slate-100 px-3 py-2.5">
                      <AccountAvatar gender={avatarGender} photo={user.photo} size={44} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-extrabold text-slate-900">
                          {user.name}
                        </div>
                        {user.email && (
                          <div className="truncate text-[11px] font-medium text-slate-500">
                            {user.email}
                          </div>
                        )}
                        <div className="mt-0.5 inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {roleLabel}
                        </div>
                      </div>
                    </div>

                    {!user.photo && (
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
                      <span className="text-xs font-semibold text-slate-500">Karakter</span>
                      <div className="flex gap-1">
                        {(["L", "P"] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            role="menuitemradio"
                            aria-checked={avatarGender === g}
                            onClick={() => setAvatarGender(g)}
                            className={`flex cursor-pointer items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 text-[11px] font-bold transition ${
                              avatarGender === g
                                ? "border-brand/45 bg-rose-50/60 text-brand"
                                : "border-slate-200 text-slate-600 hover:border-brand/35"
                            }`}
                          >
                            <AccountAvatar gender={g} size={22} />
                            {g === "L" ? "Pria" : "Wanita"}
                          </button>
                        ))}
                      </div>
                    </div>
                    )}

                    <div className="space-y-0.5 py-1">
                      {canReadMembership && (
                        <Link
                          href="/dashboard/membership"
                          role="menuitem"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-rose-50/60 hover:text-brand"
                        >
                          <Crown className="h-4 w-4 shrink-0 text-amber-500" />
                          <span>Berlangganan &amp; Saldo</span>
                        </Link>
                      )}
                      <Link
                        href="/dashboard/perangkat"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-rose-50/60 hover:text-slate-900"
                      >
                        <MonitorSmartphone className="h-4 w-4 shrink-0 text-slate-400" />
                        <span>Perangkat Aktif</span>
                      </Link>
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={requestLogout}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-brand transition hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4 shrink-0" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </header>

          {user.isDemo && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-900 sm:px-6"
            >
              <div className="flex items-center gap-2">
                <FlaskConical className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  <strong>Mode Demo</strong> — data simulasi lokal.
                </span>
              </div>
              <button
                type="button"
                disabled={loggingOut}
                onClick={requestLogout}
                className="cursor-pointer rounded-lg border border-amber-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 active:scale-[0.98]"
              >
                Keluar Demo
              </button>
            </div>
          )}

          {switchError && (
            <div className="border-b border-red-200 bg-red-50 px-6 py-2 text-xs font-medium text-red-700">
              {switchError}
            </div>
          )}

          <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6 sm:px-6">{children}</main>
        </div>
      </div>

      {/* Modal Konfirmasi Logout */}
      <AnimatePresence>
        {logoutConfirmOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          >
            <motion.button
              type="button"
              aria-label="Tutup konfirmasi keluar"
              disabled={loggingOut}
              onClick={() => setLogoutConfirmOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 cursor-pointer bg-slate-900/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-brand">
                <LogOut className="h-5.5 w-5.5" />
              </div>
              <h2
                id="logout-dialog-title"
                className="mt-4 text-center font-heading text-lg font-extrabold text-slate-900"
              >
                Yakin ingin keluar?
              </h2>
              <p className="mt-1.5 text-center text-xs leading-relaxed font-medium text-slate-500">
                Sesi dashboard Anda di browser ini akan diakhiri. Anda perlu login kembali untuk
                mengakses data outlet.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => void confirmLogout()}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:opacity-70"
                >
                  {loggingOut && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{loggingOut ? "Keluar..." : "Ya, Keluar"}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
