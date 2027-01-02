"use client";

import { idleLogoutUrl } from "./idle";

/** Dikirim saat API menolak izin, supaya AccessGuard memeriksa izin terbaru. */
export const FORBIDDEN_EVENT = "dash:forbidden";

export class DashboardApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "DashboardApiError";
    this.status = status;
  }
}

export async function dashFetch<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const clean = path.startsWith("/") ? path.slice(1) : path;
  const res = await fetch(`/dashboard/api/${clean}`, {
    ...init,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  const body = (await res.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    error?: string;
    code?: string;
    data?: T;
  } | null;

  if (res.status === 401) {
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/dashboard/login")) {
      const target =
        body?.code === "SESSION_IDLE"
          ? idleLogoutUrl(window.location.pathname + window.location.search)
          : "/dashboard/login";
      window.location.replace(new URL(target, window.location.origin).toString());
    }
    throw new DashboardApiError(401, body?.message || "Sesi Anda telah berakhir. Silakan login kembali.");
  }

  if (res.status === 403) window.dispatchEvent(new Event(FORBIDDEN_EVENT));
  if (!res.ok) {
    throw new DashboardApiError(res.status, body?.message || body?.error || `Permintaan gagal (HTTP ${res.status})`);
  }

  if (body && "data" in body) {
    return body.data as T;
  }
  return body as T;
}

export function formatRp(value: unknown): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "Rp 0";
  const sign = num < 0 ? "-" : "";
  return `${sign}Rp ${Math.abs(Math.round(num)).toLocaleString("id-ID")}`;
}

export function formatNumber(value: unknown): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "0";
  return Math.round(num).toLocaleString("id-ID");
}

export function formatDateID(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTimeID(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export type DatePreset = "today" | "week" | "7d" | "30d" | "month" | "year" | "custom";

/** Batas maksimum rentang filter tanggal di seluruh dashboard & laporan: 2 tahun (730 hari). */
export const MAX_FILTER_RANGE_DAYS = 730;

export function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getTodayYmd(): string {
  return toYmd(new Date());
}

export function getTwoYearsAgoYmd(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 2);
  return toYmd(d);
}

/**
 * Menjaga rentang tanggal selalu valid:
 * - tidak lebih lama dari 2 tahun sebelum hari ini
 * - tidak melewati hari ini
 * - selisih startDate..endDate maksimum 730 hari (2 tahun)
 */
export function clampDateRangeMax2Years(
  rawStart: string,
  rawEnd: string,
  changed: "start" | "end" = "end",
): { startDate: string; endDate: string } {
  const today = getTodayYmd();
  const minAllowed = getTwoYearsAgoYmd();

  let s = rawStart || today;
  let e = rawEnd || today;

  if (s < minAllowed) s = minAllowed;
  if (s > today) s = today;
  if (e < minAllowed) e = minAllowed;
  if (e > today) e = today;

  if (s > e) {
    if (changed === "start") e = s;
    else s = e;
  }

  const sMs = Date.parse(`${s}T00:00:00`);
  const eMs = Date.parse(`${e}T00:00:00`);
  const maxMs = MAX_FILTER_RANGE_DAYS * 24 * 60 * 60 * 1000;
  if (Number.isFinite(sMs) && Number.isFinite(eMs) && eMs - sMs > maxMs) {
    if (changed === "start") {
      const nextEnd = new Date(sMs + maxMs);
      e = toYmd(nextEnd) > today ? today : toYmd(nextEnd);
    } else {
      const nextStart = new Date(eMs - maxMs);
      s = toYmd(nextStart) < minAllowed ? minAllowed : toYmd(nextStart);
    }
  }

  return { startDate: s, endDate: e };
}

export function rangeFromPreset(preset: DatePreset): { startDate: string; endDate: string } {
  const now = new Date();
  const endDate = toYmd(now);
  if (preset === "today") return { startDate: endDate, endDate };
  if (preset === "week") {
    // Minggu Ini: Senin sampai hari ini (selaras RingkasanScreen mobile)
    const start = new Date(now);
    const day = start.getDay(); // 0=Minggu, 1=Senin, ...
    const diffToMonday = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diffToMonday);
    return { startDate: toYmd(start), endDate };
  }
  if (preset === "7d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { startDate: toYmd(start), endDate };
  }
  if (preset === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startDate: toYmd(start), endDate };
  }
  if (preset === "year") {
    const start = new Date(now.getFullYear(), 0, 1);
    return { startDate: toYmd(start), endDate };
  }
  const start = new Date(now);
  start.setDate(start.getDate() - 29);
  return { startDate: toYmd(start), endDate };
}

/** Safely extracts an array from various api response shapes (`[]`, `{ items: [] }`, `{ list: [] }`, `{ data: [] }`, `{ rows: [] }`). */
export function extractList<T = Record<string, unknown>>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["items", "list", "data", "rows", "transactions", "orders", "records", "pelanggan", "customers", "expenses", "employees", "services", "categories"]) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
  }
  return [];
}

/** Reads the first numeric field matching any candidate key from an object. */
export function pickNumber(obj: unknown, keys: string[]): number {
  if (!obj || typeof obj !== "object") return 0;
  const rec = obj as Record<string, unknown>;
  for (const k of keys) {
    if (rec[k] !== undefined && rec[k] !== null && rec[k] !== "") {
      const n = Number(rec[k]);
      if (Number.isFinite(n)) return n;
    }
  }
  return 0;
}

/** Reads the first non-empty string field matching any candidate key from an object. */
export function pickString(obj: unknown, keys: string[], fallback = ""): string {
  if (!obj || typeof obj !== "object") return fallback;
  const rec = obj as Record<string, unknown>;
  for (const k of keys) {
    const v = rec[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      return String(v).trim();
    }
  }
  return fallback;
}
