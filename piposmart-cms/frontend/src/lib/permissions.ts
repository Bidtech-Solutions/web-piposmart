export type AdminRole = "master" | "admin" | "media" | "editor";

export type AdminPermissionKey =
  | "artikel"
  | "promo"
  | "media"
  | "komentar"
  | "mitra"
  | "paket"
  | "pelanggan"
  | "perangkat"
  | "pesan";

export const ALL_PERMISSIONS: AdminPermissionKey[] = [
  "artikel",
  "promo",
  "media",
  "komentar",
  "mitra",
  "paket",
  "pelanggan",
  "perangkat",
  "pesan",
];

export const MEDIA_DEFAULT_PERMISSIONS: AdminPermissionKey[] = [
  "artikel",
  "promo",
  "media",
  "komentar",
];

export const ROLE_PERMISSION_PRESETS: Record<"master" | "admin" | "media", AdminPermissionKey[]> = {
  master: ALL_PERMISSIONS,
  admin: ALL_PERMISSIONS,
  media: MEDIA_DEFAULT_PERMISSIONS,
};

export const ADMIN_PERMISSION_META: {
  key: AdminPermissionKey;
  label: string;
  group: "media" | "bisnis";
  description: string;
}[] = [
  { key: "artikel", label: "Artikel", group: "media", description: "Tulis, ubah, publikasikan, dan hapus artikel blog." },
  { key: "promo", label: "Promo", group: "media", description: "Kelola artikel promo dan urutan promo beranda." },
  { key: "media", label: "Media", group: "media", description: "Unggah dan hapus aset gambar di pustaka media." },
  { key: "komentar", label: "Komentar", group: "media", description: "Moderasi, setujui, sembunyikan, dan hapus komentar." },
  { key: "mitra", label: "Mitra Partner", group: "bisnis", description: "Kelola logo dan daftar mitra kerja sama." },
  { key: "paket", label: "Paket & Harga", group: "bisnis", description: "Kelola paket berlangganan dan daftar fitur harga." },
  { key: "pelanggan", label: "Klien / Logo Mitra", group: "bisnis", description: "Kelola foto klien laundry berlangganan yang tampil di beranda." },
  { key: "perangkat", label: "Daftar Perangkat", group: "bisnis", description: "Kelola katalog perangkat kasir dan harga." },
  { key: "pesan", label: "Pesan Kemitraan", group: "bisnis", description: "Lihat dan kelola pesan kontak / permintaan demo." },
];

export const ROLE_LABELS: Record<AdminRole, string> = {
  master: "Master",
  admin: "Admin",
  media: "Media",
  editor: "Media",
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  active?: boolean;
  permissions?: AdminPermissionKey[];
};

export function hasPermission(
  user: Pick<AdminUser, "role" | "permissions"> | null | undefined,
  perm: AdminPermissionKey,
): boolean {
  if (!user) return false;
  if (user.role === "master") return true;
  if (Array.isArray(user.permissions)) {
    return user.permissions.includes(perm);
  }
  if (user.role === "admin") return true;
  return MEDIA_DEFAULT_PERMISSIONS.includes(perm);
}
