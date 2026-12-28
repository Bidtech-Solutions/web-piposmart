"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, KeyRound, LayoutGrid, List, ShieldCheck, User } from "lucide-react";

import {
  ADMIN_PERMISSION_META,
  ALL_PERMISSIONS,
  ROLE_LABELS,
  hasPermission,
  type AdminRole,
  type AdminUser,
} from "@/lib/adminPermissions";
import { adminApi } from "@/lib/adminClient";
import AdminPageHeader from "./AdminPageHeader";
import AdminToast, { type ToastMessage } from "./AdminToast";
import { GLOBAL_DEFAULT_VIEW_KEY, type ViewMode } from "./ViewModeToggle";

const ROLE_BADGE_CLASS: Record<AdminRole, string> = {
  master: "bg-[#fdecec] text-brand ring-1 ring-red-200/80",
  admin: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/70",
  media: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
  editor: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
};

const VIEW_KEYS_TO_SYNC = [
  "pipo_admin_articles_view",
  "pipo_admin_promo_view",
  "pipo_admin_partners_view",
  "pipo_admin_plans_view",
  "pipo_admin_customers_view",
  "pipo_admin_devices_view",
  "pipo_admin_media_view",
  "pipo_admin_comments_view",
  "pipo_admin_inquiries_view",
  "pipo_admin_users_view",
];

