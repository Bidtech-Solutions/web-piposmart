/** Lama web boleh tertutup sebelum sesi dashboard berakhir. Ubah di sini saja. */
export const IDLE_TIMEOUT_SEC = 2 * 60 * 60;

/** Jeda kabar "web masih terbuka" ke server. */
export const IDLE_PING_SEC = 60;

/** Header internal dari proxy.ts berisi halaman yang sedang dibuka. */
export const DASH_PATH_HEADER = "x-dash-path";

/** Hanya halaman dashboard (bukan halaman auth/API) yang boleh jadi tujuan setelah login. */
export function safeDashboardPath(raw: string | null | undefined): string {
  const path = raw ?? "";
  return /^\/dashboard(?:[/?]|$)/.test(path) && !/^\/dashboard\/(?:api|login|register|forgot-password)(?:[/?]|$)/.test(path)
    ? path
    : "/dashboard";
}

export function idleLogoutUrl(path: string | null | undefined): string {
  return `/dashboard/api/auth/idle-logout?next=${encodeURIComponent(safeDashboardPath(path))}`;
}
