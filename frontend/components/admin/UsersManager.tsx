"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Ban,
  CheckCircle2,
  KeyRound,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";

import {
  ADMIN_PERMISSION_META,
  ALL_PERMISSIONS,
  ROLE_LABELS,
  ROLE_PERMISSION_PRESETS,
  type AdminPermissionKey,
  type AdminRole,
} from "@/lib/adminPermissions";
import { adminApi, formatDateTime, type AdminUserItem } from "@/lib/adminClient";
import AdminPageHeader from "./AdminPageHeader";
import AdminToast, { type ToastMessage } from "./AdminToast";
import ViewModeToggle, { useAdminViewMode } from "./ViewModeToggle";

type AssignableRole = "master" | "admin" | "media";

const ROLE_DESCRIPTIONS: Record<AssignableRole, string> = {
  master: "Kendali penuh seluruh modul, kelola akun, cabut hak akses, dan putus sesi login.",
  admin: "Akses operasional penuh (artikel, promo, media, komentar, mitra, paket, pelanggan, perangkat, pesan) tanpa Kelola Akun.",
  media: "Khusus konten media: Artikel, Promo, Galeri Media, dan moderasi Komentar.",
};

const ROLE_BADGE_CLASS: Record<AdminRole, string> = {
  master: "bg-[#fdecec] text-brand ring-1 ring-red-200/80",
  admin: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/70",
  media: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
  editor: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
};

const PERMISSION_LABEL_MAP = new Map(ADMIN_PERMISSION_META.map((m) => [m.key, m.label]));

function normalizeRoleForForm(role: AdminRole): AssignableRole {
  if (role === "master" || role === "admin") return role;
  return "media";
}

