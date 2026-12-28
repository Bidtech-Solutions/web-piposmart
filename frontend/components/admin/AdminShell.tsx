"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Plus,
  Printer,
  Search,
  Settings,
  ShieldCheck,
  X,
  Tag,
  Handshake,
  Package,
  Users,
} from "lucide-react";

import sidebarCta3d from "@/assets/images/admin/sidebar-cta-3d.webp";
import logoMark from "@/assets/images/logo/logo-mark.webp";
import { hasPermission, ROLE_LABELS, type AdminPermissionKey, type AdminUser } from "@/lib/adminPermissions";
import { adminApi } from "@/lib/adminClient";

type NavItem = {
  href: string;
  label: string;
  exact: boolean;
  permission?: AdminPermissionKey;
  masterOnly?: boolean;
  icon: (cls: string) => ReactNode;
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/admin",
    label: "Dashboard",
    exact: true,
    icon: (cls) => <LayoutDashboard className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/artikel",
    label: "Artikel",
    exact: false,
    permission: "artikel",
    icon: (cls) => <FileText className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/promo",
    label: "Promo",
    exact: false,
    permission: "promo",
    icon: (cls) => <Tag className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/mitra",
    label: "Mitra Partner",
    exact: false,
    permission: "mitra",
    icon: (cls) => <Handshake className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/paket",
    label: "Paket",
    exact: false,
    permission: "paket",
    icon: (cls) => <Package className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/pelanggan",
    label: "Pelanggan",
    exact: false,
    permission: "pelanggan",
    icon: (cls) => <Users className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/perangkat",
    label: "Daftar Perangkat",
    exact: false,
    permission: "perangkat",
    icon: (cls) => <Printer className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/media",
    label: "Galeri Media",
    exact: false,
    permission: "media",
    icon: (cls) => <ImageIcon className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/komentar",
    label: "Komentar",
    exact: false,
    permission: "komentar",
    icon: (cls) => <MessageSquare className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/pesan",
    label: "Pesan Kemitraan",
    exact: false,
    permission: "pesan",
    icon: (cls) => <Mail className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/pengaturan",
    label: "Pengaturan",
    exact: false,
    icon: (cls) => <Settings className={cls} strokeWidth={1.8} />,
  },
  {
    href: "/admin/akun",
    label: "Kelola Akun",
    exact: false,
    masterOnly: true,
    icon: (cls) => <ShieldCheck className={cls} strokeWidth={1.8} />,
  },
];

function userInitial(user: AdminUser) {
  const src = (user.name || user.email).trim();
  return (src[0] ?? "A").toUpperCase();
}

