import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

import { IDLE_TIMEOUT_SEC } from "./idle";
import { getCookieEncryptionKey } from "./keys";
import { parsePermissions, type PermissionMap } from "./permissions";

const IS_PROD = process.env.NODE_ENV === "production";
export const SESSION_COOKIE_NAME = IS_PROD ? "__Host-pipo_session" : "pipo_session";
const ACTIVITY_COOKIE_NAME = IS_PROD ? "__Host-pipo_active" : "pipo_active";
const ACTIVITY_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;
const MAX_COOKIE_CHUNK_BYTES = 3500;
const MAX_COOKIE_CHUNKS = 4;

export type DecodedJwtClaims = {
  sid?: string;
  actor_id?: string;
  actor_type?: string;
  outlet_id?: string;
  role_id?: string;
  permissions?: PermissionMap;
  package_id?: number;
  exp?: number;
};

export type ApiEnv = "prod" | "dev";

export type StoredSession = {
  token: string;
  exp: number;
  apiEnv?: ApiEnv;
};

/** Decodes JWT payload claims (without verifying signature; api verifies JWT on every request). */
export function decodeJwtClaims(token: string): DecodedJwtClaims {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return {};
    const raw = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as Record<string, unknown>;
    return {
      sid: typeof raw.sid === "string" ? raw.sid : undefined,
      actor_id: raw.actor_id !== undefined ? String(raw.actor_id) : undefined,
      actor_type: typeof raw.actor_type === "string" ? raw.actor_type : undefined,
      outlet_id: raw.outlet_id !== undefined ? String(raw.outlet_id) : undefined,
      role_id: raw.role_id !== undefined ? String(raw.role_id) : undefined,
      permissions: parsePermissions(raw.permissions),
      package_id: typeof raw.package_id === "number" ? raw.package_id : 0,
      exp: typeof raw.exp === "number" ? raw.exp : 0,
    };
  } catch {
    return {};
  }
}