export default function SettingsPanel({ user }: { user: AdminUser }) {
  const router = useRouter();
  const [name, setName] = useState(user.name || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [defaultView, setDefaultView] = useState<ViewMode>("list");
  const [toast, setToast] = useState<ToastMessage>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(GLOBAL_DEFAULT_VIEW_KEY);
      if (saved === "grid" || saved === "list") {
        queueMicrotask(() => setDefaultView(saved));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const grantedPermissions =
    user.role === "master"
      ? ALL_PERMISSIONS
      : ADMIN_PERMISSION_META.filter((m) => hasPermission(user, m.key)).map((m) => m.key);

  const permLabelMap = new Map(ADMIN_PERMISSION_META.map((m) => [m.key, m.label]));

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) {
      setToast({ type: "error", text: "Nama tampilan wajib diisi." });
      return;
    }
    setSavingProfile(true);
    try {
      await adminApi.updateProfile({ name: clean });
      setToast({ type: "success", text: "Profil akun berhasil diperbarui." });
      router.refresh();
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Gagal memperbarui profil." });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePassword(e: FormEvent) {
    e.preventDefault();
    if (!currentPassword) {
      setToast({ type: "error", text: "Kata sandi saat ini wajib diisi." });
      return;
    }
    if (newPassword.length < 8) {
      setToast({ type: "error", text: "Kata sandi baru minimal 8 karakter." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setToast({ type: "error", text: "Konfirmasi kata sandi baru tidak cocok." });
      return;
    }
    setSavingPassword(true);
    try {
      await adminApi.updateProfile({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setToast({
        type: "success",
        text: "Kata sandi berhasil diperbarui. Sesi di perangkat lain otomatis diputus.",
      });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Gagal mengubah kata sandi." });
    } finally {
      setSavingPassword(false);
    }
  }

  function applyDefaultView(mode: ViewMode) {
    setDefaultView(mode);
    try {
      window.localStorage.setItem(GLOBAL_DEFAULT_VIEW_KEY, mode);
      for (const k of VIEW_KEYS_TO_SYNC) {
        window.localStorage.setItem(k, mode);
      }
      setToast({
        type: "success",
        text: `Mode tampilan default semua halaman dashboard diatur ke ${mode === "list" ? "List (Tabel)" : "Grid (Kartu)"}.`,
      });
    } catch {
      setToast({ type: "error", text: "Gagal menyimpan preferensi tampilan di browser." });
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Pengaturan Akun"
        description="Kelola profil, ubah kata sandi, cek hak akses role Anda, dan atur tampilan default dashboard."
        badge={ROLE_LABELS[user.role]}
        actions={
          user.role === "master" ? (
            <Link
              href="/admin/akun"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark sm:text-sm"
            >
              <ShieldCheck className="h-4 w-4" strokeWidth={2.2} />
              Kelola Akun &amp; Role
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : undefined
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Kartu Profil & Hak Akses */}
        <section className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-gray-900">
              <User className="h-4 w-4 text-brand" />
              Profil &amp; Hak Akses Akun
            </h2>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ROLE_BADGE_CLASS[user.role]}`}>
              Role: {ROLE_LABELS[user.role]}
            </span>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div>
              <label htmlFor="settings-name" className="block text-xs font-semibold text-gray-700">
                Nama Tampilan
              </label>
              <input
                id="settings-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama pengelola akun"
                className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
              />
            </div>

            <div>
              <label htmlFor="settings-email" className="block text-xs font-semibold text-gray-700">
                Email Login
              </label>
              <input
                id="settings-email"
                type="email"
                disabled
                value={user.email}
                className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-500"
              />
            </div>

            <div className="rounded-xl border border-gray-100 bg-[#fafbfc] p-3.5">
              <div className="text-xs font-semibold text-gray-700">
                Menu Dashboard yang Aktif ({grantedPermissions.length}/{ALL_PERMISSIONS.length})
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {user.role === "master" && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#fdecec] px-2.5 py-1 text-[11px] font-semibold text-brand">
                    <ShieldCheck className="h-3 w-3" />
                    Kelola Akun (Master)
                  </span>
                )}
                {grantedPermissions.length === 0 ? (
                  <span className="text-xs text-amber-700">Belum ada izin menu aktif. Hubungi Master.</span>
                ) : (
                  grantedPermissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-700"
                    >
                      {permLabelMap.get(perm) ?? perm}
                    </span>
                  ))
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark disabled:opacity-60"
            >
              {savingProfile ? "Menyimpan..." : "Simpan Nama Profil"}
            </button>
          </form>
        </section>

        {/* Kolom Kanan: Keamanan + Preferensi Tampilan */}
        <div className="space-y-5">
          <section className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-2xs">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-gray-900">
              <KeyRound className="h-4 w-4 text-brand" />
              Keamanan &amp; Ganti Kata Sandi
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Mengganti kata sandi akan otomatis memutus sesi login di perangkat lain demi keamanan akun.
            </p>

            <form onSubmit={handleSavePassword} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="settings-current-pw" className="block text-xs font-semibold text-gray-700">
                  Kata Sandi Saat Ini
                </label>
                <input
                  id="settings-current-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Masukkan kata sandi sekarang"
                  className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="settings-new-pw" className="block text-xs font-semibold text-gray-700">
                    Kata Sandi Baru
                  </label>
                  <input
                    id="settings-new-pw"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
                  />
                </div>
                <div>
                  <label htmlFor="settings-confirm-pw" className="block text-xs font-semibold text-gray-700">
                    Ulangi Kata Sandi Baru
                  </label>
                  <input
                    id="settings-confirm-pw"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ketik ulang kata sandi"
                    className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="cursor-pointer rounded-xl bg-gray-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
              >
                {savingPassword ? "Memproses..." : "Perbarui Kata Sandi"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-2xs">
            <h2 className="font-heading text-base font-bold text-gray-900">Preferensi Tampilan Dashboard</h2>
            <p className="mt-1 text-xs text-gray-500">
              Atur tampilan default seluruh halaman konten (*Artikel, Promo, Paket, Mitra, Media, Komentar, dll.*).
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => applyDefaultView("list")}
                className={`flex cursor-pointer items-center justify-between rounded-xl border p-3.5 text-left transition ${
                  defaultView === "list"
                    ? "border-brand bg-[#fff5f6] ring-1 ring-brand/25"
                    : "border-gray-200 bg-white hover:border-gray-300"
                }`}
              >
                <span className="flex items-center gap-2.5 text-xs font-semibold text-gray-900">
                  <List className="h-4 w-4 text-brand" />
                  Mode List (Tabel)
                </span>
                {defaultView === "list" && <CheckCircle2 className="h-4 w-4 text-brand" />}
              </button>

              <button
                type="button"
                onClick={() => applyDefaultView("grid")}
                className={`flex cursor-pointer items-center justify-between rounded-xl border p-3.5 text-left transition ${
                  defaultView === "grid"
                    ? "border-brand bg-[#fff5f6] ring-1 ring-brand/25"
                    : "border-gray-200 bg-white hover:border-gray-300"
                }`}
              >
                <span className="flex items-center gap-2.5 text-xs font-semibold text-gray-900">
                  <LayoutGrid className="h-4 w-4 text-brand" />
                  Mode Grid (Kartu)
                </span>
                {defaultView === "grid" && <CheckCircle2 className="h-4 w-4 text-brand" />}
              </button>
            </div>
          </section>
        </div>
      </div>

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
