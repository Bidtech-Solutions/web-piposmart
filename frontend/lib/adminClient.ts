import type { AdminPermissionKey, AdminRole } from "@/lib/adminPermissions";
import type { Device, Paginated, Post } from "@/lib/api";

export const ARTICLE_CATEGORIES = [
  "Promo",
  "Tips Laundry",
  "Strategi Bisnis Laundry",
  "Tips Keuangan Laundry",
  "Operasional Bisnis Laundry",
] as const;

export const DEVICE_CATEGORIES = ["POS", "Printer", "Kertas Thermal", "Aksesoris"] as const;

export type AdminMedia = {
  id: number;
  key: string;
  file_name: string;
  content_type: string;
  size: number;
  url: string;
  uploaded_by: number;
  created_at: string;
};

export type AdminInquiry = {
  id: number;
  source: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
};

export type AdminStats = {
  published_posts: number;
  draft_posts: number;
  featured_promos?: number;
  media_count: number;
  inquiry_count: number;
  comments_count?: number;
  hidden_comments?: number;
  pending_comments?: number;
  devices_count?: number;
  category_counts?: { category: string; count: number }[];
};

export type AdminComment = {
  id: number;
  created_at: string;
  post_slug: string;
  parent_id: number | null;
  author_name: string;
  author_email: string;
  author_website: string;
  content: string;
  status: "pending" | "approved" | "hidden";
};

export type AdminUserItem = {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  permissions: AdminPermissionKey[];
  created_at: string;
  updated_at: string;
};

export class AdminApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const MAX_UPLOAD_WIDTH = 1920;
const WEBP_QUALITY = 0.86;