export function encryptSessionPayload(session: StoredSession): string {
  const key = getCookieEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(session), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Format: v1.<iv>.<tag>.<ciphertext> (base64url)
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

export function decryptSessionPayload(encoded: string): StoredSession | null {
  try {
    const [ver, ivB64, tagB64, dataB64] = encoded.split(".");
    if (ver !== "v1" || !ivB64 || !tagB64 || !dataB64) return null;
    const key = getCookieEncryptionKey();
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const ciphertext = Buffer.from(dataB64, "base64url");
    if (iv.length !== 12 || tag.length !== 16) return null;
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(plaintext) as Partial<StoredSession>;
    if (!parsed || typeof parsed.token !== "string" || !parsed.token) return null;
    return {
      token: parsed.token,
      exp: typeof parsed.exp === "number" ? parsed.exp : decodeJwtClaims(parsed.token).exp ?? 0,
      apiEnv: parsed.apiEnv === "dev" ? "dev" : "prod",
    };
  } catch {
    return null;
  }
}

export function splitCookieValue(encoded: string): string[] {
  if (Buffer.byteLength(encoded, "utf8") <= MAX_COOKIE_CHUNK_BYTES) {
    return [encoded];
  }
  const chunks: string[] = [];
  for (let i = 0; i < encoded.length; i += MAX_COOKIE_CHUNK_BYTES) {
    chunks.push(encoded.slice(i, i + MAX_COOKIE_CHUNK_BYTES));
  }
  if (chunks.length > MAX_COOKIE_CHUNKS) {
    throw new Error("Ukuran cookie sesi melebihi batas maksimum");
  }
  return chunks;
}

function cookieBaseOptions(maxAgeSec: number) {
  return {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSec,
  };
}

function signActivity(ts: string): string {
  return crypto.createHmac("sha256", getCookieEncryptionKey()).update(`activity:${ts}`).digest("base64url");
}

/**
 * Mencatat waktu aktif terakhir. Cookie terpisah dari sesi supaya laporan aktivitas
 * yang datang terlambat tidak menimpa token baru (refresh / ganti outlet).
 */
export function setActivityCookieOnResponse(res: NextResponse) {
  const ts = String(Math.floor(Date.now() / 1000));
  res.cookies.set(ACTIVITY_COOKIE_NAME, `${ts}.${signActivity(ts)}`, cookieBaseOptions(ACTIVITY_COOKIE_MAX_AGE));
}

/** True bila sudah melewati batas tidak aktif. Cookie hilang atau diubah dianggap tidak aktif. */
export async function isSessionIdle(): Promise<boolean> {
  const raw = (await cookies()).get(ACTIVITY_COOKIE_NAME)?.value ?? "";
  const [ts, sig] = raw.split(".");
  if (!ts || !sig) return true;
  const expected = Buffer.from(signActivity(ts));
  const given = Buffer.from(sig);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return true;
  return Math.floor(Date.now() / 1000) - Number(ts) >= IDLE_TIMEOUT_SEC;
}

/** Writes the encrypted session cookie (auto-chunking if > 3.5 KB to respect browser 4 KB limit). */
export function setSessionCookieOnResponse(res: NextResponse, token: string, apiEnv: ApiEnv = "prod") {
  setActivityCookieOnResponse(res);
  const claims = decodeJwtClaims(token);
  const nowSec = Math.floor(Date.now() / 1000);
  const exp = claims.exp && claims.exp > nowSec ? claims.exp : nowSec + 7 * 24 * 60 * 60;
  const maxAge = Math.max(60, exp - nowSec);
  const encoded = encryptSessionPayload({ token, exp, apiEnv });
  const chunks = splitCookieValue(encoded);

  if (chunks.length === 1) {
    res.cookies.set(SESSION_COOKIE_NAME, chunks[0], cookieBaseOptions(maxAge));
    for (let i = 0; i < MAX_COOKIE_CHUNKS; i++) {
      res.cookies.set(`${SESSION_COOKIE_NAME}.${i}`, "", cookieBaseOptions(0));
    }
  } else {
    res.cookies.set(SESSION_COOKIE_NAME, `chunks:${chunks.length}`, cookieBaseOptions(maxAge));
    for (let i = 0; i < MAX_COOKIE_CHUNKS; i++) {
      if (i < chunks.length) {
        res.cookies.set(`${SESSION_COOKIE_NAME}.${i}`, chunks[i], cookieBaseOptions(maxAge));
      } else {
        res.cookies.set(`${SESSION_COOKIE_NAME}.${i}`, "", cookieBaseOptions(0));
      }
    }
  }
}

export function clearSessionCookieOnResponse(res: NextResponse) {
  res.cookies.set(ACTIVITY_COOKIE_NAME, "", cookieBaseOptions(0));
  res.cookies.set(SESSION_COOKIE_NAME, "", cookieBaseOptions(0));
  for (let i = 0; i < MAX_COOKIE_CHUNKS; i++) {
    res.cookies.set(`${SESSION_COOKIE_NAME}.${i}`, "", cookieBaseOptions(0));
  }
}

/** Sesi yang masih boleh dipakai: token belum kedaluwarsa dan belum melewati batas tidak aktif. */
export async function readDashboardSession(): Promise<StoredSession | null> {
  const session = await readStoredSession();
  return session && !(await isSessionIdle()) ? session : null;
}

/** Membaca sesi dari cookie tanpa cek batas tidak aktif. Hanya untuk proses logout. */
export async function readStoredSession(): Promise<StoredSession | null> {
  const store = await cookies();
  const main = store.get(SESSION_COOKIE_NAME)?.value;
  if (!main) return null;

  let encoded = main;
  if (main.startsWith("chunks:")) {
    const count = Number(main.slice("chunks:".length));
    if (!Number.isInteger(count) || count < 1 || count > MAX_COOKIE_CHUNKS) return null;
    const parts: string[] = [];
    for (let i = 0; i < count; i++) {
      const part = store.get(`${SESSION_COOKIE_NAME}.${i}`)?.value;
      if (!part) return null;
      parts.push(part);
    }
    encoded = parts.join("");
  }

  const session = decryptSessionPayload(encoded);
  if (!session) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  if (session.exp > 0 && session.exp <= nowSec) {
    return null;
  }
  return session;
}

export function shouldRefreshSession(session: StoredSession): boolean {
  const nowSec = Math.floor(Date.now() / 1000);
  return session.exp > 0 && session.exp - nowSec < 24 * 60 * 60;
}
