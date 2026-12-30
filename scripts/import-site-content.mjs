#!/usr/bin/env node
/**
 * Script idempoten untuk mengimpor:
 * 1. Gambar-gambar yang tampil di website (piposmart-web/assets/images) ke Galeri Media RustFS.
 * 2. 9 artikel promo bawaan dari piposmart-web/lib/articles.ts ke tabel posts PostgreSQL.
 * 3. 5 perangkat kasir bawaan ke tabel devices PostgreSQL.
 *
 * Cara pakai:
 *   node scripts/import-site-content.mjs                       # default: http://localhost:8080, 125 gambar aktif
 *   node scripts/import-site-content.mjs --all                 # impor seluruh gambar di piposmart-web/assets/images
 *   node scripts/import-site-content.mjs --bootstrap           # hanya isi modul yang masih kosong (aman untuk CI/CD)
 *   node scripts/import-site-content.mjs --wait-health         # tunggu GET /api/health siap (maks. 60 detik)
 *   node scripts/import-site-content.mjs --dry-run             # simulasi tanpa menulis data
 *   node scripts/import-site-content.mjs --api=https://cms.piposmart.com
 *
 * Kredensial dibaca dari env ADMIN_EMAIL & ADMIN_PASSWORD (atau file .env di root repo).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const FRONTEND_DIR = path.join(ROOT, "piposmart-web");
const IMAGES_DIR = path.join(FRONTEND_DIR, "assets", "images");

const ALLOWED_EXTS = new Set([".webp", ".png", ".jpg", ".jpeg", ".gif", ".svg"]);
const MIME_BY_EXT = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

// 9 artikel promo bawaan (sama dengan piposmart-web/lib/articles.ts)
const LEGACY_ARTICLES = [
  {
    slug: "basic-1-year-deal",
    title: "🎲 Basic 1 Year Deal",
    excerpt: "Mulai digitalisasi laundry dengan biaya lebih hemat! 💸",
    date: "2026-08-04",
    category: "Promo",
    featuredPromo: true,
    promoOrder: 3,
    posterMediaName: "artikel-poster-basic-1-year-deal.webp",
    body: [
      [
        "Mulai digitalisasi laundry dengan biaya lebih hemat! 💸",
        "💰 Potongan hingga Rp156 Ribu",
        "🎁 Dari Rp1.014.000 → Rp858.000",
        "📦 Paket Basic",
      ],
      ["✅ Berlangganan 1 Tahun Basic", "✅ GRATIS 1 Bulan Basic"],
      [
        "📱 PIPOSMART OFFICIAL",
        "📞 WA: 0811 773 036",
        "📸 IG: @piposmart",
        "📘 FB: Piposmart Indonesia",
        "⏳ www.piposmart.com",
        "TikTok: @piposmart.indonesia",
      ],
    ],
  },
  {
    slug: "basic-platinum",
    title: "💥 Basic Platinum",
    excerpt: "Lebih lama berlangganan, lebih banyak hematnya! ✨",
    date: "2026-08-03",
    category: "Promo",
    featuredPromo: true,
    promoOrder: 1,
    posterMediaName: "artikel-poster-basic-platinum.webp",
    body: [
      [
        "Lebih lama berlangganan, lebih banyak hematnya! ✨",
        "💰 Potongan hingga Rp162 Ribu",
        "🎁 Dari Rp1.560.000 → Rp1.398.000",
        "📦 Paket Basic",
      ],
      ["✅ Berlangganan 1 Tahun 6 Bulan Basic", "✅ GRATIS 2 Bulan Paket Basic"],
      [
        "📱 PIPOSMART OFFICIAL",
        "📞 WA: 0811 773 036",
        "📸 IG: @piposmart",
        "📘 FB: Piposmart Indonesia",
        "⏳ www.piposmart.com",
        "TikTok: @piposmart.indonesia",
      ],
    ],
  },
  {
    slug: "basic-more-time-deal",
    title: "🧚🏻 Basic More Time Deal",
    excerpt: "Hemat lebih besar untuk bisnis laundry yang terus berkembang! ✨",
    date: "2026-08-03",
    category: "Promo",
    featuredPromo: true,
    promoOrder: 2,
    posterMediaName: "artikel-poster-basic-more-time-deal.webp",
    body: [
      [
        "Hemat lebih besar untuk bisnis laundry yang terus berkembang! ✨",
        "💰 Potongan hingga Rp390 Ribu",
        "🎁 Dari Rp2.106.000 → Rp1.716.000",
        "📦 Paket Basic",
      ],
      ["✅ Berlangganan 2 Tahun Basic", "✅ GRATIS 3 Bulan Paket Basic"],
      [
        "📱 PIPOSMART OFFICIAL",
        "📞 WA: 0811 773 036",
        "📸 IG: @piposmart",
        "📘 FB: Piposmart Indonesia",
        "⏳ www.piposmart.com",
        "TikTok: @piposmart.indonesia",
      ],
    ],
  },
  {
    slug: "paket-pro-126",
    title: "Paket Pro 12+6🥳",
    excerpt: "Promo spesial untuk owner laundry yang ingin upgrade ke Paket PRO lebih hemat.",
    date: "2026-04-06",
    category: "Promo",
    posterMediaName: "artikel-poster-paket-pro-126.webp",
    body: [
      ["Promo spesial untuk owner laundry yang ingin upgrade ke Paket PRO lebih hemat."],
      ["💰 Hemat Rp1.336.000", "Harga normal: Rp3.024.000", "✨ Promo Ramadhan: Rp1.688.000"],
      ["🎁 BONUS SPESIAL:", "✅ Paket PRO 1 Tahun", "✅ Gratis tambahan PRO 6 Bulan"],
      ["Artinya kamu bisa menikmati fitur PRO hingga 18 bulan!"],
      [
        "Dengan Paket PRO kamu bisa:",
        "✔ Kelola banyak outlet",
        "✔ Laporan bisnis lebih lengkap",
        "✔ Pantau operasional laundry lebih mudah",
      ],
      ["⚡ Promo terbatas selama Ramadhan!"],
      [
        "📱 PIPOSMART OFFICIAL",
        "📞 WA: 0811 773 036",
        "📸 IG: @piposmart",
        "📘 FB: Piposmart Indonesia",
        "🌐 www.piposmart.com",
        "TikTok: @piposmart.indonesia",
      ],
    ],
  },
  {
    slug: "pos-bundle-pro",
    title: "POS Bundle Pro🤑",
    excerpt: "Saatnya upgrade operasional laundry Juragan dengan POS Bundle PRO yang lebih lengkap dan praktis.",
    date: "2026-04-06",
    category: "Promo",
    posterMediaName: "artikel-poster-pos-bundle-pro.webp",
    body: [
      ["Saatnya upgrade operasional laundry Juragan dengan POS Bundle PRO yang lebih lengkap dan praktis."],
      ["💰 Hemat Rp398.000", "Harga normal: Rp5.686.000", "✨ Promo Ramadhan: Rp5.288.000"],
      [
        "Dalam satu paket kamu sudah mendapatkan:",
        "✅ Paket PRO 1 Tahun",
        "✅ POS Android Thermal",
        "✅ 20 Roll kertas struk",
      ],
      [
        "Dengan sistem POS yang modern:",
        "✔ Transaksi lebih cepat",
        "✔ Cetak struk otomatis",
        "✔ Laporan bisnis lebih lengkap",
        "✔ Operasional laundry lebih rapi",
      ],
      ["⚡ Promo terbatas selama Ramadhan!"],
      [
        "📱 PIPOSMART OFFICIAL",
        "📞 WA: 0811 773 036",
        "📸 IG: @piposmart",
        "📘 FB: Piposmart Indonesia",
        "🌐 www.piposmart.com",
        "TikTok: @piposmart.indonesia",
      ],
    ],
  },
  {
    slug: "paket-jagoan-pro",
    title: "Paket Jagoan Pro💥",
    excerpt: "Upgrade bisnis laundry Juragan dengan Paket Jagoan PRO yang lebih lengkap dan profesional.",
    date: "2026-04-06",
    category: "Promo",
    posterMediaName: "artikel-poster-paket-jagoan-pro.webp",
    body: [
      ["Upgrade bisnis laundry Juragan dengan Paket Jagoan PRO yang lebih lengkap dan profesional."],
      ["💰 Hemat Rp337.000", "Harga normal: Rp2.415.000", "✨ Promo Ramadhan: Rp2.078.000"],
      [
        "Sudah termasuk:",
        "✅ Paket PRO 1 Tahun",
        "✅ Printer Thermal untuk cetak struk",
        "✅ Sistem kasir laundry otomatis",
        "✅ Laporan bisnis lebih rapi & lengkap",
      ],
      ["Dengan sistem yang tepat, operasional laundry jadi lebih cepat, praktis, dan minim kesalahan."],
      [
        "📱 PIPOSMART OFFICIAL",
        "📞 WA: 0811 773 036",
        "📸 IG: @piposmart",
        "📘 FB: Piposmart Indonesia",
        "🌐 www.piposmart.com",
        "TikTok: @piposmart.indonesia",
      ],
    ],
  },
  {
    slug: "paket-1-tahun-business",
    title: "Paket 1 Tahun Business🤩",
    excerpt: "Kelola bisnis laundry lebih mudah dengan Paket Business Piposmart.",
    date: "2026-04-06",
    category: "Promo",
    posterMediaName: "artikel-poster-paket-1-tahun-business.webp",
    body: [
      ["Kelola bisnis laundry lebih mudah dengan Paket Business Piposmart."],
      [
        "🎁 Keuntungan yang kamu dapat:",
        "✅ Paket Business 1 Tahun",
        "✅ Gratis tambahan 2 Bulan",
        "✅ Sistem kasir laundry otomatis",
        "✅ Laporan bisnis lebih rapi",
      ],
      ["💸 Diskon Rp354.000", "Dari Rp1.652.000 → Rp1.298.000"],
      ["Dengan sistem yang tepat, operasional laundry jadi lebih cepat, praktis, dan profesional."],
      [
        "📱 PIPOSMART OFFICIAL",
        "📞 WA: 0811 773 036",
        "📸 IG: @piposmart",
        "📘 FB: Piposmart Indonesia",
        "🌐 www.piposmart.com",
        "TikTok: @piposmart.indonesia",
      ],
    ],
  },
  {
    slug: "pos-bundle-business",
    title: "POS Bundle Business💰",
    excerpt: "Kesempatan terbaik upgrade operasional laundry kamu dengan POS Bundle lengkap!",
    date: "2026-04-06",
    category: "Promo",
    posterMediaName: "artikel-poster-pos-bundle-business.webp",
    body: [
      ["Kesempatan terbaik upgrade operasional laundry kamu dengan POS Bundle lengkap!"],
      ["💰 Hemat Rp288.000", "Harga normal: Rp5.086.000", "✨ Promo Ramadhan: Rp4.798.000"],
      [
        "Sudah termasuk:",
        "✅ Paket Business 1 Tahun",
        "✅ POS Android Thermal",
        "✅ 20 Roll kertas struk",
        "✅ Sistem kasir laundry otomatis",
        "✅ Cetak struk langsung dari POS",
      ],
      ["Dengan sistem yang lebih praktis, operasional laundry jadi lebih cepat, rapi, dan profesional."],
      [
        "📱 PIPOSMART OFFICIAL",
        "📞 WA: 0811 773 036",
        "📸 IG: @piposmart",
        "📘 FB: Piposmart Indonesia",
        "🌐 www.piposmart.com",
        "TikTok: @piposmart.indonesia",
      ],
    ],
  },
  {
    slug: "jagoan-business-hemat",
    title: "Jagoan Business Hemat💰",
    excerpt: "Waktunya upgrade bisnis laundry Juragan! Dapatkan Aplikasi Kasir Laundry + Printer Thermal dengan harga spesial.",
    date: "2026-04-02",
    category: "Promo",
    posterMediaName: "artikel-poster-jagoan-business-hemat.webp",
    body: [
      ["Waktunya upgrade bisnis laundry Juragan! Dapatkan Aplikasi Kasir Laundry + Printer Thermal dengan harga spesial."],
      ["💰 Hemat Rp217.000", "Harga normal: Rp1.815.000", "✨ Promo Ramadhan: Rp1.598.000"],
      [
        "Sudah termasuk:",
        "✅ Paket Business 1 Tahun",
        "✅ Printer Thermal untuk cetak struk",
        "✅ Sistem kasir laundry otomatis",
        "✅ Laporan usaha lebih rapi",
        "✅ Kelola order lebih cepat",
      ],
      ["⚡ Promo terbatas selama Ramadhan!"],
      [
        "📱 PIPOSMART OFFICIAL",
        "📞 WA: 0811 773 036",
        "📸 IG: @piposmart",
        "📘 FB: Piposmart Indonesia",
        "🌐 www.piposmart.com",
        "TikTok: @piposmart.indonesia",
      ],
    ],
  },
];

// 5 perangkat kasir bawaan (sama dengan halaman /harga)
const LEGACY_DEVICES = [
  {
    name: "POS Android",
    category: "POS",
    price: 3600000,
    description: "Perangkat kasir POS Android lengkap dengan printer struk bawaan untuk operasional laundry.",
    mediaName: "misc-perangkat.webp",
    sortOrder: 1,
  },
  {
    name: "Printer Bluetooth Thermal",
    category: "Printer",
    price: 399000,
    description: "Printer struk thermal Bluetooth ringkas untuk cetak nota transaksi cepat.",
    mediaName: "misc-perangkat-1.webp",
    sortOrder: 2,
  },
  {
    name: "Kertas Thermal 57x48 cm",
    category: "Kertas Thermal",
    price: 5400,
    description: "Roll kertas struk thermal ukuran 57x48 untuk printer kasir laundry.",
    mediaName: "misc-paper.webp",
    sortOrder: 3,
  },
  {
    name: "Kertas Thermal 57x38 cm",
    category: "Kertas Thermal",
    price: 3800,
    description: "Roll kertas struk thermal ukuran 57x38 untuk printer thermal Bluetooth.",
    mediaName: "misc-paper.webp",
    sortOrder: 4,
  },
  {
    name: "Kertas Thermal 57x30 cm",
    category: "Kertas Thermal",
    price: 3500,
    description: "Roll kertas struk thermal ukuran 57x30 ekonomis.",
    mediaName: "misc-paper.webp",
    sortOrder: 5,
  },
];

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function bodyToHtml(paragraphs) {
  return paragraphs.map((lines) => `<p>${lines.map(escapeHtml).join("<br>")}</p>`).join("");
}

function walkFiles(dir, filterFn, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, filterFn, acc);
    } else if (filterFn(full)) {
      acc.push(full);
    }
  }
  return acc;
}

function discoverImages(includeAll) {
  if (includeAll) {
    return walkFiles(IMAGES_DIR, (f) => ALLOWED_EXTS.has(path.extname(f).toLowerCase()))
      .map((full) => path.relative(IMAGES_DIR, full).split(path.sep).join("/"))
      .sort();
  }

  const codeFiles = walkFiles(FRONTEND_DIR, (f) => f.endsWith(".ts") || f.endsWith(".tsx"));
  const referenced = new Set();
  const re = /@\/assets\/images\/([^"'`]+)/g;
  for (const file of codeFiles) {
    const text = fs.readFileSync(file, "utf8");
    let m;
    while ((m = re.exec(text)) !== null) {
      const rel = m[1].replace(/\\/g, "/");
      const full = path.join(IMAGES_DIR, rel);
      if (fs.existsSync(full) && ALLOWED_EXTS.has(path.extname(full).toLowerCase())) {
        referenced.add(rel);
      }
    }
  }
  return [...referenced].sort();
}

function toMediaFileName(relPath) {
  return relPath.replace(/\//g, "-");
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHealth(apiBase, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  const healthUrl = `${apiBase}/api/health`;
  let lastError = "tidak ada respons";

  console.log(`\n0. Menunggu backend siap di ${healthUrl} (maks. ${Math.round(timeoutMs / 1000)} dtk)...`);
  while (Date.now() < deadline) {
    try {
      const res = await fetch(healthUrl);
      if (res.ok) {
        console.log("   -> Backend sehat (HTTP 200).");
        return;
      }
      lastError = `HTTP ${res.status} ${res.statusText}`;
    } catch (err) {
      lastError = err?.message || String(err);
    }
    await sleep(2000);
  }
  throw new Error(`Backend belum siap di ${healthUrl} setelah ${Math.round(timeoutMs / 1000)} detik (${lastError}).`);
}

async function apiJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${url}: ${data?.error || text || res.statusText}`);
  }
  return data;
}

function extractSessionCookie(res) {
  const rawList =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [res.headers.get("set-cookie")].filter(Boolean);
  for (const raw of rawList) {
    const pair = String(raw).split(";")[0]?.trim();
    if (pair && pair.includes("=")) {
      return pair;
    }
  }
  return "";
}

function authHeaders(session, extra = {}) {
  return {
    Cookie: session.cookie,
    Origin: session.origin,
    ...extra,
  };
}

async function loginCms(apiBase, email, password) {
  const origin = new URL(apiBase).origin;
  const url = `${apiBase}/api/v1/auth/login`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
    },
    body: JSON.stringify({ email, password }),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${url}: ${data?.error || text || res.statusText}`);
  }
  const cookie = extractSessionCookie(res);
  if (!cookie) {
    throw new Error("Login berhasil tetapi server tidak mengirim cookie sesi.");
  }
  return { cookie, origin };
}

async function fetchAllMedia(apiBase, session) {
  const map = new Map();
  let page = 1;
  while (true) {
    const res = await apiJson(`${apiBase}/api/v1/admin/media?page=${page}&limit=100`, {
      headers: authHeaders(session),
    });
    for (const item of res.data || []) {
      map.set(item.file_name, item);
    }
    if (!res.data || res.data.length < 100 || map.size >= res.total) break;
    page += 1;
  }
  return map;
}

async function fetchAllPostsBySlug(apiBase, session, locale) {
  const bySlug = new Map();
  let page = 1;
  while (true) {
    const res = await apiJson(`${apiBase}/api/v1/admin/posts?locale=${locale}&page=${page}&limit=100`, {
      headers: authHeaders(session),
    });
    for (const post of res.data || []) {
      bySlug.set(post.slug, post);
    }
    if (!res.data || res.data.length < 100 || bySlug.size >= res.total) break;
    page += 1;
  }
  return bySlug;
}

async function fetchExistingDevices(apiBase, session) {
  return apiJson(`${apiBase}/api/v1/admin/devices`, {
    headers: authHeaders(session),
  });
}

async function uploadMediaFile(apiBase, session, relPath, mediaFileName) {
  const fullPath = path.join(IMAGES_DIR, relPath);
  const ext = path.extname(fullPath).toLowerCase();
  const mime = MIME_BY_EXT[ext] || "application/octet-stream";
  const buffer = fs.readFileSync(fullPath);

  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mime }), mediaFileName);

  return apiJson(`${apiBase}/api/v1/admin/media`, {
    method: "POST",
    headers: authHeaders(session),
    body: form,
  });
}

async function uploadMediaFileWithRetry(apiBase, session, relPath, mediaFileName, maxAttempts = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await uploadMediaFile(apiBase, session, relPath, mediaFileName);
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts) {
        console.warn(`   ! Retry upload (${attempt}/${maxAttempts - 1}) untuk ${mediaFileName}: ${err.message}`);
        await sleep(1000 * attempt);
      }
    }
  }
  throw lastErr;
}

async function main() {
  loadDotEnv(path.join(ROOT, ".env"));

  const args = process.argv.slice(2);
  const includeAll = args.includes("--all");
  const bootstrap = args.includes("--bootstrap");
  const waitHealth = args.includes("--wait-health");
  const dryRun = args.includes("--dry-run");
  const apiFlag = args.find((a) => a.startsWith("--api="));
  const apiBase = (apiFlag ? apiFlag.slice("--api=".length) : process.env.API_URL || "http://localhost:8080").replace(
    /\/+$/,
    "",
  );

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  const images = discoverImages(includeAll);
  console.log(`Target API   : ${apiBase}`);
  console.log(`Mode impor   : ${bootstrap ? "Bootstrap (hanya isi saat kosong)" : "Sinkronisasi idempoten"}`);
  console.log(`Mode gambar  : ${includeAll ? "Semua file di assets/images" : "Hanya gambar yang tampil di website"} (${images.length} file)`);
  console.log(`Artikel      : ${LEGACY_ARTICLES.length} artikel promo bawaan`);
  console.log(`Perangkat    : ${LEGACY_DEVICES.length} perangkat kasir bawaan`);

  if (dryRun) {
    console.log("\n[DRY RUN] Tidak ada data yang ditulis.");
    console.log("Contoh 10 file media:", images.slice(0, 10).map(toMediaFileName));
    console.log("Daftar slug artikel:", LEGACY_ARTICLES.map((a) => a.slug));
    console.log("Daftar perangkat:", LEGACY_DEVICES.map((d) => d.name));
    return;
  }

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL dan ADMIN_PASSWORD wajib tersedia di environment atau file .env root.");
  }

  if (waitHealth) {
    await waitForHealth(apiBase);
  }

  if (bootstrap) {
    try {
      const [pubPosts, pubDevices] = await Promise.all([
        apiJson(`${apiBase}/api/v1/posts?locale=id&page=1&limit=1`),
        apiJson(`${apiBase}/api/v1/devices`),
      ]);
      const postCount = pubPosts.total || 0;
      const deviceCount = pubDevices.total ?? pubDevices.data?.length ?? 0;
      if (postCount > 0 && deviceCount > 0) {
        console.log(
          `\n-> Mode bootstrap: konten publik sudah terisi (${postCount} artikel, ${deviceCount} perangkat), login & impor dilewati.`,
        );
        return;
      }
    } catch {
      // Lanjutkan ke login admin bila pengecekan publik gagal.
    }
  }

  console.log("\n1. Login ke backend CMS (cookie HttpOnly)...");
  let session;
  try {
    session = await loginCms(apiBase, email, password);
  } catch (err) {
    if (bootstrap && String(err?.message || "").includes("HTTP 401")) {
      console.warn(
        "::warning::Bootstrap konten awal dilewati karena login admin ditolak (HTTP 401). Samakan ADMIN_EMAIL & ADMIN_PASSWORD di GitHub Secrets dengan akun admin di database VPS.",
      );
      return;
    }
    throw err;
  }

  console.log("2. Memeriksa Galeri Media yang sudah ada...");
  const existingMedia = await fetchAllMedia(apiBase, session);
  const mediaUrlByName = new Map();
  for (const [name, item] of existingMedia.entries()) {
    mediaUrlByName.set(name, item.url);
  }

  let uploaded = 0;
  let skippedMedia = 0;
  if (bootstrap && existingMedia.size > 0) {
    skippedMedia = images.length;
    console.log(`   -> Mode bootstrap: Galeri Media sudah terisi (${existingMedia.size} file), dilewati.`);
  } else {
    const toUpload = [];
    for (const relPath of images) {
      const mediaName = toMediaFileName(relPath);
      if (mediaUrlByName.has(mediaName)) {
        skippedMedia += 1;
      } else {
        toUpload.push({ relPath, mediaName });
      }
    }

    console.log(`   -> ${skippedMedia} gambar sudah ada, mengunggah ${toUpload.length} gambar baru...`);
    const CONCURRENCY = 4;
    for (let i = 0; i < toUpload.length; i += CONCURRENCY) {
      const batch = toUpload.slice(i, i + CONCURRENCY);
      const results = await Promise.all(
        batch.map(({ relPath, mediaName }) => uploadMediaFileWithRetry(apiBase, session, relPath, mediaName)),
      );
      for (const item of results) {
        mediaUrlByName.set(item.file_name, item.url);
        uploaded += 1;
      }
      if ((i + batch.length) % 24 === 0 || i + batch.length === toUpload.length) {
        console.log(`   -> Progres upload: ${uploaded}/${toUpload.length}`);
      }
    }
  }

  console.log("\n3. Memeriksa artikel yang sudah ada di PostgreSQL...");
  let createdPosts = 0;
  let updatedPromoPosts = 0;
  let skippedPosts = 0;

  const postsProbe = await apiJson(`${apiBase}/api/v1/admin/posts?page=1&limit=1`, {
    headers: authHeaders(session),
  });
  if (bootstrap && (postsProbe.total || 0) > 0) {
    skippedPosts = LEGACY_ARTICLES.length;
    console.log(`   -> Mode bootstrap: Artikel sudah terisi (${postsProbe.total} artikel), dilewati.`);
  } else {
    const existingBySlug = await fetchAllPostsBySlug(apiBase, session, "id");
    for (const article of LEGACY_ARTICLES) {
      const existing = existingBySlug.get(article.slug);
      if (existing) {
        if (article.featuredPromo && !existing.featured_promo) {
          await apiJson(`${apiBase}/api/v1/admin/posts/${existing.id}`, {
            method: "PUT",
            headers: authHeaders(session, { "Content-Type": "application/json" }),
            body: JSON.stringify({
              slug: existing.slug,
              locale: existing.locale,
              title: existing.title,
              category: existing.category || article.category,
              excerpt: existing.excerpt || article.excerpt,
              content: existing.content || bodyToHtml(article.body),
              cover_url: existing.cover_url || mediaUrlByName.get(article.posterMediaName) || "",
              status: existing.status,
              featured_promo: true,
              promo_order: article.promoOrder || 0,
            }),
          });
          updatedPromoPosts += 1;
          console.log(`   ★ Ditandai Promo Beranda: ${article.slug}`);
        } else {
          skippedPosts += 1;
        }
        continue;
      }
      const coverUrl = mediaUrlByName.get(article.posterMediaName) || "";
      if (!coverUrl) {
        console.warn(`   ! Peringatan: cover ${article.posterMediaName} tidak ditemukan untuk ${article.slug}`);
      }
      await apiJson(`${apiBase}/api/v1/admin/posts`, {
        method: "POST",
        headers: authHeaders(session, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          slug: article.slug,
          locale: "id",
          title: article.title,
          category: article.category,
          excerpt: article.excerpt,
          content: bodyToHtml(article.body),
          cover_url: coverUrl,
          status: "published",
          featured_promo: Boolean(article.featuredPromo),
          promo_order: article.promoOrder || 0,
          published_at: `${article.date}T08:00:00Z`,
        }),
      });
      createdPosts += 1;
      console.log(`   + Artikel dibuat: ${article.slug} (cover: ${coverUrl})`);
    }
  }

  console.log("\n4. Memeriksa Daftar Perangkat di PostgreSQL...");
  const devicesRes = await fetchExistingDevices(apiBase, session);
  const existingDevices = devicesRes.data || [];
  const totalDevices = devicesRes.total ?? existingDevices.length;
  let createdDevices = 0;
  let skippedDevices = 0;

  if (bootstrap && totalDevices > 0) {
    skippedDevices = LEGACY_DEVICES.length;
    console.log(`   -> Mode bootstrap: Daftar Perangkat sudah terisi (${totalDevices} perangkat), dilewati.`);
  } else {
    const existingDeviceNames = new Set(existingDevices.map((d) => d.name.trim().toLowerCase()));
    for (const dev of LEGACY_DEVICES) {
      if (existingDeviceNames.has(dev.name.trim().toLowerCase())) {
        skippedDevices += 1;
        continue;
      }
      const imageUrl = mediaUrlByName.get(dev.mediaName) || "";
      await apiJson(`${apiBase}/api/v1/admin/devices`, {
        method: "POST",
        headers: authHeaders(session, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          name: dev.name,
          category: dev.category,
          price: dev.price,
          description: dev.description,
          image_url: imageUrl,
          sort_order: dev.sortOrder,
          active: true,
        }),
      });
      createdDevices += 1;
      console.log(`   + Perangkat dibuat: ${dev.name} (Rp ${dev.price.toLocaleString("id-ID")})`);
    }
  }

  console.log("\n=== Selesai ===");
  console.log(`Media     : ${uploaded} diunggah, ${skippedMedia} dilewati (total terdaftar: ${mediaUrlByName.size})`);
  console.log(`Artikel   : ${createdPosts} dibuat, ${updatedPromoPosts} ditandai promo beranda, ${skippedPosts} dilewati`);
  console.log(`Perangkat : ${createdDevices} dibuat, ${skippedDevices} dilewati`);
}

main().catch((err) => {
  console.error("\n[ERROR]", err.message || err);
  process.exit(1);
});