/** Konversi otomatis file gambar raster (JPG/PNG/WebP/dll.) ke WebP ringan sebelum diunggah ke RustFS. */
async function convertImageToWebP(file: File): Promise<File> {
  if (typeof document === "undefined") return file;
  const type = (file.type || "").toLowerCase();
  if (!type.startsWith("image/") || type === "image/svg+xml" || type === "image/gif") {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const needsResize = bitmap.width > MAX_UPLOAD_WIDTH;
    const targetW = needsResize ? MAX_UPLOAD_WIDTH : bitmap.width;
    const targetH = needsResize ? Math.max(1, Math.round((bitmap.height * MAX_UPLOAD_WIDTH) / bitmap.width)) : bitmap.height;

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", WEBP_QUALITY),
    );
    if (!webpBlob || webpBlob.type !== "image/webp") {
      return file;
    }

    // Jika file asli sudah WebP dengan ukuran lebih kecil dan tidak perlu resize, pertahankan file asli.
    if (type === "image/webp" && !needsResize && webpBlob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^/.]+$/, "") || "gambar";
    return new File([webpBlob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

async function adminRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/admin/api/${path}`, {
    ...init,
    cache: "no-store",
  });
  if (res.status === 401) {
    throw new AdminApiError(401, "Sesi berakhir. Silakan muat ulang halaman untuk masuk kembali.");
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new AdminApiError(res.status, body.error ?? res.statusText);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export const adminApi = {
  listPosts: (params: {
    page?: number;
    limit?: number;
    q?: string;
    status?: string;
    locale?: string;
    featuredPromo?: boolean;
    type?: "article" | "promo";
  }) => {
    const sp = new URLSearchParams();
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    if (params.q) sp.set("q", params.q);
    if (params.status) sp.set("status", params.status);
    if (params.locale) sp.set("locale", params.locale);
    if (params.featuredPromo) sp.set("featured_promo", "true");
    if (params.type) sp.set("type", params.type);
    return adminRequest<Paginated<Post>>(`posts?${sp.toString()}`);
  },
  createPost: (payload: {
    slug: string;
    locale: string;
    title: string;
    type?: "article" | "promo";
    category: string;
    excerpt: string;
    content: string;
    cover_url: string;
    status: "draft" | "published";
    featured_promo?: boolean;
    promo_order?: number;
  }) =>
    adminRequest<Post>("posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  updatePost: (
    id: number,
    payload: {
      slug: string;
      locale: string;
      title: string;
      type?: "article" | "promo";
      category: string;
      excerpt: string;
      content: string;
      cover_url: string;
      status: "draft" | "published";
      featured_promo?: boolean;
      promo_order?: number;
    },
  ) =>
    adminRequest<Post>(`posts/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deletePost: (id: number) => adminRequest<void>(`posts/${id}`, { method: "DELETE" }),

  listDevices: (q = "", active = "") => {
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    if (active) sp.set("active", active);
    const qs = sp.toString();
    return adminRequest<{ data: Device[]; total: number }>(qs ? `devices?${qs}` : "devices");
  },
  createDevice: (payload: {
    name: string;
    category: string;
    price: number;
    description: string;
    image_url: string;
    sort_order: number;
    active: boolean;
  }) =>
    adminRequest<Device>("devices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  updateDevice: (
    id: number,
    payload: {
      name: string;
      category: string;
      price: number;
      description: string;
      image_url: string;
      sort_order: number;
      active: boolean;
    },
  ) =>
    adminRequest<Device>(`devices/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteDevice: (id: number) => adminRequest<void>(`devices/${id}`, { method: "DELETE" }),

  // Mitra, paket, dan pelanggan: bentuk CRUD-nya sama.
  listContent: <T>(resource: string) => adminRequest<{ data: T[]; total: number }>(resource),
  saveContent: <T>(resource: string, id: number | null, payload: Record<string, unknown>) =>
    adminRequest<T>(id === null ? resource : `${resource}/${id}`, {
      method: id === null ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteContent: (resource: string, id: number) => adminRequest<void>(`${resource}/${id}`, { method: "DELETE" }),

  listMedia: (page = 1, limit = 24, q = "") => {
    const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (q.trim()) sp.set("q", q.trim());
    return adminRequest<Paginated<AdminMedia>>(`media?${sp.toString()}`);
  },
  uploadMedia: async (file: File) => {
    const optimized = await convertImageToWebP(file);
    const form = new FormData();
    form.append("file", optimized);
    return adminRequest<AdminMedia>("media", { method: "POST", body: form });
  },
  deleteMedia: (id: number) => adminRequest<void>(`media/${id}`, { method: "DELETE" }),

  listInquiries: (page = 1, limit = 20, source = "") => {
    const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (source) sp.set("source", source);
    return adminRequest<Paginated<AdminInquiry>>(`inquiries?${sp.toString()}`);
  },
  deleteInquiry: (id: number) => adminRequest<void>(`inquiries/${id}`, { method: "DELETE" }),

  listComments: (page = 1, limit = 20, status = "") => {
    const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) sp.set("status", status);
    return adminRequest<Paginated<AdminComment>>(`comments?${sp.toString()}`);
  },
  updateCommentStatus: (id: number, status: "approved" | "hidden") =>
    adminRequest<AdminComment>(`comments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }),
  deleteComment: (id: number) => adminRequest<void>(`comments/${id}`, { method: "DELETE" }),

  listUsers: () => adminRequest<{ data: AdminUserItem[]; total: number }>("users"),
  createUser: (payload: {
    name: string;
    email: string;
    password: string;
    role: "master" | "admin" | "media";
    active?: boolean;
    permissions?: string[];
  }) =>
    adminRequest<AdminUserItem>("users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  updateUser: (
    id: number,
    payload: {
      name?: string;
      email?: string;
      password?: string;
      role?: "master" | "admin" | "media";
      active?: boolean;
      permissions?: string[];
      revoke_sessions?: boolean;
    },
  ) =>
    adminRequest<AdminUserItem>(`users/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteUser: (id: number) => adminRequest<void>(`users/${id}`, { method: "DELETE" }),

  updateProfile: async (payload: { name?: string; current_password?: string; new_password?: string }) => {
    const res = await fetch("/admin/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; user?: AdminUserItem };
    if (!res.ok) {
      throw new AdminApiError(res.status, data.error || `Gagal memperbarui profil (HTTP ${res.status})`);
    }
    return data.user;
  },

  logout: () => fetch("/admin/api/logout", { method: "POST" }),
};

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateTime(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
