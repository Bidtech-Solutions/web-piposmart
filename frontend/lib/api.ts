// Thin fetch wrapper for the Go API.
// - Server components call the backend directly over the Docker network (API_INTERNAL_URL).
// - Browser code calls the same-origin "/api" path (Traefik in prod, Next rewrite in dev).

export type Post = {
  id: number;
  slug: string;
  locale: string;
  title: string;
  excerpt: string;
  content: string;
  cover_url: string;
  status: "draft" | "published";
  published_at: string | null;
};

export type Paginated<T> = { data: T[]; page: number; limit: number; total: number };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function baseUrl() {
  if (typeof window !== "undefined") return "";
  return process.env.API_INTERNAL_URL ?? "http://localhost:8080";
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
  list: (locale: string, page = 1, limit = 10) =>
    api<Paginated<Post>>(`/api/v1/posts?locale=${locale}&page=${page}&limit=${limit}`, { cache: "no-store" }),
  get: (slug: string, locale: string) =>
    api<Post>(`/api/v1/posts/${encodeURIComponent(slug)}?locale=${locale}`, { cache: "no-store" }),
};

/** Fetch helper that never throws — for non-critical sections of a page. */
export async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch (err) {
    console.error("[api]", err);
    return fallback;
  }
}
