import "server-only";

import { normalizeOutlet, type DashboardUser, type OutletItem, type SessionDevice } from "./permissions";

export type DemoPreset = "owner" | "kasir";

const DEMO_TOKEN_PREFIX = "demo:";

/**
 * Mode demo aktif di lokal/development secara default (kecuali DASHBOARD_DEMO_MODE=false),
 * dan NONAKTIF di production kecuali DASHBOARD_DEMO_MODE=true diset secara eksplisit.
 */
export function isDemoModeEnabled(): boolean {
  const flag = (process.env.DASHBOARD_DEMO_MODE ?? "").trim().toLowerCase();
  if (flag === "true" || flag === "1") return true;
  if (flag === "false" || flag === "0") return false;
  return process.env.NODE_ENV !== "production";
}

export function buildDemoToken(preset: DemoPreset, outletId = "OT-DEMO-01"): string {
  return `${DEMO_TOKEN_PREFIX}${preset}:${outletId}`;
}

export function parseDemoToken(token: string): { preset: DemoPreset; outletId: string } | null {
  if (!token.startsWith(DEMO_TOKEN_PREFIX)) return null;
  const parts = token.slice(DEMO_TOKEN_PREFIX.length).split(":");
  const preset = parts[0] === "kasir" ? "kasir" : parts[0] === "owner" ? "owner" : null;
  const outletId = parts[1] || "OT-DEMO-01";
  if (!preset) return null;
  return { preset, outletId };
}

export function isDemoToken(token: string): boolean {
  return parseDemoToken(token) !== null;
}

const DEMO_OUTLETS_RAW: OutletItem[] = [
  {
    ot_id: "OT-DEMO-01",
    ot_nama: "Pipo Clean Express — Pusat",
    ot_alamat: "Jl. Kemang Raya No. 48, Mampang Prapatan",
    ot_nohp: "0812-8800-1101",
    ot_kecamatan: "Mampang Prapatan",
    ot_kota: "Jakarta Selatan",
    ot_provinsi: "DKI Jakarta",
    ot_status: 1,
  },
  {
    ot_id: "OT-DEMO-02",
    ot_nama: "Pipo Clean Express — Cabang Margonda",
    ot_alamat: "Jl. Margonda Raya No. 215, Beji",
    ot_nohp: "0812-8800-1102",
    ot_kecamatan: "Beji",
    ot_kota: "Kota Depok",
    ot_provinsi: "Jawa Barat",
    ot_status: 1,
  },
];

export function getDemoOutlets(preset: DemoPreset) {
  const list = preset === "kasir" ? DEMO_OUTLETS_RAW.slice(0, 1) : DEMO_OUTLETS_RAW;
  return list.map(normalizeOutlet);
}

export function isValidDemoOutlet(preset: DemoPreset, outletId: string): boolean {
  return getDemoOutlets(preset).some((o) => o.id === outletId);
}

export function getDemoAuthContext(token: string): {
  user: DashboardUser;
  outlets: ReturnType<typeof normalizeOutlet>[];
  activeOutlet: ReturnType<typeof normalizeOutlet> | null;
  token: string;
} | null {
  const parsed = parseDemoToken(token);
  if (!parsed) return null;

  const outlets = getDemoOutlets(parsed.preset);
  const activeOutlet = outlets.find((o) => o.id === parsed.outletId) ?? outlets[0] ?? null;
  const activeId = activeOutlet?.id ?? "OT-DEMO-01";

  const user: DashboardUser =
    parsed.preset === "kasir"
      ? {
          actorId: "PG-DEMO-02",
          actorType: "pegawai",
          outletId: activeId,
          roleId: "RL-KASIR",
          packageId: 3,
          name: "Rina Lestari (Demo)",
          email: "kasir.demo@piposmart.local",
          phone: "0812-8800-2202",
          roleName: "Kasir",
          isDemo: true,
          permissions: {
            transaksi: ["read", "create", "update_status"],
            pelanggan: ["read", "create"],
            layanan: ["read"],
            parfum: ["read"],
            item: ["read"],
            diskon: ["read"],
          },
        }
      : {
          actorId: "USR-DEMO-01",
          actorType: "user",
          outletId: activeId,
          roleId: "OWNER",
          packageId: 3,
          name: "Budi Santoso (Demo)",
          email: "owner.demo@piposmart.local",
          phone: "0812-8800-0001",
          roleName: "Owner",
          isDemo: true,
          permissions: { all: ["*"] },
        };

  return { user, outlets, activeOutlet, token };
}