export default function UsersManager({
  currentUserId,
  initialUsers,
}: {
  currentUserId: number;
  initialUsers: AdminUserItem[];
}) {
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | AssignableRole>("");
  const [viewMode, handleViewChange] = useAdminViewMode("pipo_admin_users_view", "list");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastMessage>(null);

  // State modal tambah / edit akun & cabut izin granular
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUserItem | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AssignableRole>("media");
  const [active, setActive] = useState(true);
  const [permissions, setPermissions] = useState<AdminPermissionKey[]>(ROLE_PERMISSION_PRESETS.media);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const activeMasterCount = useMemo(
    () => users.filter((u) => u.role === "master" && u.active).length,
    [users],
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter) {
        const normalized = normalizeRoleForForm(u.role);
        if (normalized !== roleFilter) return false;
      }
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, search, roleFilter]);

  const totalAktif = users.filter((u) => u.active).length;
  const totalDicabut = users.length - totalAktif;

  function openCreateModal() {
    setEditing(null);
    setName("");
    setEmail("");
    setPassword("");
    setRole("media");
    setActive(true);
    setPermissions([...ROLE_PERMISSION_PRESETS.media]);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(u: AdminUserItem) {
    const formRole = normalizeRoleForForm(u.role);
    setEditing(u);
    setName(u.name);
    setEmail(u.email);
    setPassword("");
    setRole(formRole);
    setActive(u.active);
    setPermissions(
      formRole === "master"
        ? [...ALL_PERMISSIONS]
        : Array.isArray(u.permissions)
          ? [...u.permissions]
          : [...ROLE_PERMISSION_PRESETS[formRole]],
    );
    setFormError("");
    setModalOpen(true);
  }

  function handleRoleChange(nextRole: AssignableRole) {
    setRole(nextRole);
    setPermissions([...ROLE_PERMISSION_PRESETS[nextRole]]);
  }

  function togglePermission(key: AdminPermissionKey) {
    if (role === "master") return;
    setPermissions((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : ALL_PERMISSIONS.filter((k) => k === key || prev.includes(k)),
    );
  }

  function isProtectedLastMaster(u: AdminUserItem) {
    return u.role === "master" && u.active && activeMasterCount <= 1;
  }

  async function refreshUsers() {
    const res = await adminApi.listUsers();
    setUsers(res.data);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) {
      setFormError("Nama wajib diisi.");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setFormError("Alamat email tidak valid.");
      return;
    }
    if (!editing && password.length < 8) {
      setFormError("Kata sandi minimal 8 karakter.");
      return;
    }
    if (editing && password.length > 0 && password.length < 8) {
      setFormError("Kata sandi baru minimal 8 karakter.");
      return;
    }

    setSaving(true);
    try {
      const targetPerms = role === "master" ? ALL_PERMISSIONS : permissions;
      if (editing) {
        await adminApi.updateUser(editing.id, {
          name: cleanName,
          email: cleanEmail,
          role,
          active,
          permissions: targetPerms,
          ...(password ? { password } : {}),
        });
        setToast({ type: "success", text: `Akun "${cleanName}" berhasil diperbarui.` });
      } else {
        await adminApi.createUser({
          name: cleanName,
          email: cleanEmail,
          password,
          role,
          active,
          permissions: targetPerms,
        });
        setToast({ type: "success", text: `Akun "${cleanName}" (${ROLE_LABELS[role]}) berhasil dibuat.` });
      }
      await refreshUsers();
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan data akun.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleAccountActive(u: AdminUserItem) {
    const nextActive = !u.active;
    const actionLabel = nextActive ? "mengaktifkan kembali" : "mencabut akses";
    if (!nextActive && !window.confirm(`Cabut seluruh hak akses untuk "${u.name}"? Sesi login akun ini akan langsung diputus.`)) {
      return;
    }
    setBusyId(u.id);
    try {
      const updated = await adminApi.updateUser(u.id, { active: nextActive });
      setUsers((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setToast({
        type: "success",
        text: nextActive
          ? `Akses akun "${u.name}" telah diaktifkan kembali.`
          : `Hak akses "${u.name}" dicabut dan sesi loginnya diputus.`,
      });
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : `Gagal ${actionLabel} akun.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function revokeSessionsOnly(u: AdminUserItem) {
    if (!window.confirm(`Putus semua sesi aktif milik "${u.name}" sehingga harus login ulang?`)) return;
    setBusyId(u.id);
    try {
      await adminApi.updateUser(u.id, { revoke_sessions: true });
      setToast({ type: "success", text: `Semua sesi aktif "${u.name}" berhasil diputus.` });
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memutus sesi login.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(u: AdminUserItem) {
    if (!window.confirm(`Hapus permanen akun "${u.name}" (${u.email})?`)) return;
    setBusyId(u.id);
    try {
      await adminApi.deleteUser(u.id);
      setUsers((prev) => prev.filter((row) => row.id !== u.id));
      setToast({ type: "success", text: `Akun "${u.name}" telah dihapus.` });
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus akun.",
      });
    } finally {
      setBusyId(null);
    }
  }

  const isEditingSelf = editing?.id === currentUserId;
  const isEditingLastMaster = editing ? isProtectedLastMaster(editing) : false;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Kelola Akun & Hak Akses"
        description="Tambahkan akun Master, Admin, atau Media, atur menu yang boleh dibuka, dan cabut akses kapan saja."
        badge={`${users.length} akun`}
        actions={
          <>
            <ViewModeToggle value={viewMode} onChange={handleViewChange} />
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark sm:text-sm"
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
              Tambah Akun
            </button>
          </>
        }
      />

      {/* Ringkasan */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="flex items-center gap-3.5 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fdecec] text-brand">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-gray-500">Total Akun</div>
            <div className="font-heading text-xl font-bold tabular-nums text-gray-900">{users.length}</div>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-gray-500">Akun Aktif</div>
            <div className="font-heading text-xl font-bold tabular-nums text-gray-900">{totalAktif}</div>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-gray-500">Akses Dicabut</div>
            <div className="font-heading text-xl font-bold tabular-nums text-gray-900">{totalDicabut}</div>
          </div>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email akun..."
            className="w-full rounded-xl border border-gray-200 bg-[#f8f9fb] py-2 pl-9 pr-3 text-xs text-gray-800 outline-none transition focus:border-brand focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { label: "Semua", value: "" },
              { label: "Master", value: "master" },
              { label: "Admin", value: "admin" },
              { label: "Media", value: "media" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => setRoleFilter(tab.value)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                roleFilter === tab.value
                  ? "bg-brand text-white"
                  : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Akun (List dengan thead vs Grid) */}
      {filteredUsers.length === 0 ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white px-6 py-12 text-center text-sm text-gray-500 shadow-2xs">
          Tidak ada akun yang cocok dengan filter pencarian.
        </div>
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-[#fafbfc] text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Akun</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Hak Akses Menu</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUserId;
                  const isLastMaster = isProtectedLastMaster(u);
                  const perms = u.role === "master" ? ALL_PERMISSIONS : (u.permissions ?? []);
                  const isBusy = busyId === u.id;

                  return (
                    <tr key={u.id} className={`transition ${!u.active ? "bg-red-50/30" : "hover:bg-[#fafbfc]"}`}>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-gray-900">{u.name}</span>
                          {isSelf && (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                              Akun Anda
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500">{u.email}</div>
                        <div className="text-[11px] text-gray-400">Dibuat {formatDateTime(u.created_at)}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ROLE_BADGE_CLASS[u.role]}`}>
                          {ROLE_LABELS[u.role]}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            u.active ? "bg-emerald-50 text-emerald-700" : "bg-red-100 text-red-700"
                          }`}
                        >
                          {u.active ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Aktif
                            </>
                          ) : (
                            <>
                              <Ban className="h-3 w-3" />
                              Akses Dicabut
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        {u.role === "master" ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#fdecec]/80 px-2.5 py-1 text-[11px] font-semibold text-brand">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Semua Menu + Kelola Akun
                          </span>
                        ) : perms.length === 0 ? (
                          <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
                            Semua modul dibatasi
                          </span>
                        ) : (
                          <div className="flex max-w-sm flex-wrap gap-1">
                            {perms.map((p) => (
                              <span
                                key={p}
                                className="rounded-md border border-gray-200 bg-[#fafbfc] px-2 py-0.5 text-[11px] font-medium text-gray-700"
                              >
                                {PERMISSION_LABEL_MAP.get(p) ?? p}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditModal(u)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-brand/40 hover:text-brand disabled:opacity-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Atur Izin
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || isSelf || isLastMaster}
                            title={
                              isSelf
                                ? "Tidak dapat mencabut akses akun Anda sendiri"
                                : isLastMaster
                                  ? "Minimal harus ada 1 akun Master yang aktif"
                                  : u.active
                                    ? "Cabut semua akses akun ini & putus sesi login"
                                    : "Aktifkan kembali akun ini"
                            }
                            onClick={() => void toggleAccountActive(u)}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                              u.active
                                ? "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {u.active ? (
                              <>
                                <Ban className="h-3.5 w-3.5" />
                                Cabut
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Aktifkan
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            title="Putus semua sesi login aktif (paksa login ulang)"
                            aria-label={`Putus sesi ${u.name}`}
                            onClick={() => void revokeSessionsOnly(u)}
                            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 transition hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || isSelf || isLastMaster}
                            title={
                              isSelf
                                ? "Tidak dapat menghapus akun sendiri"
                                : isLastMaster
                                  ? "Akun Master terakhir tidak dapat dihapus"
                                  : "Hapus akun"
                            }
                            onClick={() => void handleDelete(u)}
                            aria-label={`Hapus akun ${u.name}`}
                            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-white p-1.5 text-red-600 transition hover:border-red-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredUsers.map((u) => {
            const isSelf = u.id === currentUserId;
            const isLastMaster = isProtectedLastMaster(u);
            const perms = u.role === "master" ? ALL_PERMISSIONS : (u.permissions ?? []);
            const isBusy = busyId === u.id;

            return (
              <article
                key={u.id}
                className={`flex flex-col rounded-2xl border p-5 shadow-2xs transition ${
                  !u.active ? "border-red-200/80 bg-red-50/30" : "border-gray-200/80 bg-white hover:border-brand/30"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="font-heading text-sm font-bold text-gray-900">{u.name}</h2>
                      {isSelf && (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                          Anda
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs text-gray-500">{u.email}</div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ROLE_BADGE_CLASS[u.role]}`}>
                    {ROLE_LABELS[u.role]}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-gray-400">
                  <span>Dibuat {formatDateTime(u.created_at)}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      u.active ? "bg-emerald-50 text-emerald-700" : "bg-red-100 text-red-700"
                    }`}
                  >
                    {u.active ? "Aktif" : "Dicabut"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {u.role === "master" ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#fdecec]/80 px-2.5 py-1 text-[11px] font-semibold text-brand">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Semua Menu + Kelola Akun
                    </span>
                  ) : perms.length === 0 ? (
                    <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
                      Semua modul dibatasi
                    </span>
                  ) : (
                    perms.map((p) => (
                      <span
                        key={p}
                        className="rounded-lg border border-gray-200 bg-[#fafbfc] px-2 py-0.5 text-[11px] font-medium text-gray-700"
                      >
                        {PERMISSION_LABEL_MAP.get(p) ?? p}
                      </span>
                    ))
                  )}
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-gray-100 pt-3 mt-4">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEditModal(u)}
                    className="flex-1 inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:border-brand/40 hover:text-brand disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Atur Izin
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || isSelf || isLastMaster}
                    onClick={() => void toggleAccountActive(u)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40 ${
                      u.active
                        ? "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    {u.active ? "Cabut" : "Aktifkan"}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    aria-label={`Putus sesi ${u.name}`}
                    onClick={() => void revokeSessionsOnly(u)}
                    className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white p-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || isSelf || isLastMaster}
                    aria-label={`Hapus akun ${u.name}`}
                    onClick={() => void handleDelete(u)}
                    className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Akun & Cabut Hak Akses */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" onClick={() => !saving && setModalOpen(false)} />
          <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <h2 className="font-heading text-lg font-bold text-gray-900">
                  {editing ? `Atur Akun: ${editing.name}` : "Tambah Akun Baru"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Pilih role dan tentukan modul dashboard mana saja yang dapat diakses akun ini.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-700">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Tim Media Piposmart"
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-700">Email Login</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="media@piposmart.com"
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                    <KeyRound className="h-3.5 w-3.5 text-gray-400" />
                    {editing ? "Reset Kata Sandi (opsional)" : "Kata Sandi"}
                  </label>
                  <input
                    type="password"
                    required={!editing}
                    minLength={editing ? undefined : 8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editing ? "Kosongkan jika tidak diubah" : "Minimal 8 karakter"}
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-700">Status Akses Akun</label>
                  <div className="flex h-[42px] items-center justify-between rounded-xl border border-gray-200 bg-[#fafbfc] px-3.5">
                    <span className={`text-xs font-semibold ${active ? "text-emerald-700" : "text-red-600"}`}>
                      {active ? "Aktif (boleh login)" : "Dicabut (blokir login & sesi)"}
                    </span>
                    <input
                      type="checkbox"
                      checked={active}
                      disabled={isEditingSelf || isEditingLastMaster}
                      onChange={(e) => setActive(e.target.checked)}
                      aria-label="Status aktif akun"
                      className="h-4 w-4 cursor-pointer accent-brand disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>

              {/* Role selector */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-700">Pilih Role</label>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {(["master", "admin", "media"] as const).map((r) => {
                    const selected = role === r;
                    const lockRole = (isEditingSelf || isEditingLastMaster) && r !== "master";
                    return (
                      <button
                        key={r}
                        type="button"
                        disabled={lockRole}
                        onClick={() => handleRoleChange(r)}
                        className={`cursor-pointer rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                          selected
                            ? "border-brand bg-[#fff5f6] ring-1 ring-brand/30"
                            : "border-gray-200 bg-white hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-heading text-xs font-bold text-gray-900">{ROLE_LABELS[r]}</span>
                          {selected && <CheckCircle2 className="h-4 w-4 text-brand" />}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-gray-500">{ROLE_DESCRIPTIONS[r]}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Granular permission toggles */}
              <div className="rounded-2xl border border-gray-200 bg-[#fafbfc] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-gray-900">Hak Akses Menu Dashboard</h3>
                    <p className="text-[11px] text-gray-500">
                      Hilangkan centang pada menu untuk mencabut akses modul tertentu dari akun ini.
                    </p>
                  </div>
                  {role !== "master" && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPermissions([...ROLE_PERMISSION_PRESETS[role]])}
                        className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Preset {ROLE_LABELS[role]}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPermissions([...ALL_PERMISSIONS])}
                        className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => setPermissions([])}
                        className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                      >
                        Cabut Semua Menu
                      </button>
                    </div>
                  )}
                </div>

                {role === "master" ? (
                  <div className="mt-3 rounded-xl border border-red-200/80 bg-[#fdecec]/60 px-3.5 py-2.5 text-xs font-medium text-brand">
                    Akun dengan role Master selalu memiliki akses penuh ke seluruh modul dan menu Kelola Akun.
                  </div>
                ) : (
                  <div className="mt-3.5 grid gap-4 sm:grid-cols-2">
                    {(
                      [
                        { group: "media" as const, title: "Konten & Media" },
                        { group: "bisnis" as const, title: "Bisnis & Kemitraan" },
                      ]
                    ).map((sec) => (
                      <div key={sec.group} className="space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{sec.title}</div>
                        <div className="space-y-1.5">
                          {ADMIN_PERMISSION_META.filter((m) => m.group === sec.group).map((meta) => {
                            const checked = permissions.includes(meta.key);
                            return (
                              <label
                                key={meta.key}
                                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition ${
                                  checked ? "border-brand/30 bg-white" : "border-gray-200/70 bg-gray-50/70 opacity-75"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => togglePermission(meta.key)}
                                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-brand"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-gray-900">{meta.label}</div>
                                  <div className="text-[11px] leading-snug text-gray-500">{meta.description}</div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-brand px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Buat Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
