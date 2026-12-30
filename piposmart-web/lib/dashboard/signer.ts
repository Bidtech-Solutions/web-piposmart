import "server-only";

import crypto from "node:crypto";
import net from "node:net";

import { getActiveSigningKey } from "./keys";

export const HEADER_PIPO_CLIENT_IP = "X-Pipo-Client-IP";
export const HEADER_PIPO_TIMESTAMP = "X-Pipo-Timestamp";
export const HEADER_PIPO_KEY_ID = "X-Pipo-Key-Id";
export const HEADER_PIPO_SIGNATURE = "X-Pipo-Signature";

/**
 * Builds the exact v1 canonical payload verified by Go `middleware.BuildWebSignaturePayload`:
 *   v1\n{METHOD}\n{PATH+QUERY}\n{TIMESTAMP}\n{CLIENT_IP}\n{SHA256(body) hex}
 */
export function buildWebSignaturePayload(
  method: string,
  requestURI: string,
  timestamp: string,
  clientIP: string,
  body: Uint8Array | Buffer | string,
): Buffer {
  const bodyBuf = typeof body === "string" ? Buffer.from(body, "utf8") : Buffer.from(body);
  const bodyHash = crypto.createHash("sha256").update(bodyBuf).digest("hex");
  return Buffer.from(
    `v1\n${method.toUpperCase()}\n${requestURI}\n${timestamp}\n${clientIP}\n${bodyHash}`,
    "utf8",
  );
}

/**
 * Extracts a valid client IP for signing.
 * In production, prefer `CF-Connecting-IP` (origin only accepts Cloudflare/Traefik traffic).
 * Falls back to `X-Forwarded-For` / `X-Real-IP` / `127.0.0.1` in local dev.
 */
export function extractClientIP(headerGetter: (name: string) => string | null): string {
  const candidates: string[] = [];
  const cf = headerGetter("cf-connecting-ip");
  if (cf) candidates.push(cf);

  const xff = headerGetter("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) candidates.push(first);
  }

  const realIp = headerGetter("x-real-ip");
  if (realIp) candidates.push(realIp);

  for (const raw of candidates) {
    const cleaned = raw.trim().replace(/^\[|\]$/g, "");
    if (net.isIP(cleaned) !== 0) {
      return cleaned;
    }
  }
  return "127.0.0.1";
}

/** Signs an outbound request to api.piposmart.com with the active Ed25519 key. */
export function signApiRequest(params: {
  method: string;
  requestURI: string;
  clientIP: string;
  body?: Uint8Array | Buffer | string;
  nowSec?: number;
}): Record<string, string> {
  const timestamp = String(params.nowSec ?? Math.floor(Date.now() / 1000));
  const payload = buildWebSignaturePayload(
    params.method,
    params.requestURI,
    timestamp,
    params.clientIP,
    params.body ?? "",
  );
  const { kid, privateKey } = getActiveSigningKey();
  const signature = crypto.sign(null, payload, privateKey).toString("base64url");

  return {
    [HEADER_PIPO_CLIENT_IP]: params.clientIP,
    [HEADER_PIPO_TIMESTAMP]: timestamp,
    [HEADER_PIPO_KEY_ID]: kid,
    [HEADER_PIPO_SIGNATURE]: signature,
  };
}
