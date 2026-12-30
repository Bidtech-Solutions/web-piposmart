// Thin fetch wrapper for the Go API.
// - Server components call the backend directly over the Docker network (API_INTERNAL_URL).
// - Browser code calls the same-origin "/api" path (Traefik in prod, Next rewrite in dev).

export type PostType = "article" | "promo";

export type Post = {
  id: number;
  slug: string;
  locale: string;
  title: string;
  type?: PostType;
  category?: string;
  excerpt: string;
  content: string;
  cover_url: string;
  status: "draft" | "published";
  views?: number;
  featured_promo?: boolean;
  promo_order?: number;
  published_at: string | null;
  created_at?: string;
  updated_at?: string;
  author?: { id: number; name: string; email: string; role: string };
};

export type Paginated<T> = { data: T[]; page: number; limit: number; total: number };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function baseUrl() {
  if (typeof window !== "undefined") return "";
  return process.env.CMS_INTERNAL_URL ?? process.env.API_INTERNAL_URL ?? "http://localhost:8080";
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? res.statusText);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const postsApi = {
  list: (page = 1, limit = 10, featuredPromo = false, type?: PostType) => {
    const sp = new URLSearchParams({ locale: "id", page: String(page), limit: String(limit) });
    if (featuredPromo) sp.set("featured_promo", "true");
    if (type) sp.set("type", type);
    return api<Paginated<Post>>(`/api/v1/posts?${sp.toString()}`, { cache: "no-store" });
  },
  get: (slug: string) =>
    api<Post>(`/api/v1/posts/${encodeURIComponent(slug)}?locale=id`, { cache: "no-store" }),
  trackView: (slug: string) =>
    fetch(`/api/v1/posts/${encodeURIComponent(slug)}/view?locale=id`, { method: "POST" }).catch(() => {}),
};

export type Device = {
  id: number;
  name: string;
  category: string;
  price: number;
  description: string;
  image_url: string;
  sort_order: number;
  active: boolean;
  created_at?: string;
  updated_at?: string;
};

export const devicesApi = {
  list: () => api<{ data: Device[]; total: number }>("/api/v1/devices", { cache: "no-store" }),
};

export type Partner = {
  id: number;
  name: string;
  logo_url: string;
  sort_order: number;
  active: boolean;
};

export type Plan = {
  id: number;
  name: string;
  featured: boolean;
  price: string;
  strike_price: string;
  subtitle: string;
  period: string;
  monthly_eq: string;
  bullets: string;
  cta_label: string;
  wa_url: string;
  sort_order: number;
  active: boolean;
};

export type Customer = {
  id: number;
  name: string;
  city: string;
  story: string;
  photo_url: string;
  consent: boolean;
  sort_order: number;
  active: boolean;
};

const listPublic = <T>(path: string) => api<{ data: T[]; total: number }>(path, { cache: "no-store" });

export const contentApi = {
  partners: () => listPublic<Partner>("/api/v1/partners"),
  plans: () => listPublic<Plan>("/api/v1/plans"),
  customers: () => listPublic<Customer>("/api/v1/customers"),
};

export type ContactInquiryPayload = {
  source?: "partnership" | "contact" | "trial";
  name: string;
  email: string;
  message: string;
};

export type ContactInquiry = ContactInquiryPayload & {
  id: number;
  created_at: string;
};

export const inquiriesApi = {
  create: (payload: ContactInquiryPayload) =>
    api<ContactInquiry>("/api/v1/inquiries", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export type ArticleComment = {
  id: number;
  created_at: string;
  post_slug: string;
  parent_id: number | null;
  author_name: string;
  author_website: string;
  content: string;
  status: "pending" | "approved" | "hidden";
};

export type CreateCommentPayload = {
  parent_id?: number | null;
  author_name: string;
  author_email: string;
  author_website?: string;
  content: string;
};

export const commentsApi = {
  list: (slug: string) =>
    api<{ data: ArticleComment[]; total: number }>(`/api/v1/posts/${encodeURIComponent(slug)}/comments`, {
      cache: "no-store",
    }),
  create: (slug: string, payload: CreateCommentPayload) =>
    api<ArticleComment>(`/api/v1/posts/${encodeURIComponent(slug)}/comments`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

/** Fetch helper that never throws — for non-critical sections of a page. */
export async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch (err) {
    // Biarkan sinyal prerender Next.js lolos agar route yang memakai fetch no-store
    // otomatis menjadi dynamic tanpa log error palsu saat build.
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      (err as { digest?: unknown }).digest === "DYNAMIC_SERVER_USAGE"
    ) {
      throw err;
    }
    console.error("[api]", err);
    return fallback;
  }
}