export default function AdminShell({ user, children }: { user: AdminUser; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const isEditorRoute = /^\/admin\/(artikel|promo)\/(baru|\d+)$/.test(pathname);
  const canArticle = hasPermission(user, "artikel");
  const canPromo = hasPermission(user, "promo");
  const canMedia = hasPermission(user, "media");
  const canComments = hasPermission(user, "komentar");

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (item.masterOnly) return user.role === "master";
    if (item.permission) return hasPermission(user, item.permission);
    return true;
  });

  const searchTarget = canArticle ? "/admin/artikel" : canPromo ? "/admin/promo" : canMedia ? "/admin/media" : "";

  const sidebarCta = canArticle
    ? { href: "/admin/artikel/baru", label: "Tulis Artikel" }
    : canPromo
      ? { href: "/admin/promo/baru", label: "Buat Promo" }
      : canMedia
        ? { href: "/admin/media", label: "Buka Galeri" }
        : null;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        if (!searchRef.current) return;
        e.preventDefault();
        searchRef.current.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await adminApi.logout();
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  function handleGlobalSearch(e: FormEvent) {
    e.preventDefault();
    if (!searchTarget) return;
    const q = searchValue.trim();
    if (!q) {
      router.push(searchTarget);
      return;
    }
    router.push(`${searchTarget}?q=${encodeURIComponent(q)}`);
  }

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const brandHeader = (
    <Link href="/admin" className="flex items-center gap-2.5">
      <Image src={logoMark} alt="Logo Piposmart" width={36} height={36} className="h-9 w-9 shrink-0 object-contain" priority />
      <div className="leading-tight">
        <div className="font-heading text-lg font-extrabold tracking-tight text-brand">Piposmart Pro</div>
        <div className="text-[11px] font-medium text-gray-400">CMS Website</div>
      </div>
    </Link>
  );

  const navList = (
    <nav aria-label="Menu Admin" className="mt-3 space-y-1 px-3">
      {visibleNavItems.map((item) => {
        const active = isActive(item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMenuOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
              active
                ? "bg-[#fdecec] font-semibold text-brand before:absolute before:bottom-2 before:left-0 before:top-2 before:w-[3.5px] before:rounded-r-full before:bg-brand"
                : "font-medium text-gray-600 hover:bg-gray-100/80 hover:text-gray-900"
            }`}
          >
            {item.icon(`h-[18px] w-[18px] shrink-0 ${active ? "text-brand" : "text-gray-500"}`)}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const sidebarPromoCard = (
    <div className="p-3.5">
      <div className="rounded-2xl border border-red-100/80 bg-[linear-gradient(155deg,#fff4f5_0%,#ffe6e9_100%)] p-4">
        <div className="mb-2 flex justify-center">
          <Image
            src={sidebarCta3d}
            alt=""
            width={110}
            height={134}
            className="h-20 w-auto object-contain drop-shadow-xs"
          />
        </div>
        <div className="font-heading text-sm font-bold leading-snug text-gray-900">Buat Konten Lebih Mudah</div>
        <p className="mt-1 text-[11px] leading-relaxed text-gray-600">
          Kelola artikel, promo, galeri media, dan interaksi pembaca dalam satu tempat.
        </p>
        {sidebarCta && (
          <Link
            href={sidebarCta.href}
            onClick={() => setMenuOpen(false)}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
            {sidebarCta.label}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f8f9fb]">
      {/* Sidebar desktop — sticky h-screen agar kartu CTA bawah selalu terlihat saat scroll */}
      <aside className="hidden w-64 shrink-0 border-r border-gray-200/75 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="flex h-16 shrink-0 items-center px-5">{brandHeader}</div>
        <div className="flex-1 overflow-y-auto">{navList}</div>
        <div className="shrink-0">{sidebarPromoCard}</div>
      </aside>

      {/* Drawer mobile */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
          <div className="relative flex w-64 max-w-[82vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-gray-100 px-5">
              {brandHeader}
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setMenuOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{navList}</div>
            {sidebarPromoCard}
          </div>
        </div>
      )}

      {/* Kolom konten utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        {!isEditorRoute && (
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-gray-200/75 bg-white px-4 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                aria-label="Buka menu navigasi"
                onClick={() => setMenuOpen(true)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              {searchTarget && (
                <form onSubmit={handleGlobalSearch} className="relative w-full max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    ref={searchRef}
                    type="search"
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    placeholder="Cari artikel, promo, atau media..."
                    className="w-full rounded-xl border border-gray-200 bg-[#f8f9fb] py-2 pl-10 pr-16 text-xs text-gray-800 placeholder:text-gray-400 outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/10"
                  />
                  <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-400 sm:inline">
                    Ctrl + K
                  </kbd>
                </form>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {canComments && (
                <Link
                  href="/admin/komentar"
                  aria-label="Notifikasi komentar"
                  title="Komentar & Notifikasi"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                >
                  <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand ring-2 ring-white" />
                </Link>
              )}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-gray-100"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fdecec] text-xs font-bold text-brand">
                    {userInitial(user)}
                  </span>
                  <div className="hidden max-w-[165px] sm:block">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-semibold text-gray-900">{user.name || "Administrator"}</span>
                      <span className="shrink-0 rounded-full bg-[#fdecec] px-1.5 py-0.5 text-[10px] font-bold text-brand">
                        {ROLE_LABELS[user.role]}
                      </span>
                    </div>
                    <div className="truncate text-[11px] text-gray-400">{user.email}</div>
                  </div>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-gray-400 sm:inline" />
                </button>

                {profileOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} aria-hidden="true" />
                    <div className="absolute right-0 top-12 z-40 w-56 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl">
                      <div className="border-b border-gray-100 px-3 py-2 sm:hidden">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-gray-900">{user.name || "Administrator"}</span>
                          <span className="shrink-0 rounded-full bg-[#fdecec] px-1.5 py-0.5 text-[10px] font-bold text-brand">
                            {ROLE_LABELS[user.role]}
                          </span>
                        </div>
                        <div className="truncate text-[11px] text-gray-400">{user.email}</div>
                      </div>
                      <Link
                        href="/admin/pengaturan"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <span>Pengaturan</span>
                        <Settings className="h-3.5 w-3.5 text-gray-400" />
                      </Link>
                      {user.role === "master" && (
                        <Link
                          href="/admin/akun"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                          <span>Kelola Akun</span>
                          <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                        </Link>
                      )}
                      <Link
                        href="/"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <span>Lihat Situs Publik</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-gray-400" />
                      </Link>
                      <button
                        type="button"
                        disabled={loggingOut}
                        onClick={handleLogout}
                        className="mt-0.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                      >
                        <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
                        <LogOut className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>
        )}

        {isEditorRoute ? (
          <main className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-2 lg:hidden">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700"
              >
                <Menu className="h-3.5 w-3.5" />
                Menu
              </button>
              <div className="flex items-center gap-1.5">
                <Image src={logoMark} alt="Piposmart" width={22} height={22} className="h-5 w-5 object-contain" />
                <span className="font-heading text-sm font-bold text-brand">Piposmart Pro</span>
              </div>
              <span className="w-12" aria-hidden="true" />
            </div>
            {children}
          </main>
        ) : (
          <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6">{children}</main>
        )}
      </div>
    </div>
  );
}
