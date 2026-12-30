import "server-only";

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export type Ed25519JWK = {
  kty: "OKP";
  crv: "Ed25519";
  alg: "EdDSA";
  use: "sig";
  kid: string;
  x: string;
};

type StoredSigningKey = {
  kid: string;
  /** Raw 32-byte Ed25519 public key encoded as base64url (no padding). */
  x: string;
  /** PKCS#8 PEM private key. */
  privateKeyPem: string;
  createdAt: string;
  /** Time when this key becomes the active signing key (allows JWKS cache warmup on api). */
  activateAt: string;
  /** Optional retirement time after which the key is pruned from JWKS. */
  retireAt?: string;
};

type KeyStoreFile = {
  version: 1;
  /** 32-byte AES-256-GCM cookie encryption key (base64url). */
  cookieSecret: string;
  signingKeys: StoredSigningKey[];
};

const KEY_ROTATION_MS = 90 * 24 * 60 * 60 * 1000; // 90 hari
const JWKS_WARMUP_MS = 15 * 60 * 1000; // > 10 menit TTL cache JWKS di api
const OLD_KEY_RETENTION_MS = 24 * 60 * 60 * 1000; // hapus kunci lama 24 jam setelah rotasi

let cachedStore: KeyStoreFile | null = null;
let cachedKeyDir: string | null = null;

function resolveKeyDir(): string {
  const configured = process.env.PIPO_KEY_DIR?.trim();
  if (configured) return configured;
  return path.join(process.cwd(), ".data", "keys");
}

function keyFilePath(dir: string): string {
  return path.join(dir, "pipo-web-keys.json");
}

function generateSigningKey(nowMs: number, activateDelayMs = 0): StoredSigningKey {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
  const jwk = publicKey.export({ format: "jwk" }) as { x?: string };
  if (!jwk.x) {
    throw new Error("Gagal mengekspor public key Ed25519 sebagai JWK");
  }
  const rawPub = Buffer.from(jwk.x, "base64url");
  const kid = crypto.createHash("sha256").update(rawPub).digest("base64url").slice(0, 24);
  const privateKeyPem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

  return {
    kid,
    x: jwk.x,
    privateKeyPem,
    createdAt: new Date(nowMs).toISOString(),
    activateAt: new Date(nowMs + activateDelayMs).toISOString(),
  };
}

function persistStore(dir: string, store: KeyStoreFile) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const target = keyFilePath(dir);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, target);
}

function loadOrInitStore(nowMs = Date.now()): KeyStoreFile {
  const dir = resolveKeyDir();
  if (cachedStore && cachedKeyDir === dir) {
    return maybeRotate(dir, cachedStore, nowMs);
  }

  const target = keyFilePath(dir);
  if (fs.existsSync(target)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(target, "utf8")) as KeyStoreFile;
      if (parsed?.version === 1 && parsed.cookieSecret && Array.isArray(parsed.signingKeys) && parsed.signingKeys.length > 0) {
        cachedStore = parsed;
        cachedKeyDir = dir;
        return maybeRotate(dir, parsed, nowMs);
      }
    } catch {
      // Regenerate below if file is unreadable or corrupt.
    }
  }

  const fresh: KeyStoreFile = {
    version: 1,
    cookieSecret: crypto.randomBytes(32).toString("base64url"),
    signingKeys: [generateSigningKey(nowMs, 0)],
  };
  persistStore(dir, fresh);
  cachedStore = fresh;
  cachedKeyDir = dir;
  return fresh;
}

function maybeRotate(dir: string, store: KeyStoreFile, nowMs: number): KeyStoreFile {
  let dirty = false;

  // 1. Prune retired keys past retention window.
  const kept = store.signingKeys.filter((k) => {
    if (!k.retireAt) return true;
    const keep = Date.parse(k.retireAt) > nowMs;
    if (!keep) dirty = true;
    return keep;
  });
  if (kept.length > 0) {
    store.signingKeys = kept;
  }

  // 2. Check if newest key needs rotation (90 hari).
  const sorted = [...store.signingKeys].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
  const newest = sorted[0];
  if (!newest) {
    store.signingKeys = [generateSigningKey(nowMs, 0)];
    dirty = true;
  } else if (nowMs - Date.parse(newest.createdAt) >= KEY_ROTATION_MS) {
    const nextKey = generateSigningKey(nowMs, JWKS_WARMUP_MS);
    const retireAt = new Date(nowMs + JWKS_WARMUP_MS + OLD_KEY_RETENTION_MS).toISOString();
    for (const k of store.signingKeys) {
      if (!k.retireAt) k.retireAt = retireAt;
    }
    store.signingKeys.push(nextKey);
    dirty = true;
  }

  if (dirty) {
    persistStore(dir, store);
  }
  return store;
}

/** Returns the 32-byte AES-256-GCM secret key for encrypting dashboard session cookies. */
export function getCookieEncryptionKey(): Buffer {
  const store = loadOrInitStore();
  return Buffer.from(store.cookieSecret, "base64url");
}

/** Returns the active Ed25519 private key & kid used to sign outbound requests to api. */
export function getActiveSigningKey(nowMs = Date.now()): { kid: string; privateKey: crypto.KeyObject } {
  const store = loadOrInitStore(nowMs);
  const active = store.signingKeys
    .filter((k) => Date.parse(k.activateAt) <= nowMs)
    .sort((a, b) => Date.parse(b.activateAt) - Date.parse(a.activateAt));

  const chosen = active[0] ?? store.signingKeys[0];
  return {
    kid: chosen.kid,
    privateKey: crypto.createPrivateKey(chosen.privateKeyPem),
  };
}

/** Returns the public JWKS document published at GET /.well-known/jwks.json. */
export function getPublicJWKS(nowMs = Date.now()): { keys: Ed25519JWK[] } {
  const store = loadOrInitStore(nowMs);
  return {
    keys: store.signingKeys.map((k) => ({
      kty: "OKP",
      crv: "Ed25519",
      alg: "EdDSA",
      use: "sig",
      kid: k.kid,
      x: k.x,
    })),
  };
}

/** Test-only helper to clear in-memory cache when switching PIPO_KEY_DIR. */
export function __resetKeyStoreCacheForTests() {
  cachedStore = null;
  cachedKeyDir = null;
}