function isoDaysAgo(daysAgo: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

function ymdDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function shortDateLabel(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

function demoSessionsFor(preset: DemoPreset): SessionDevice[] {
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  if (preset === "kasir") {
    return [
      {
        id: "demo-sess-web-kasir",
        platform: "web",
        device_name: "Chrome (Windows) — Mode Demo",
        created_at: isoDaysAgo(0, 8),
        last_seen_at: now.toISOString(),
        expires_at: in7Days,
        is_current: true,
      },
      {
        id: "demo-sess-android-kasir",
        platform: "android",
        device_name: "Redmi Note 13 (Kasir Depan)",
        created_at: isoDaysAgo(3, 9),
        last_seen_at: isoDaysAgo(0, 9),
        expires_at: in30Days,
        is_current: false,
      },
    ];
  }
  return [
    {
      id: "demo-sess-web-current",
      platform: "web",
      device_name: "Chrome (Windows) — Mode Demo",
      created_at: isoDaysAgo(0, 9),
      last_seen_at: now.toISOString(),
      expires_at: in7Days,
      is_current: true,
    },
    {
      id: "demo-sess-android-owner",
      platform: "android",
      device_name: "Samsung Galaxy S24 (APK Piposmart Pro)",
      created_at: isoDaysAgo(5, 11),
      last_seen_at: isoDaysAgo(0, 8),
      expires_at: in30Days,
      is_current: false,
    },
    {
      id: "demo-sess-ios-owner",
      platform: "ios",
      device_name: "iPhone 15 Pro (Owner Mobile)",
      created_at: isoDaysAgo(12, 14),
      last_seen_at: isoDaysAgo(1, 19),
      expires_at: in30Days,
      is_current: false,
    },
  ];
}

const revokedDemoSessions = new Map<DemoPreset, Set<string>>();

function getDemoOrders(isBranch2: boolean) {
  const prefix = isBranch2 ? "TRX/MGD/2612" : "TRX/KMG/2612";
  const mult = isBranch2 ? 0.8 : 1;
  return [
    {
      trx_id: `${prefix}01`,
      pelanggan_nama: isBranch2 ? "Nadia Kusuma" : "Andi Pratama",
      status_pesanan: "antrian",
      status_pembayaran: "Belum Lunas",
      trx_total: Math.round(68000 * mult),
      trx_tgl_masuk: isoDaysAgo(0, 9),
      layanan: "Cuci Komplit Express 6 Jam",
    },
    {
      trx_id: `${prefix}02`,
      pelanggan_nama: isBranch2 ? "Hendra Gunawan" : "Siti Rahmawati",
      status_pesanan: "antrian",
      status_pembayaran: "Lunas",
      trx_total: Math.round(45000 * mult),
      trx_tgl_masuk: isoDaysAgo(0, 10),
      layanan: "Cuci Lipat Reguler",
    },
    {
      trx_id: `${prefix}03`,
      pelanggan_nama: isBranch2 ? "Dewi Sartika" : "Rizky Hidayat",
      status_pesanan: "proses",
      status_pembayaran: "DP",
      trx_total: Math.round(125000 * mult),
      trx_tgl_masuk: isoDaysAgo(0, 11),
      layanan: "Bed Cover King + Cuci Kering",
    },
    {
      trx_id: `${prefix}04`,
      pelanggan_nama: isBranch2 ? "Fajar Nugroho" : "Maya Putri",
      status_pesanan: "proses",
      status_pembayaran: "Lunas",
      trx_total: Math.round(54000 * mult),
      trx_tgl_masuk: isoDaysAgo(1, 13),
      layanan: "Cuci Komplit Reguler",
    },
    {
      trx_id: `${prefix}05`,
      pelanggan_nama: isBranch2 ? "Rani Anggraini" : "Dimas Saputra",
      status_pesanan: "siap_ambil",
      status_pembayaran: "Lunas",
      trx_total: Math.round(92000 * mult),
      trx_tgl_masuk: isoDaysAgo(1, 16),
      layanan: "Dry Clean Jas + Setrika Uap",
    },
    {
      trx_id: `${prefix}06`,
      pelanggan_nama: isBranch2 ? "Bambang Wijaya" : "Lina Marlina",
      status_pesanan: "siap_ambil",
      status_pembayaran: "Belum Lunas",
      trx_total: Math.round(38000 * mult),
      trx_tgl_masuk: isoDaysAgo(2, 9),
      layanan: "Setrika Saja 5 Kg",
    },
    {
      trx_id: `${prefix}07`,
      pelanggan_nama: isBranch2 ? "Intan Permata" : "Arief Wicaksono",
      status_pesanan: "selesai",
      status_pembayaran: "Lunas",
      trx_total: Math.round(140000 * mult),
      trx_tgl_masuk: isoDaysAgo(2, 15),
      layanan: "Cuci Sepatu Premium (2 Pasang)",
    },
    {
      trx_id: `${prefix}08`,
      pelanggan_nama: isBranch2 ? "Yusuf Maulana" : "Kartika Dewi",
      status_pesanan: "selesai",
      status_pembayaran: "Lunas",
      trx_total: Math.round(76000 * mult),
      trx_tgl_masuk: isoDaysAgo(3, 12),
      layanan: "Cuci Komplit Express",
    },
    {
      trx_id: `${prefix}09`,
      pelanggan_nama: isBranch2 ? "Putri Maharani" : "Bayu Setiawan",
      status_pesanan: "selesai",
      status_pembayaran: "Lunas",
      trx_total: Math.round(110000 * mult),
      trx_tgl_masuk: isoDaysAgo(4, 17),
      layanan: "Karpet Rumah 2x3m",
    },
  ];
}

export function handleDemoApiRequest(params: {
  token: string;
  method: string;
  relPath: string;
  searchParams: URLSearchParams;
}): { status: number; body: Record<string, unknown> } {
  const parsed = parseDemoToken(params.token);
  if (!parsed) {
    return { status: 401, body: { status: false, message: "Sesi demo tidak valid" } };
  }

  const isBranch2 = parsed.outletId === "OT-DEMO-02";
  const mult = isBranch2 ? 0.72 : 1;
  const path = params.relPath.replace(/^\/+|\/+$/g, "");
  const method = params.method.toUpperCase();

  // --- Sesi & Perangkat ---
  if (path === "auth/sessions" && method === "GET") {
    const revoked = revokedDemoSessions.get(parsed.preset) ?? new Set<string>();
    const list = demoSessionsFor(parsed.preset).filter((s) => !revoked.has(s.id));
    return { status: 200, body: { status: true, message: "Berhasil (Demo)", data: list } };
  }
  if (path === "auth/sessions/revoke-all" && method === "POST") {
    const revoked = revokedDemoSessions.get(parsed.preset) ?? new Set<string>();
    for (const s of demoSessionsFor(parsed.preset)) {
      if (!s.is_current) revoked.add(s.id);
    }
    revokedDemoSessions.set(parsed.preset, revoked);
    return { status: 200, body: { status: true, message: "Semua perangkat lain dicabut (Demo)" } };
  }
  if (path.startsWith("auth/sessions/") && method === "DELETE") {
    const sid = decodeURIComponent(path.slice("auth/sessions/".length));
    const revoked = revokedDemoSessions.get(parsed.preset) ?? new Set<string>();
    revoked.add(sid);
    revokedDemoSessions.set(parsed.preset, revoked);
    return { status: 200, body: { status: true, message: "Sesi berhasil dicabut (Demo)" } };
  }

  // --- Halaman Ringkasan (Struktur 100% identik RingkasanData mobile) ---
  if (path === "finance/ringkasan") {
    const baseOmset = [1820, 2140, 2480, 1960, 2910, 3420, 3120, 2290, 2740, 3190];
    const baseIncome = [1640, 1980, 2290, 1810, 2650, 3110, 2890, 2120, 2510, 2920];
    const baseExpense = [640, 720, 690, 980, 810, 860, 740, 780, 710, 830];
    const chart = baseOmset.map((v, i) => ({
      date: ymdDaysAgo(baseOmset.length - 1 - i),
      omset: Math.round(v * 1000 * mult),
      income: Math.round(baseIncome[i] * 1000 * mult),
      expense: Math.round(baseExpense[i] * 1000 * mult),
    }));

    const penjualan = Math.round(28_450_000 * mult);
    const lunasLangsung = Math.round(14_820_000 * mult);
    const pelunasan = Math.round(5_640_000 * mult);
    const dp = Math.round(2_340_000 * mult);
    const topUpDeposit = Math.round(3_120_000 * mult);
    const pendapatanTransaksi = lunasLangsung + pelunasan + dp;
    const pendapatanKotor = pendapatanTransaksi + topUpDeposit;

    const piutangBelumLunas = Math.round(1_720_000 * mult);
    const piutangTagihan = Math.round(560_000 * mult);
    const piutangDeposit = Math.round(250_000 * mult);
    const akanDidapat = piutangBelumLunas + piutangTagihan + piutangDeposit;

    const pengeluaran = Math.round(8_960_000 * mult);
    const pembatalan = Math.round(380_000 * mult);
    const totalPengeluaran = pengeluaran + pembatalan;
    const pendapatanBersih = pendapatanKotor - totalPengeluaran;

    return {
      status: 200,
      body: {
        status: true,
        message: "Berhasil (Demo)",
        data: {
          chart,
          keuangan: {
            penjualan,
            lunas_langsung: lunasLangsung,
            pelunasan,
            dp,
            top_up_deposit: topUpDeposit,
            pendapatan_transaksi: pendapatanTransaksi,
            pendapatan_kotor: pendapatanKotor,
            piutang_belum_lunas: piutangBelumLunas,
            piutang_tagihan: piutangTagihan,
            piutang_deposit: piutangDeposit,
            akan_didapat: akanDidapat,
            pengeluaran,
            pembatalan,
            total_pengeluaran: totalPengeluaran,
            pendapatan_bersih: pendapatanBersih,
          },
          transaksi: {
            reguler: Math.round(224 * mult),
            lunas_dibatalkan: Math.round(4 * mult),
            tidak_lunas: Math.round(18 * mult),
            dp: Math.round(22 * mult),
            deposit_satuan: Math.round(29 * mult),
            deposit_nominal: Math.round(21 * mult),
            total: Math.round(318 * mult),
            top_up_deposit: Math.round(17 * mult),
            konsumen_baru: Math.round(42 * mult),
            konsumen_lama: Math.round(138 * mult),
          },
        },
      },
    };
  }

  if (path === "dashboard/summary" || path === "finance/dashboard/summary") {
    const totalOmset = Math.round(2_380_000 * mult);
    const totalIncome = Math.round(2_150_000 * mult);
    const totalExpense = Math.round(470_000 * mult);
    const profitLoss = totalIncome - totalExpense;
    return {
      status: 200,
      body: {
        status: true,
        message: "Berhasil (Demo)",
        data: {
          total_omset: totalOmset,
          omset_trend: isBranch2 ? 6.4 : 8.2,
          total_income: totalIncome,
          income_trend: isBranch2 ? 7.1 : 10.5,
          total_expense: totalExpense,
          expense_trend: isBranch2 ? -3.8 : -5.2,
          profit_loss: profitLoss,
          profit_loss_trend: isBranch2 ? 9.8 : 12.4,
          total_transaksi: isBranch2 ? 21 : 28,
          transaksi_trend: isBranch2 ? 5.0 : 14.3,
          pesanan_diambil: isBranch2 ? 16 : 21,
          pesanan_trend: isBranch2 ? 11.2 : 15.0,
          // Alias fallback
          omset: totalOmset,
          pendapatan: totalIncome,
          pengeluaran: totalExpense,
          laba_rugi: profitLoss,
        },
      },
    };
  }

  if (path === "finance/dashboard/chart") {
    const baseOmset = [1820, 2140, 2480, 1960, 2910, 3420, 3120, 2290, 2740, 3190];
    const baseIncome = [1640, 1980, 2290, 1810, 2650, 3110, 2890, 2120, 2510, 2920];
    const baseExpense = [640, 720, 690, 980, 810, 860, 740, 780, 710, 830];
    const points = baseOmset.map((v, i) => ({
      label: shortDateLabel(baseOmset.length - 1 - i),
      omset: Math.round(v * 1000 * mult),
      pendapatan: Math.round(baseIncome[i] * 1000 * mult),
      pengeluaran: Math.round(baseExpense[i] * 1000 * mult),
    }));
    return { status: 200, body: { status: true, message: "Berhasil (Demo)", data: points } };
  }

  // --- Status & Transaksi ---
  if (path === "status/counts") {
    return {
      status: 200,
      body: {
        status: true,
        message: "Berhasil (Demo)",
        data: {
          antrian: isBranch2 ? 6 : 11,
          proses: isBranch2 ? 9 : 16,
          siap_ambil: isBranch2 ? 5 : 8,
          selesai: isBranch2 ? 198 : 283,
        },
      },
    };
  }

  if (path === "status/orders" || path === "status/search") {
    const statusFilter = (params.searchParams.get("status") ?? "").trim().toLowerCase();
    const q = (params.searchParams.get("q") ?? params.searchParams.get("search") ?? "").trim().toLowerCase();
    let orders = getDemoOrders(isBranch2);
    if (statusFilter) {
      orders = orders.filter((o) => o.status_pesanan.toLowerCase() === statusFilter);
    }
    if (q) {
      orders = orders.filter(
        (o) =>
          o.trx_id.toLowerCase().includes(q) ||
          o.pelanggan_nama.toLowerCase().includes(q) ||
          o.layanan.toLowerCase().includes(q),
      );
    }
    return { status: 200, body: { status: true, message: "Berhasil (Demo)", data: orders } };
  }

  // --- 1. Laporan Penjualan (Omset) ---
  if (path === "finance/report-omset/summary") {
    const statusFilter = (params.searchParams.get("status_pembayaran") ?? "").trim().toLowerCase();
    const scale = statusFilter === "lunas" ? 0.85 : statusFilter === "belum lunas" ? 0.15 : statusFilter === "dp" ? 0.08 : 1;
    const m = mult * scale;
    const totalPenjualan = Math.round(28_450_000 * m);
    const totalLunas = Math.round(24_180_000 * m);
    const totalBelumLunas = Math.max(0, totalPenjualan - totalLunas);
    const totalDeposit = Math.round(3_120_000 * m);
    const totalDp = Math.round(2_340_000 * m);
    const pendapatanKotor = Math.round(25_920_000 * m);
    return {
      status: 200,
      body: {
        status: true,
        data: {
          keuangan: {
            total_penjualan: totalPenjualan,
            total_lunas: totalLunas,
            total_belum_lunas: totalBelumLunas,
            total_deposit: totalDeposit,
            total_dp: totalDp,
            pendapatan_kotor: pendapatanKotor,
            total_diskon: Math.round(940_000 * m),
            total_pembulatan: Math.round(18_500 * m),
            total_batal: Math.round(520_000 * m),
            total_batal_lunas: Math.round(380_000 * m),
            total_batal_belum_lunas: Math.round(140_000 * m),
          },
          transaksi: {
            total: Math.round(318 * m),
            lunas: Math.round(274 * m),
            belum_lunas: Math.round(44 * m),
            dp: Math.round(22 * m),
            bayar_langsung: Math.round(224 * m),
            diskon: Math.round(38 * m),
            batal_lunas: Math.round(4 * m),
            batal_belum_lunas: Math.round(2 * m),
            deposit: Math.round(50 * m),
          },
          layanan: [
            { kategori: "Kiloan", nama: "Cuci Komplit Reguler", qty: Math.round(248 * m), satuan: "Kg" },
            { kategori: "Kiloan", nama: "Cuci Komplit Express 6 Jam", qty: Math.round(164 * m), satuan: "Kg" },
            { kategori: "Kiloan", nama: "Setrika Saja", qty: Math.round(92 * m), satuan: "Kg" },
            { kategori: "Satuan", nama: "Bed Cover King", qty: Math.round(46 * m), satuan: "Pcs" },
            { kategori: "Satuan", nama: "Dry Clean Jas / Kebaya", qty: Math.round(38 * m), satuan: "Pcs" },
            { kategori: "Karpet", nama: "Cuci Karpet Tebal", qty: Math.round(24 * m), satuan: "M" },
          ],
        },
      },
    };
  }

  if (path === "finance/report-omset/detail") {
    const statusBayar = (params.searchParams.get("status_pembayaran") ?? "").trim().toLowerCase();
    const statusPesanan = (params.searchParams.get("status_pesanan") ?? "").trim().toLowerCase();
    const metodeFilter = (params.searchParams.get("metode") ?? "").trim().toLowerCase();
    const q = (params.searchParams.get("search") ?? "").trim().toLowerCase();
    const prefix = isBranch2 ? "TRX/MGD/2612" : "TRX/KMG/2612";
    const allNotas = [
      {
        no_nota: `${prefix}01`,
        tanggal_masuk: ymdDaysAgo(0),
        pelanggan_nama: isBranch2 ? "Nadia Kusuma" : "Andi Pratama",
        layanan: "Cuci Komplit Express 6 Jam",
        metode: "QRIS",
        status_pembayaran: "Belum Lunas",
        status_pesanan: "Antrian",
        total_harga: Math.round(68_000 * mult),
      },
      {
        no_nota: `${prefix}02`,
        tanggal_masuk: ymdDaysAgo(0),
        pelanggan_nama: isBranch2 ? "Hendra Gunawan" : "Siti Rahmawati",
        layanan: "Cuci Lipat Reguler",
        metode: "Tunai",
        status_pembayaran: "Lunas",
        status_pesanan: "Selesai",
        total_harga: Math.round(45_000 * mult),
      },
      {
        no_nota: `${prefix}03`,
        tanggal_masuk: ymdDaysAgo(1),
        pelanggan_nama: isBranch2 ? "Dewi Sartika" : "Rizky Hidayat",
        layanan: "Bed Cover King + Cuci Kering",
        metode: "Transfer Bank",
        status_pembayaran: "DP",
        status_pesanan: "Proses",
        total_harga: Math.round(125_000 * mult),
      },
      {
        no_nota: `${prefix}04`,
        tanggal_masuk: ymdDaysAgo(1),
        pelanggan_nama: isBranch2 ? "Fajar Nugroho" : "Maya Putri",
        layanan: "Cuci Komplit Reguler",
        metode: "QRIS",
        status_pembayaran: "Lunas",
        status_pesanan: "Selesai",
        total_harga: Math.round(54_000 * mult),
      },
      {
        no_nota: `${prefix}05`,
        tanggal_masuk: ymdDaysAgo(2),
        pelanggan_nama: isBranch2 ? "Rani Anggraini" : "Dimas Saputra",
        layanan: "Dry Clean Jas + Setrika Uap",
        metode: "Deposit",
        status_pembayaran: "Lunas",
        status_pesanan: "Siap Ambil",
        total_harga: Math.round(92_000 * mult),
      },
      {
        no_nota: `${prefix}06`,
        tanggal_masuk: ymdDaysAgo(2),
        pelanggan_nama: isBranch2 ? "Budi Santoso" : "Kartika Dewi",
        layanan: "Cuci Karpet Tebal 4M",
        metode: "Tunai",
        status_pembayaran: "Belum Lunas",
        status_pesanan: "Batal",
        total_harga: Math.round(110_000 * mult),
      },
    ];
    const filtered = allNotas.filter((n) => {
      if (statusPesanan === "batal") {
        if (n.status_pesanan.toLowerCase() !== "batal") return false;
      } else if (statusBayar) {
        if (statusBayar.includes("belum lunas") && statusBayar.includes("dp")) {
          if (n.status_pembayaran !== "Belum Lunas" && n.status_pembayaran !== "DP") return false;
        } else if (n.status_pembayaran.toLowerCase() !== statusBayar) {
          return false;
        }
      }
      if (metodeFilter && !n.metode.toLowerCase().includes(metodeFilter)) return false;
      if (q && !`${n.no_nota} ${n.pelanggan_nama} ${n.layanan}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return { status: 200, body: { status: true, data: filtered } };
  }

  if (path === "finance/antar-jemput") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total: Math.round(420_000 * mult),
          jemput: Math.round(230_000 * mult),
          antar: Math.round(190_000 * mult),
          rows: [
            { nama: "Andi Pratama", tanggal: ymdDaysAgo(0), total: Math.round(25_000 * mult) },
            { nama: "Kartika Dewi", tanggal: ymdDaysAgo(1), total: Math.round(30_000 * mult) },
            { nama: "Siti Rahmawati", tanggal: ymdDaysAgo(2), total: Math.round(20_000 * mult) },
          ],
        },
      },
    };
  }

  if (path === "finance/report-omset/period-summary") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          keuangan: {
            total_penjualan: Math.round(28_450_000 * mult),
            total_lunas: Math.round(24_180_000 * mult),
            total_belum_lunas: Math.round(1_720_000 * mult),
            total_dp: Math.round(560_000 * mult),
            top_up_deposit: Math.round(3_120_000 * mult),
            pendapatan_kotor: Math.round(25_920_000 * mult),
            pembatalan: Math.round(380_000 * mult),
          },
          transaksi: {
            total: Math.round(318 * mult),
            selesai: Math.round(274 * mult),
            belum_lunas: Math.round(44 * mult),
          },
        },
      },
    };
  }

  if (path === "finance/report-omset") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_omset: Math.round(28_450_000 * mult),
          rata_rata_nota: Math.round(89_465 * mult),
          total_order: Math.round(318 * mult),
          pertumbuhan_persen: 14.6,
          items: [
            { tanggal: ymdDaysAgo(6), jumlah_order: Math.round(39 * mult), total_omset: Math.round(3_420_000 * mult), diskon: 145_000 },
            { tanggal: ymdDaysAgo(5), jumlah_order: Math.round(36 * mult), total_omset: Math.round(3_120_000 * mult), diskon: 110_000 },
            { tanggal: ymdDaysAgo(4), jumlah_order: Math.round(28 * mult), total_omset: Math.round(2_480_000 * mult), diskon: 120_000 },
            { tanggal: ymdDaysAgo(3), jumlah_order: Math.round(35 * mult), total_omset: Math.round(3_150_000 * mult), diskon: 185_000 },
            { tanggal: ymdDaysAgo(2), jumlah_order: Math.round(31 * mult), total_omset: Math.round(2_890_000 * mult), diskon: 95_000 },
            { tanggal: ymdDaysAgo(1), jumlah_order: Math.round(42 * mult), total_omset: Math.round(3_820_000 * mult), diskon: 210_000 },
            { tanggal: ymdDaysAgo(0), jumlah_order: Math.round(24 * mult), total_omset: Math.round(2_190_000 * mult), diskon: 75_000 },
          ],
        },
      },
    };
  }

  if (path === "finance/report-omset/metode") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { metode: "QRIS", total: Math.round(12_840_000 * mult) },
          { metode: "Tunai", total: Math.round(10_620_000 * mult) },
          { metode: "Transfer Bank", total: Math.round(3_450_000 * mult) },
          { metode: "Deposit Member", total: Math.round(1_540_000 * mult) },
        ],
      },
    };
  }

  if (path === "finance/diskon-usage") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          nota_berdiskon: Math.round(38 * mult),
          total_nota: Math.round(318 * mult),
          nasabah_berdiskon: Math.round(29 * mult),
          total_potongan: Math.round(940_000 * mult),
          rows: [
            { nama: "Siti Rahmawati", diskon_nama: "Promo Member Baru 15%", potongan: Math.round(45_000 * mult) },
            { nama: "Andi Pratama", diskon_nama: "Potongan Cuci > 10 Kg", potongan: Math.round(25_000 * mult) },
            { nama: "Kartika Dewi", diskon_nama: "Diskon Member VIP 10%", potongan: Math.round(38_000 * mult) },
          ],
        },
      },
    };
  }

  // --- 2. Laporan Analisa Omset (Pertumbuhan Bulanan) ---
  if (path === "finance/omset-growth") {
    const monthsParam = Number(params.searchParams.get("months") ?? "12");
    const allMonths = [
      { periode: "2026-01", bulan: "Jan 2026", label: "Jan", total_omset: Math.round(17_850_000 * mult), jumlah_order: Math.round(205 * mult), pertumbuhan_persen: 2.1 },
      { periode: "2026-02", bulan: "Feb 2026", label: "Feb", total_omset: Math.round(18_420_000 * mult), jumlah_order: Math.round(212 * mult), pertumbuhan_persen: 3.2 },
      { periode: "2026-03", bulan: "Mar 2026", label: "Mar", total_omset: Math.round(19_650_000 * mult), jumlah_order: Math.round(226 * mult), pertumbuhan_persen: 6.7 },
      { periode: "2026-04", bulan: "Apr 2026", label: "Apr", total_omset: Math.round(19_120_000 * mult), jumlah_order: Math.round(219 * mult), pertumbuhan_persen: -2.7 },
      { periode: "2026-05", bulan: "Mei 2026", label: "Mei", total_omset: Math.round(20_480_000 * mult), jumlah_order: Math.round(234 * mult), pertumbuhan_persen: 7.1 },
      { periode: "2026-06", bulan: "Jun 2026", label: "Jun", total_omset: Math.round(20_540_000 * mult), jumlah_order: Math.round(238 * mult), pertumbuhan_persen: 0.3 },
      { periode: "2026-07", bulan: "Jul 2026", label: "Jul", total_omset: Math.round(21_400_000 * mult), jumlah_order: Math.round(248 * mult), pertumbuhan_persen: 4.2 },
      { periode: "2026-08", bulan: "Agu 2026", label: "Agu", total_omset: Math.round(22_850_000 * mult), jumlah_order: Math.round(264 * mult), pertumbuhan_persen: 6.8 },
      { periode: "2026-09", bulan: "Sep 2026", label: "Sep", total_omset: Math.round(23_900_000 * mult), jumlah_order: Math.round(271 * mult), pertumbuhan_persen: 4.6 },
      { periode: "2026-10", bulan: "Okt 2026", label: "Okt", total_omset: Math.round(25_640_000 * mult), jumlah_order: Math.round(290 * mult), pertumbuhan_persen: 7.3 },
      { periode: "2026-11", bulan: "Nov 2026", label: "Nov", total_omset: Math.round(24_820_000 * mult), jumlah_order: Math.round(281 * mult), pertumbuhan_persen: -3.2 },
      { periode: "2026-12", bulan: "Des 2026", label: "Des", total_omset: Math.round(28_450_000 * mult), jumlah_order: Math.round(318 * mult), pertumbuhan_persen: 14.6 },
    ];
    const items = monthsParam === 6 ? allMonths.slice(-6) : allMonths;
    return {
      status: 200,
      body: {
        status: true,
        data: {
          omset_bulan_ini: items[items.length - 1].total_omset,
          omset_bulan_lalu: items[items.length - 2].total_omset,
          pertumbuhan_persen: items[items.length - 1].pertumbuhan_persen,
          rata_rata_bulanan: Math.round(items.reduce((a, b) => a + b.total_omset, 0) / items.length),
          items,
        },
      },
    };
  }

  // --- 3. Laporan Pengeluaran ---
  if (path === "finance/report-expense" || path === "finance/report-expense/category") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_pengeluaran: Math.round(9_340_000 * mult),
          jumlah_catatan: 18,
          rata_rata_per_hari: Math.round(311_333 * mult),
          items: [
            { kategori: "Gaji & Bonus Karyawan", jumlah_catatan: 4, total_biaya: Math.round(4_800_000 * mult) },
            { kategori: "Deterjen, Parfum & Plastik", jumlah_catatan: 6, total_biaya: Math.round(2_150_000 * mult) },
            { kategori: "Listrik, Air & Gas Dryer", jumlah_catatan: 5, total_biaya: Math.round(1_790_000 * mult) },
            { kategori: "Perawatan Mesin", jumlah_catatan: 3, total_biaya: Math.round(600_000 * mult) },
          ],
        },
      },
    };
  }

  // --- 4. Laporan Pendapatan ---
  if (path === "finance/report-income" || path === "finance/report-income/methods") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_pendapatan: Math.round(25_920_000 * mult),
          tunai: Math.round(10_420_000 * mult),
          qris: Math.round(11_850_000 * mult),
          transfer_bank: Math.round(3_650_000 * mult),
          items: [
            { metode: "QRIS Statis / Dinamis", jumlah_transaksi: Math.round(142 * mult), total_masuk: Math.round(11_850_000 * mult) },
            { metode: "Tunai (Cash)", jumlah_transaksi: Math.round(119 * mult), total_masuk: Math.round(10_420_000 * mult) },
            { metode: "Transfer BCA / Mandiri", jumlah_transaksi: Math.round(39 * mult), total_masuk: Math.round(3_650_000 * mult) },
          ],
        },
      },
    };
  }

  // --- 5. Laporan Deposit ---
  if (path === "finance/report-deposit") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_topup_deposit: Math.round(4_250_000 * mult),
          total_pemakaian_deposit: Math.round(3_120_000 * mult),
          sisa_saldo_member: Math.round(5_840_000 * mult),
          jumlah_aktivitas: 24,
          items: [
            { pelanggan: "Siti Rahmawati", jenis: "Top Up Paket 50 Kg", nominal: 350_000, saldo_akhir: 620_000 },
            { pelanggan: "Andi Pratama", jenis: "Pemakaian Nota", nominal: -68_000, saldo_akhir: 282_000 },
            { pelanggan: "Kartika Dewi", jenis: "Top Up Member VIP", nominal: 500_000, saldo_akhir: 890_000 },
            { pelanggan: "Maya Putri", jenis: "Top Up Reguler", nominal: 200_000, saldo_akhir: 150_000 },
          ],
        },
      },
    };
  }

  if (path === "finance/report-deposit/analytics") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { label: "Minggu 1", topup: Math.round(980_000 * mult), pemakaian: Math.round(740_000 * mult) },
          { label: "Minggu 2", topup: Math.round(1_120_000 * mult), pemakaian: Math.round(810_000 * mult) },
          { label: "Minggu 3", topup: Math.round(890_000 * mult), pemakaian: Math.round(760_000 * mult) },
          { label: "Minggu 4", topup: Math.round(1_260_000 * mult), pemakaian: Math.round(810_000 * mult) },
        ],
      },
    };
  }

  // --- 6. Laporan Piutang ---
  if (path === "finance/report-piutang") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_piutang: Math.round(2_530_000 * mult),
          jumlah_nota_belum_lunas: Math.round(14 * mult),
          rata_rata_piutang: Math.round(180_714 * mult),
          items: [
            { nota: isBranch2 ? "TRX/MGD/261201" : "TRX/KMG/261201", pelanggan: "Andi Pratama", total_nota: 68_000, sudah_bayar: 0, sisa_piutang: 68_000 },
            { nota: isBranch2 ? "TRX/MGD/261203" : "TRX/KMG/261203", pelanggan: "Rizky Hidayat", total_nota: 125_000, sudah_bayar: 50_000, sisa_piutang: 75_000 },
            { nota: isBranch2 ? "TRX/MGD/261206" : "TRX/KMG/261206", pelanggan: "Lina Marlina", total_nota: 38_000, sudah_bayar: 0, sisa_piutang: 38_000 },
            { nota: isBranch2 ? "TRX/MGD/261198" : "TRX/KMG/261198", pelanggan: "Hotel Boutique Kemang", total_nota: 2_850_000, sudah_bayar: 1_000_000, sisa_piutang: 1_850_000 },
          ],
        },
      },
    };
  }

  // --- 7 & 8. Laporan Laba & Rugi + Keuntungan ---
  if (path === "finance/report-profit-loss") {
    const pendapatan = Math.round(25_920_000 * mult);
    const pengeluaran = Math.round(9_340_000 * mult);
    const bebanOperasional = Math.round(8_960_000 * mult);
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_pendapatan: pendapatan,
          total_pengeluaran: pengeluaran,
          beban_operasional: bebanOperasional,
          laba_bersih: pendapatan - pengeluaran,
          margin_persen: Number((((pendapatan - pengeluaran) / pendapatan) * 100).toFixed(1)),
          summary: {
            total_pendapatan: pendapatan,
            total_pengeluaran: pengeluaran,
            beban_operasional: bebanOperasional,
            laba_bersih: pendapatan - pengeluaran,
          },
          metode_pembayaran: [
            { nama: "QRIS", nominal: Math.round(11_850_000 * mult), jumlah_transaksi: Math.round(142 * mult) },
            { nama: "Tunai (Cash)", nominal: Math.round(10_420_000 * mult), jumlah_transaksi: Math.round(119 * mult) },
            { nama: "Transfer Bank", nominal: Math.round(3_650_000 * mult), jumlah_transaksi: Math.round(39 * mult) },
          ],
          kategori_pengeluaran: [
            { id: "cat-1", nama: "Gaji & Bonus Karyawan", total: Math.round(4_800_000 * mult) },
            { id: "cat-2", nama: "Deterjen, Parfum & Plastik", total: Math.round(2_150_000 * mult) },
            { id: "cat-3", nama: "Listrik, Air & Gas Dryer", total: Math.round(1_790_000 * mult) },
            { id: "cat-4", nama: "Perawatan Mesin", total: Math.round(600_000 * mult) },
          ],
          harian: [
            { tanggal: ymdDaysAgo(6), pemasukan: Math.round(3_120_000 * mult), pengeluaran: Math.round(1_180_000 * mult), laba_rugi: Math.round(1_940_000 * mult) },
            { tanggal: ymdDaysAgo(5), pemasukan: Math.round(2_890_000 * mult), pengeluaran: Math.round(920_000 * mult), laba_rugi: Math.round(1_970_000 * mult) },
            { tanggal: ymdDaysAgo(4), pemasukan: Math.round(2_480_000 * mult), pengeluaran: Math.round(1_050_000 * mult), laba_rugi: Math.round(1_430_000 * mult) },
            { tanggal: ymdDaysAgo(3), pemasukan: Math.round(3_150_000 * mult), pengeluaran: Math.round(890_000 * mult), laba_rugi: Math.round(2_260_000 * mult) },
            { tanggal: ymdDaysAgo(2), pemasukan: Math.round(2_740_000 * mult), pengeluaran: Math.round(810_000 * mult), laba_rugi: Math.round(1_930_000 * mult) },
            { tanggal: ymdDaysAgo(1), pemasukan: Math.round(3_510_000 * mult), pengeluaran: Math.round(960_000 * mult), laba_rugi: Math.round(2_550_000 * mult) },
            { tanggal: ymdDaysAgo(0), pemasukan: Math.round(2_920_000 * mult), pengeluaran: Math.round(830_000 * mult), laba_rugi: Math.round(2_090_000 * mult) },
          ],
        },
      },
    };
  }

  if (path === "finance/report-profit-loss/detail-metode") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { tanggal: "Minggu 1", pemasukan: Math.round(5_980_000 * mult), pengeluaran: Math.round(2_120_000 * mult) },
          { tanggal: "Minggu 2", pemasukan: Math.round(6_450_000 * mult), pengeluaran: Math.round(2_380_000 * mult) },
          { tanggal: "Minggu 3", pemasukan: Math.round(6_190_000 * mult), pengeluaran: Math.round(2_210_000 * mult) },
          { tanggal: "Minggu 4", pemasukan: Math.round(7_300_000 * mult), pengeluaran: Math.round(2_630_000 * mult) },
        ],
      },
    };
  }

  if (path === "finance/report-profit-loss/detail-expense") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { kategori: "SDM & Gaji", total_biaya: Math.round(4_800_000 * mult) },
          { kategori: "Chemical & Parfum", total_biaya: Math.round(2_150_000 * mult) },
          { kategori: "Utilitas", total_biaya: Math.round(1_790_000 * mult) },
          { kategori: "Perawatan", total_biaya: Math.round(600_000 * mult) },
        ],
      },
    };
  }

  // --- 9. Semua Transaksi ---
  if (path === "report/transactions" || path === "report/transactions/summary") {
    const orders = getDemoOrders(isBranch2);
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_order: Math.round(318 * mult),
          total_nilai: Math.round(28_450_000 * mult),
          lunas_count: Math.round(284 * mult),
          belum_lunas_count: Math.round(34 * mult),
          items: orders.map((o) => ({
            nota: o.trx_id,
            pelanggan: o.pelanggan_nama,
            layanan: o.layanan,
            status: o.status_pesanan,
            pembayaran: o.status_pembayaran,
            total: o.trx_total,
          })),
        },
      },
    };
  }

  // --- 10. Ringkasan Layanan ---
  if (path === "report/services") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_layanan_aktif: 6,
          total_qty: Math.round(942 * mult),
          total_omset: Math.round(28_450_000 * mult),
          items: [
            { nama_layanan: "Cuci Komplit Reguler (Kg)", jumlah_order: Math.round(148 * mult), qty: Math.round(520 * mult), total_omset: Math.round(11_440_000 * mult) },
            { nama_layanan: "Cuci Komplit Express 6 Jam", jumlah_order: Math.round(74 * mult), qty: Math.round(215 * mult), total_omset: Math.round(7_525_000 * mult) },
            { nama_layanan: "Bed Cover & Selimut", jumlah_order: Math.round(41 * mult), qty: Math.round(52 * mult), total_omset: Math.round(3_900_000 * mult) },
            { nama_layanan: "Dry Clean Jas / Kebaya", jumlah_order: Math.round(26 * mult), qty: Math.round(31 * mult), total_omset: Math.round(2_790_000 * mult) },
            { nama_layanan: "Cuci Sepatu Premium", jumlah_order: Math.round(19 * mult), qty: Math.round(24 * mult), total_omset: Math.round(1_680_000 * mult) },
            { nama_layanan: "Setrika Uap Saja (Kg)", jumlah_order: Math.round(10 * mult), qty: Math.round(100 * mult), total_omset: Math.round(1_115_000 * mult) },
          ],
        },
      },
    };
  }

  // --- 11 & 12. Laporan Pelanggan & Loyalitas ---
  if (path === "report-customer/coverage") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_pelanggan: Math.round(214 * mult),
          pelanggan_aktif_periode: Math.round(138 * mult),
          repeat_order_count: Math.round(96 * mult),
          cakupan_persen: "64.5%",
          items: [
            { segmen: "Pelanggan Repeat (>3x/bulan)", jumlah_pelanggan: Math.round(48 * mult), total_omset: Math.round(14_900_000 * mult) },
            { segmen: "Pelanggan Rutin (2-3x/bulan)", jumlah_pelanggan: Math.round(48 * mult), total_omset: Math.round(8_450_000 * mult) },
            { segmen: "Pelanggan Baru (1x)", jumlah_pelanggan: Math.round(42 * mult), total_omset: Math.round(5_100_000 * mult) },
          ],
        },
      },
    };
  }

  if (path === "report-customer/growth") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          pelanggan_baru_periode: Math.round(42 * mult),
          rata_rata_per_minggu: Math.round(11 * mult),
          items: [
            { periode: "Minggu 1", pelanggan_baru: Math.round(9 * mult), pelanggan_kembali: Math.round(31 * mult) },
            { periode: "Minggu 2", pelanggan_baru: Math.round(11 * mult), pelanggan_kembali: Math.round(34 * mult) },
            { periode: "Minggu 3", pelanggan_baru: Math.round(10 * mult), pelanggan_kembali: Math.round(38 * mult) },
            { periode: "Minggu 4", pelanggan_baru: Math.round(12 * mult), pelanggan_kembali: Math.round(41 * mult) },
          ],
        },
      },
    };
  }

  if (path === "report-customer/top") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_top_pelanggan: 5,
          total_belanja_top5: Math.round(6_280_000 * mult),
          items: [
            { nama: "Kartika Dewi", no_hp: "0813-4421-9001", jumlah_order: 14, total_spent: Math.round(1_840_000 * mult) },
            { nama: "Siti Rahmawati", no_hp: "0812-3310-8821", jumlah_order: 11, total_spent: Math.round(1_420_000 * mult) },
            { nama: "Arief Wicaksono", no_hp: "0857-9912-4410", jumlah_order: 9, total_spent: Math.round(1_195_000 * mult) },
            { nama: "Dimas Saputra", no_hp: "0811-7723-1120", jumlah_order: 8, total_spent: Math.round(980_000 * mult) },
            { nama: "Andi Pratama", no_hp: "0812-5567-2233", jumlah_order: 7, total_spent: Math.round(845_000 * mult) },
          ],
        },
      },
    };
  }

  if (path === "report-customer/inactive") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_belum_datang: Math.round(29 * mult),
          items: [
            { nama: "Dian Sastro", no_hp: "0812-9090-1122", terakhir_transaksi: shortDateLabel(38), hari_tidak_aktif: 38 },
            { nama: "Rama Wijaya", no_hp: "0813-8181-4455", terakhir_transaksi: shortDateLabel(45), hari_tidak_aktif: 45 },
            { nama: "Novianti Putri", no_hp: "0856-7171-6677", terakhir_transaksi: shortDateLabel(52), hari_tidak_aktif: 52 },
          ],
        },
      },
    };
  }

  if (path === "report-customer/summary" || path === "pelanggan") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { pl_nama: "Kartika Dewi", pl_nohp: "0813-4421-9001", pl_alamat: "Kemang Timur No. 12", deposit_balance: 890_000, created_at: isoDaysAgo(90) },
          { pl_nama: "Siti Rahmawati", pl_nohp: "0812-3310-8821", pl_alamat: "Jl. Bangka Raya No. 7", deposit_balance: 620_000, created_at: isoDaysAgo(75) },
          { pl_nama: "Andi Pratama", pl_nohp: "0812-5567-2233", pl_alamat: "Apartemen Kemang Village Tower A", deposit_balance: 282_000, created_at: isoDaysAgo(42) },
          { pl_nama: "Rizky Hidayat", pl_nohp: "0878-2211-8899", pl_alamat: "Jl. Ampera Raya No. 31", deposit_balance: 0, created_at: isoDaysAgo(21) },
          { pl_nama: "Maya Putri", pl_nohp: "0819-4433-2211", pl_alamat: "Pejaten Barat No. 19", deposit_balance: 150_000, created_at: isoDaysAgo(10) },
        ],
      },
    };
  }

  // --- Operasional (Grup terlipat Opsi A) ---
  if (path === "expenses") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { exp_keterangan: "Pembelian Deterjen Cair 20L x 3 Jerigen", kategori_nama: "Bahan Baku", exp_nominal: 780_000, exp_tanggal: isoDaysAgo(1) },
          { exp_keterangan: "Tagihan Listrik PLN Outlet", kategori_nama: "Utilitas", exp_nominal: 1_240_000, exp_tanggal: isoDaysAgo(3) },
          { exp_keterangan: "Isi Ulang Gas LPG 12 Kg (4 Tabung)", kategori_nama: "Utilitas", exp_nominal: 840_000, exp_tanggal: isoDaysAgo(4) },
          { exp_keterangan: "Parfum Laundry Sakura & Downy 10L", kategori_nama: "Bahan Baku", exp_nominal: 520_000, exp_tanggal: isoDaysAgo(6) },
          { exp_keterangan: "Servis Berkala Mesin Pengering #2", kategori_nama: "Perawatan Mesin", exp_nominal: 350_000, exp_tanggal: isoDaysAgo(9) },
        ],
      },
    };
  }

  if (path === "expenses/categories") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { kexp_nama: "Bahan Baku & Chemical", kexp_status: 1 },
          { kexp_nama: "Utilitas (Listrik, Air, Gas)", kexp_status: 1 },
          { kexp_nama: "Gaji & Bonus Karyawan", kexp_status: 1 },
          { kexp_nama: "Perawatan Mesin", kexp_status: 1 },
          { kexp_nama: "Promosi & Kemasan", kexp_status: 1 },
        ],
      },
    };
  }

  if (path === "layanan") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { lyn_nama: "Cuci Komplit Reguler", lyn_satuan: "Kg", lyn_durasi: "2 Hari", lyn_harga: 8_000 },
          { lyn_nama: "Cuci Komplit Express", lyn_satuan: "Kg", lyn_durasi: "6 Jam", lyn_harga: 15_000 },
          { lyn_nama: "Cuci Kering Lipat", lyn_satuan: "Kg", lyn_durasi: "1 Hari", lyn_harga: 6_500 },
          { lyn_nama: "Setrika Uap Saja", lyn_satuan: "Kg", lyn_durasi: "1 Hari", lyn_harga: 5_500 },
          { lyn_nama: "Cuci Bed Cover King", lyn_satuan: "Pcs", lyn_durasi: "2 Hari", lyn_harga: 45_000 },
          { lyn_nama: "Cuci Sepatu Premium", lyn_satuan: "Pasang", lyn_durasi: "2 Hari", lyn_harga: 55_000 },
        ],
      },
    };
  }

  if (path === "items") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { itm_nama: "Jas / Blazer", itm_harga: 35_000 },
          { itm_nama: "Gaun / Kebaya", itm_harga: 45_000 },
          { itm_nama: "Selimut Tebal", itm_harga: 30_000 },
          { itm_nama: "Boneka Sedang", itm_harga: 25_000 },
          { itm_nama: "Karpet 2x3 Meter", itm_harga: 90_000 },
        ],
      },
    };
  }

  if (path === "parfums") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { prf_nama: "Sakura Bloom (Gratis)", prf_harga: 0 },
          { prf_nama: "Ocean Fresh (Gratis)", prf_harga: 0 },
          { prf_nama: "Downy Passion Premium", prf_harga: 3_000 },
          { prf_nama: "Snappy Luxury", prf_harga: 3_000 },
        ],
      },
    };
  }

  if (path === "discounts") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { dsk_nama: "Promo Member Baru 15%", dsk_tipe: "Persen (%)", dsk_nilai: 15, dsk_status: 1 },
          { dsk_nama: "Potongan Cuci > 10 Kg", dsk_tipe: "Nominal (Rp)", dsk_nilai: 10_000, dsk_status: 1 },
          { dsk_nama: "Diskon Akhir Pekan", dsk_tipe: "Persen (%)", dsk_nilai: 10, dsk_status: 0 },
        ],
      },
    };
  }

  if (path === "inventory/items") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { name: "Deterjen Liquid Low Foam", category_name: "Chemical", stock: 42, unit_name: "Liter", min_stock: 15 },
          { name: "Pelembut & Pewangi Sakura", category_name: "Parfum", stock: 18, unit_name: "Liter", min_stock: 10 },
          { name: "Plastik Packing 40x60", category_name: "Kemasan", stock: 240, unit_name: "Pcs", min_stock: 100 },
          { name: "Hanger Kawat Premium", category_name: "Perlengkapan", stock: 85, unit_name: "Pcs", min_stock: 50 },
          { name: "Stain Remover Kerah & Noda", category_name: "Chemical", stock: 4, unit_name: "Botol", min_stock: 5 },
        ],
      },
    };
  }

  if (path === "inventory/movements") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { item_name: "Deterjen Liquid Low Foam", type: "Masuk (Restock)", quantity: 60, note: "Supplier PT Bersih Jaya", created_at: isoDaysAgo(1) },
          { item_name: "Deterjen Liquid Low Foam", type: "Keluar (Pakai)", quantity: -8, note: "Pemakaian operasional harian", created_at: isoDaysAgo(0) },
          { item_name: "Plastik Packing 40x60", type: "Keluar (Pakai)", quantity: -45, note: "Packing 45 nota selesai", created_at: isoDaysAgo(0) },
        ],
      },
    };
  }

  if (path === "inventory/categories") {
    return {
      status: 200,
      body: {
        status: true,
        data: [{ name: "Chemical" }, { name: "Parfum" }, { name: "Kemasan" }, { name: "Perlengkapan" }],
      },
    };
  }

  if (path === "employees") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { pg_nama: "Rina Lestari", pg_email: "kasir.demo@piposmart.local", pg_nohp: "0812-8800-2202", pg_type: "reguler", pg_status: 1 },
          { pg_nama: "Ahmad Fauzi", pg_email: "admin.demo@piposmart.local", pg_nohp: "0812-8800-2203", pg_type: "reguler", pg_status: 1 },
          { pg_nama: "Dedi Kurniawan", pg_email: "produksi.demo@piposmart.local", pg_nohp: "0812-8800-2204", pg_type: "addon", pg_status: 1 },
        ],
      },
    };
  }

  if (path === "roles") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { rl_id: "RL-ADMIN", rl_nama: "Admin Outlet" },
          { rl_id: "RL-KASIR", rl_nama: "Kasir" },
          { rl_id: "RL-INVESTOR", rl_nama: "Investor (Baca Laporan)" },
        ],
      },
    };
  }

  return { status: 200, body: { status: true, message: "Mode Demo", data: [] } };
}
