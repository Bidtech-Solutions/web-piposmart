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

type DemoRoleRecord = {
  id: string;
  nama: string;
  permission: Record<string, string[]>;
};

const demoRolesStore: DemoRoleRecord[] = [
  {
    id: "RL-ADMIN",
    nama: "ADMIN OUTLET",
    permission: {
      transaksi: ["read", "create", "update", "update_status"],
      pelanggan: ["read", "create", "update"],
      pengeluaran: ["read", "create"],
      laporan: ["read_omset", "read_pengeluaran", "read_pendapatan", "read_customer"],
      absensi: ["read"],
      payroll: [],
      inventory: ["read", "update"],
      membership: ["read"],
    },
  },
  {
    id: "RL-KASIR",
    nama: "KASIR",
    permission: {
      transaksi: ["read", "create", "update_status"],
      pelanggan: ["read", "create"],
      absensi: [],
      payroll: [],
      inventory: [],
      membership: [],
    },
  },
  {
    id: "RL-INVESTOR",
    nama: "INVESTOR (BACA LAPORAN)",
    permission: {
      laporan: ["read_omset", "read_analisa_omset", "read_profit_loss", "read_keuntungan"],
      absensi: [],
      payroll: [],
      inventory: [],
      membership: [],
    },
  },
];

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
  body?: Record<string, unknown>;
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
    const from = params.searchParams.get("start_date");
    if (from && from === params.searchParams.get("end_date")) {
      const day = {
        date: from,
        omset: Math.round(2_380_000 * mult),
        income: Math.round(2_150_000 * mult),
        expense: Math.round(470_000 * mult),
      };
      return { status: 200, body: { status: true, message: "Berhasil (Demo)", data: [day] } };
    }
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
    const rawMonths = [
      { periode: "2026-01", label: "Januari 2026", total_omset: Math.round(17_850_000 * mult), total_transaksi: Math.round(205 * mult) },
      { periode: "2026-02", label: "Februari 2026", total_omset: Math.round(18_420_000 * mult), total_transaksi: Math.round(212 * mult) },
      { periode: "2026-03", label: "Maret 2026", total_omset: Math.round(19_650_000 * mult), total_transaksi: Math.round(226 * mult) },
      { periode: "2026-04", label: "April 2026", total_omset: Math.round(19_120_000 * mult), total_transaksi: Math.round(219 * mult) },
      { periode: "2026-05", label: "Mei 2026", total_omset: Math.round(20_480_000 * mult), total_transaksi: Math.round(234 * mult) },
      { periode: "2026-06", label: "Juni 2026", total_omset: Math.round(20_540_000 * mult), total_transaksi: Math.round(238 * mult) },
      { periode: "2026-07", label: "Juli 2026", total_omset: Math.round(21_400_000 * mult), total_transaksi: Math.round(248 * mult) },
      { periode: "2026-08", label: "Agustus 2026", total_omset: Math.round(22_850_000 * mult), total_transaksi: Math.round(264 * mult) },
      { periode: "2026-09", label: "September 2026", total_omset: Math.round(23_900_000 * mult), total_transaksi: Math.round(271 * mult) },
      { periode: "2026-10", label: "Oktober 2026", total_omset: Math.round(25_640_000 * mult), total_transaksi: Math.round(290 * mult) },
      { periode: "2026-11", label: "November 2026", total_omset: Math.round(24_820_000 * mult), total_transaksi: Math.round(281 * mult) },
      { periode: "2026-12", label: "Desember 2026", total_omset: Math.round(28_450_000 * mult), total_transaksi: Math.round(318 * mult) },
    ];
    const enriched = rawMonths.map((m, idx) => {
      const prev = idx > 0 ? rawMonths[idx - 1].total_omset : 0;
      const growthNominal = idx > 0 ? m.total_omset - prev : 0;
      const growthPersen = idx > 0 && prev > 0 ? Number(((growthNominal / prev) * 100).toFixed(1)) : 0;
      return {
        ...m,
        bulan: m.label,
        jumlah_order: m.total_transaksi,
        growth_nominal: growthNominal,
        growth_persen: growthPersen,
        pertumbuhan_persen: growthPersen,
      };
    });
    const sliced = monthsParam === 6 ? enriched.slice(-6) : enriched;
    const items = [...sliced].reverse(); // Terbaru di indeks 0 (selaras GetOmsetGrowth backend)
    return {
      status: 200,
      body: {
        status: true,
        data: {
          omset_bulan_ini: items[0].total_omset,
          omset_bulan_lalu: items[1]?.total_omset ?? 0,
          pertumbuhan_persen: items[0].growth_persen,
          rata_rata_bulanan: Math.round(items.reduce((a, b) => a + b.total_omset, 0) / items.length),
          items,
        },
      },
    };
  }

  // --- 3. Laporan Pengeluaran (selaras report-expense, /category, /detail mobile) ---
  if (
    path === "finance/report-expense" ||
    path === "finance/report-expense/category" ||
    path === "finance/report-expense/detail"
  ) {
    const demoExpenseDetails = [
      {
        id: "exp-demo-01",
        keterangan: "Pembelian Deterjen Cair 20L x 3 Jerigen",
        nama: "Pembelian Deterjen Cair 20L x 3 Jerigen",
        kategori_id: "kat-bahan",
        kategori_nama: "Bahan Baku & Chemical",
        total: Math.round(780_000 * mult),
        jumlah: Math.round(780_000 * mult),
        tanggal: isoDaysAgo(0),
        user_update_nama: "Budi Santoso",
        user_update_type: "user",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-02",
        keterangan: "Isi Ulang Gas LPG 12 Kg (2 Tabung Dryer)",
        nama: "Isi Ulang Gas LPG 12 Kg (2 Tabung Dryer)",
        kategori_id: "kat-utilitas",
        kategori_nama: "Utilitas (Listrik, Air, Gas)",
        total: Math.round(420_000 * mult),
        jumlah: Math.round(420_000 * mult),
        tanggal: isoDaysAgo(0),
        user_update_nama: "Rina Kasir",
        user_update_type: "pegawai",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-03",
        keterangan: "Plastik Packing Laundry Roll 40x60 & Hanger",
        nama: "Plastik Packing Laundry Roll 40x60 & Hanger",
        kategori_id: "kat-kemasan",
        kategori_nama: "Kemasan & Operasional",
        total: Math.round(245_000 * mult),
        jumlah: Math.round(245_000 * mult),
        tanggal: isoDaysAgo(1),
        user_update_nama: "Rina Kasir",
        user_update_type: "pegawai",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-04",
        keterangan: "Parfum Laundry Sakura & Downy 10L",
        nama: "Parfum Laundry Sakura & Downy 10L",
        kategori_id: "kat-bahan",
        kategori_nama: "Bahan Baku & Chemical",
        total: Math.round(520_000 * mult),
        jumlah: Math.round(520_000 * mult),
        tanggal: isoDaysAgo(2),
        user_update_nama: "Budi Santoso",
        user_update_type: "user",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-05",
        keterangan: "Tagihan Listrik PLN Outlet Utama",
        nama: "Tagihan Listrik PLN Outlet Utama",
        kategori_id: "kat-utilitas",
        kategori_nama: "Utilitas (Listrik, Air, Gas)",
        total: Math.round(1_240_000 * mult),
        jumlah: Math.round(1_240_000 * mult),
        tanggal: isoDaysAgo(3),
        user_update_nama: "Budi Santoso",
        user_update_type: "user",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-06",
        keterangan: "Servis Berkala & Belt Mesin Pengering #2",
        nama: "Servis Berkala & Belt Mesin Pengering #2",
        kategori_id: "kat-mesin",
        kategori_nama: "Perawatan Mesin",
        total: Math.round(450_000 * mult),
        jumlah: Math.round(450_000 * mult),
        tanggal: isoDaysAgo(4),
        user_update_nama: "Dedi Operator",
        user_update_type: "pegawai",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-07",
        keterangan: "Gaji & Bonus Mingguan Tim Produksi",
        nama: "Gaji & Bonus Mingguan Tim Produksi",
        kategori_id: "kat-gaji",
        kategori_nama: "Gaji & Bonus Karyawan",
        total: Math.round(2_400_000 * mult),
        jumlah: Math.round(2_400_000 * mult),
        tanggal: isoDaysAgo(5),
        user_update_nama: "Budi Santoso",
        user_update_type: "user",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-08",
        keterangan: "Pelembut Pakaian & Pemutih Oksi 10L",
        nama: "Pelembut Pakaian & Pemutih Oksi 10L",
        kategori_id: "kat-bahan",
        kategori_nama: "Bahan Baku & Chemical",
        total: Math.round(390_000 * mult),
        jumlah: Math.round(390_000 * mult),
        tanggal: isoDaysAgo(6),
        user_update_nama: "Rina Kasir",
        user_update_type: "pegawai",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-09",
        keterangan: "Tagihan Air PDAM & Filter Air",
        nama: "Tagihan Air PDAM & Filter Air",
        kategori_id: "kat-utilitas",
        kategori_nama: "Utilitas (Listrik, Air, Gas)",
        total: Math.round(365_000 * mult),
        jumlah: Math.round(365_000 * mult),
        tanggal: isoDaysAgo(8),
        user_update_nama: "Budi Santoso",
        user_update_type: "user",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-10",
        keterangan: "Kertas Struk Thermal 58mm (2 Dus) & Nota",
        nama: "Kertas Struk Thermal 58mm (2 Dus) & Nota",
        kategori_id: "kat-kemasan",
        kategori_nama: "Kemasan & Operasional",
        total: Math.round(185_000 * mult),
        jumlah: Math.round(185_000 * mult),
        tanggal: isoDaysAgo(10),
        user_update_nama: "Rina Kasir",
        user_update_type: "pegawai",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-11",
        keterangan: "Gaji Pokok & Tunjangan Karyawan",
        nama: "Gaji Pokok & Tunjangan Karyawan",
        kategori_id: "kat-gaji",
        kategori_nama: "Gaji & Bonus Karyawan",
        total: Math.round(2_400_000 * mult),
        jumlah: Math.round(2_400_000 * mult),
        tanggal: isoDaysAgo(14),
        user_update_nama: "Budi Santoso",
        user_update_type: "user",
        bukti: [] as string[],
      },
      {
        id: "exp-demo-12",
        keterangan: "Ganti Selang Boiler Setrika Uap",
        nama: "Ganti Selang Boiler Setrika Uap",
        kategori_id: "kat-mesin",
        kategori_nama: "Perawatan Mesin",
        total: Math.round(175_000 * mult),
        jumlah: Math.round(175_000 * mult),
        tanggal: isoDaysAgo(16),
        user_update_nama: "Dedi Operator",
        user_update_type: "pegawai",
        bukti: [] as string[],
      },
    ];

    const startParam = params.searchParams.get("start_date") ?? "";
    const endParam = params.searchParams.get("end_date") ?? "";
    const katParam = params.searchParams.get("kategori_id") ?? "";

    const byDateRange = demoExpenseDetails.filter((item) => {
      const ymd = item.tanggal.slice(0, 10);
      if (startParam && ymd < startParam) return false;
      if (endParam && ymd > endParam) return false;
      return true;
    });
    const scoped = byDateRange.length > 0 ? byDateRange : demoExpenseDetails;

    if (path === "finance/report-expense/category") {
      const map = new Map<string, { id_kategori: string; nama_kategori: string; total_nominal: number }>();
      for (const item of scoped) {
        const cur = map.get(item.kategori_id) ?? {
          id_kategori: item.kategori_id,
          nama_kategori: item.kategori_nama,
          total_nominal: 0,
        };
        cur.total_nominal += item.total;
        map.set(item.kategori_id, cur);
      }
      const categories = Array.from(map.values()).sort((a, b) => b.total_nominal - a.total_nominal);
      return { status: 200, body: { status: true, data: categories } };
    }

    if (path === "finance/report-expense/detail") {
      const filtered = katParam ? scoped.filter((x) => x.kategori_id === katParam) : scoped;
      const totalNominal = filtered.reduce((acc, x) => acc + x.total, 0);
      return {
        status: 200,
        body: {
          status: true,
          data: {
            data: filtered,
            total: filtered.length,
            header: {
              total_transaksi: filtered.length,
              total_nominal: totalNominal,
            },
            page: 1,
            limit: 100,
          },
        },
      };
    }

    // finance/report-expense (summary + list harian)
    const totalExpense = scoped.reduce((acc, x) => acc + x.total, 0);
    const catTotals = new Map<string, number>();
    const dayMap = new Map<string, { tanggal: string; total: number; total_transaksi: number }>();
    for (const item of scoped) {
      catTotals.set(item.kategori_nama, (catTotals.get(item.kategori_nama) ?? 0) + item.total);
      const day = item.tanggal.slice(0, 10);
      const cur = dayMap.get(day) ?? { tanggal: day, total: 0, total_transaksi: 0 };
      cur.total += item.total;
      cur.total_transaksi += 1;
      dayMap.set(day, cur);
    }
    let topKat = "—";
    let topKatNom = 0;
    for (const [k, v] of catTotals.entries()) {
      if (v > topKatNom) {
        topKat = k;
        topKatNom = v;
      }
    }
    const listByDate = Array.from(dayMap.values()).sort((a, b) => b.tanggal.localeCompare(a.tanggal));

    return {
      status: 200,
      body: {
        status: true,
        data: {
          summary: {
            total_expense: totalExpense,
            total_transaksi: scoped.length,
            kategori_terbesar: topKat,
            nominal_kategori_terbesar: topKatNom,
          },
          list: listByDate,
          page: 1,
          limit: 90,
          total: listByDate.length,
          total_pages: 1,
          has_more: false,
        },
      },
    };
  }

  // --- 4. Laporan Pendapatan (selaras report-income, /methods, /detail mobile) ---
  if (path === "finance/report-income/methods") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { id: "mp-qris", nama: "QRIS" },
          { id: "mp-tunai", nama: "Tunai" },
          { id: "mp-transfer", nama: "Transfer Bank" },
          { id: "mp-topup", nama: "Top Up Deposit" },
        ],
      },
    };
  }

  if (path === "finance/report-income/detail") {
    const metode = (params.searchParams.get("metode_nama") ?? "QRIS").trim();
    const day = params.searchParams.get("start_date") ?? ymdDaysAgo(0);
    const prefix = isBranch2 ? "TRX/MGD/2612" : "TRX/KMG/2612";
    const isTopUp = metode === "Top Up Deposit" || params.searchParams.get("sumber") === "deposit";
    const rows = [
      ["Siti Rahmawati", "P", "Lunas", 145_000, 145_000, "10:25"],
      ["Andi Pratama", "L", "DP", 50_000, 98_000, "13:40"],
      ["Kartika Dewi", "P", "Pelunasan", 110_000, 210_000, "16:15"],
    ].map(([nama, gender, type, bayar, total, jam], i) => ({
      id: `inc-det-${i + 1}`,
      source_type: isTopUp ? "DEPOSIT_TOP_UP" : "ORDER_PAYMENT",
      transaction_id: isTopUp ? "" : `${prefix}${18 + i * 3}`,
      tanggal_pembayaran: `${day}T${jam}:00+07:00`,
      nominal_bayar: Math.round(Number(bayar) * mult),
      total_akhir: Math.round(Number(total) * mult),
      pelanggan_nama: nama,
      pelanggan_gender: gender,
      metode_nama: metode,
      payment_type: isTopUp ? "Top Up Deposit" : type,
      deposit_type: isTopUp ? "RUPIAH" : "",
      balance_after: isTopUp ? Math.round(Number(total) * mult) : 0,
    }));
    const total_nominal = rows.reduce((sum, row) => sum + row.nominal_bayar, 0);
    return {
      status: 200,
      body: {
        status: true,
        data: { data: rows, total: rows.length, header: { total_transaksi: rows.length, total_nominal }, page: 1, limit: 20 },
      },
    };
  }

  if (path === "finance/report-income") {
    const startParam = params.searchParams.get("start_date") ?? "";
    const endParam = params.searchParams.get("end_date") ?? "";
    const metodeParam = (params.searchParams.get("metode_pembayaran_id") ?? "").trim().toLowerCase();

    const rawDays = [
      { offset: 0, qris: 1_240_000, tunai: 960_000, transfer: 420_000, topup: 300_000, depUse: 185_000 },
      { offset: 1, qris: 1_580_000, tunai: 1_120_000, transfer: 480_000, topup: 350_000, depUse: 210_000 },
      { offset: 2, qris: 1_190_000, tunai: 890_000, transfer: 360_000, topup: 250_000, depUse: 140_000 },
      { offset: 3, qris: 1_420_000, tunai: 1_050_000, transfer: 510_000, topup: 400_000, depUse: 260_000 },
      { offset: 4, qris: 1_080_000, tunai: 840_000, transfer: 310_000, topup: 200_000, depUse: 115_000 },
      { offset: 5, qris: 1_360_000, tunai: 980_000, transfer: 390_000, topup: 300_000, depUse: 190_000 },
      { offset: 6, qris: 1_490_000, tunai: 1_140_000, transfer: 460_000, topup: 500_000, depUse: 230_000 },
    ].map((d) => {
      const tanggal = ymdDaysAgo(d.offset);
      const allBreakdown = [
        { nama: "QRIS", nominal: Math.round(d.qris * mult), info: false },
        { nama: "Tunai", nominal: Math.round(d.tunai * mult), info: false },
        { nama: "Transfer Bank", nominal: Math.round(d.transfer * mult), info: false },
        { nama: "Top Up Deposit", nominal: Math.round(d.topup * mult), info: false },
        { nama: "Pemakaian Deposit Rupiah", nominal: Math.round(d.depUse * mult), info: true },
      ];
      const breakdown = metodeParam
        ? allBreakdown.filter((b) => b.nama.toLowerCase().includes(metodeParam))
        : allBreakdown;
      const total_harian = breakdown.filter((b) => !b.info).reduce((a, b) => a + b.nominal, 0);
      return { tanggal, total_harian, breakdown };
    });

    const filteredDays = rawDays.filter((d) => {
      if (startParam && d.tanggal < startParam) return false;
      if (endParam && d.tanggal > endParam) return false;
      return true;
    });
    const list = filteredDays.length > 0 ? filteredDays : [rawDays[0]];
    const totalIncome = list.reduce((acc, d) => acc + d.total_harian, 0);

    return {
      status: 200,
      body: {
        status: true,
        data: {
          header: {
            total_income: totalIncome,
          },
          list,
          page: 1,
          limit: 90,
          total: list.length,
          total_pages: 1,
          has_more: false,
        },
      },
    };
  }

  // --- 5. Laporan Deposit (selaras deposit_report_service.go mobile) ---
  if (path === "finance/report-deposit") {
    const actParam = (params.searchParams.get("activity_type") ?? "").trim().toUpperCase();
    const typeParam = (params.searchParams.get("deposit_type") ?? "").trim().toUpperCase();

    const allEntries = [
      {
        id: "dep-demo-01",
        activity_type: "TOP_UP",
        deposit_type: "RUPIAH",
        amount: Math.round(500_000 * mult),
        paid_amount: Math.round(500_000 * mult),
        discount_amount: 0,
        balance_before: Math.round(390_000 * mult),
        balance_after: Math.round(890_000 * mult),
        customer_id: "cust-1",
        customer_name: "Kartika Dewi",
        customer_kode: "PLG-001",
        reference_id: "DEP-2612-001",
        payment_method: "QRIS",
        note: "Top Up Member VIP",
        created_by_name: "Rina Kasir",
        created_at: isoDaysAgo(0, 10),
      },
      {
        id: "dep-demo-02",
        activity_type: "USAGE",
        deposit_type: "RUPIAH",
        amount: Math.round(68_000 * mult),
        paid_amount: 0,
        discount_amount: 0,
        balance_before: Math.round(350_000 * mult),
        balance_after: Math.round(282_000 * mult),
        customer_id: "cust-2",
        customer_name: "Andi Pratama",
        customer_kode: "PLG-002",
        reference_id: isBranch2 ? "TRX/MGD/261201" : "TRX/KMG/261201",
        payment_method: "Deposit",
        note: "Pemakaian Cuci Komplit Express",
        created_by_name: "Rina Kasir",
        created_at: isoDaysAgo(0, 13),
      },
      {
        id: "dep-demo-03",
        activity_type: "TOP_UP",
        deposit_type: "KG",
        amount: 25,
        paid_amount: Math.round(175_000 * mult),
        discount_amount: 0,
        balance_before: 10,
        balance_after: 35,
        customer_id: "cust-3",
        customer_name: "Siti Rahmawati",
        customer_kode: "PLG-003",
        reference_id: "DEP-2612-002",
        payment_method: "Transfer Bank",
        note: "Top Up Paket Hemat 25 Kg",
        created_by_name: "Budi Santoso",
        created_at: isoDaysAgo(1, 11),
      },
      {
        id: "dep-demo-04",
        activity_type: "USAGE",
        deposit_type: "KG",
        amount: 6.5,
        paid_amount: 0,
        discount_amount: 0,
        balance_before: 35,
        balance_after: 28.5,
        customer_id: "cust-3",
        customer_name: "Siti Rahmawati",
        customer_kode: "PLG-003",
        reference_id: isBranch2 ? "TRX/MGD/261202" : "TRX/KMG/261202",
        payment_method: "Deposit Kg",
        note: "Cuci Lipat Reguler 6.5 Kg",
        created_by_name: "Rina Kasir",
        created_at: isoDaysAgo(1, 15),
      },
      {
        id: "dep-demo-05",
        activity_type: "TOP_UP",
        deposit_type: "RUPIAH",
        amount: Math.round(200_000 * mult),
        paid_amount: Math.round(200_000 * mult),
        discount_amount: 0,
        balance_before: 0,
        balance_after: Math.round(200_000 * mult),
        customer_id: "cust-4",
        customer_name: "Maya Putri",
        customer_kode: "PLG-004",
        reference_id: "DEP-2612-003",
        payment_method: "Tunai",
        note: "Top Up Reguler",
        created_by_name: "Rina Kasir",
        created_at: isoDaysAgo(2, 14),
      },
      {
        id: "dep-demo-06",
        activity_type: "REFUND",
        deposit_type: "RUPIAH",
        amount: Math.round(50_000 * mult),
        paid_amount: 0,
        discount_amount: 0,
        balance_before: Math.round(200_000 * mult),
        balance_after: Math.round(150_000 * mult),
        customer_id: "cust-4",
        customer_name: "Maya Putri",
        customer_kode: "PLG-004",
        reference_id: "REF-2612-001",
        payment_method: "Tunai",
        note: "Penarikan sebagian saldo deposit",
        created_by_name: "Budi Santoso",
        created_at: isoDaysAgo(2, 16),
      },
    ];

    const list = allEntries.filter((e) => {
      if (actParam && e.activity_type !== actParam) return false;
      if (typeParam && e.deposit_type !== typeParam) return false;
      return true;
    });

    const topUpRupiah = list
      .filter((e) => e.activity_type === "TOP_UP" && e.deposit_type === "RUPIAH")
      .reduce((a, b) => a + b.amount, 0);
    const topUpKg = list
      .filter((e) => e.activity_type === "TOP_UP" && e.deposit_type === "KG")
      .reduce((a, b) => a + b.amount, 0);
    const usageRupiah = list
      .filter((e) => e.activity_type === "USAGE" && e.deposit_type === "RUPIAH")
      .reduce((a, b) => a + b.amount, 0);
    const usageKg = list
      .filter((e) => e.activity_type === "USAGE" && e.deposit_type === "KG")
      .reduce((a, b) => a + b.amount, 0);
    const refundRupiah = list
      .filter((e) => e.activity_type === "REFUND" && e.deposit_type === "RUPIAH")
      .reduce((a, b) => a + b.amount, 0);
    const refundKg = list
      .filter((e) => e.activity_type === "REFUND" && e.deposit_type === "KG")
      .reduce((a, b) => a + b.amount, 0);

    return {
      status: 200,
      body: {
        status: true,
        data: {
          header: {
            total_entries: list.length,
            total_top_up: topUpRupiah,
            total_usage: usageRupiah,
            total_refund: refundRupiah,
            total_top_up_rupiah: topUpRupiah,
            total_top_up_kg: topUpKg,
            total_usage_rupiah: usageRupiah,
            total_usage_kg: usageKg,
            total_refund_rupiah: refundRupiah,
            total_refund_kg: refundKg,
            customers_active: Math.round(28 * mult),
            top_up_count: list.filter((e) => e.activity_type === "TOP_UP").length,
            usage_count: list.filter((e) => e.activity_type === "USAGE").length,
            current_rupiah: Math.round(5_840_000 * mult),
            current_kg: Number((142.5 * mult).toFixed(1)),
          },
          list,
          total: list.length,
          page: 1,
          limit: 100,
          total_pages: 1,
          has_more: false,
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

  // --- 6. Laporan Piutang (selaras GetPiutangReport Go API & mobile) ---
  if (path === "finance/report-piutang") {
    const searchParam = (params.searchParams.get("search") ?? "").trim().toLowerCase();
    const prefix = isBranch2 ? "TRX/MGD/2612" : "TRX/KMG/2612";

    const rawJatuhTempo = [
      {
        tr_id: "pt-jt-01",
        tr_invoice: `${prefix}01`,
        pelanggan: { pl_nama: "Hotel Boutique Kemang", pl_nohp: "0811-8899-0011" },
        tr_total: Math.round(2_850_000 * mult),
        dp_amount: Math.round(1_000_000 * mult),
        sisa_bayar: Math.round(1_850_000 * mult),
        tr_created: isoDaysAgo(6, 9),
        tr_estimate: isoDaysAgo(2, 17),
      },
      {
        tr_id: "pt-jt-02",
        tr_invoice: `${prefix}06`,
        pelanggan: { pl_nama: "Lina Marlina", pl_nohp: "0812-3344-5566" },
        tr_total: Math.round(148_000 * mult),
        dp_amount: Math.round(50_000 * mult),
        sisa_bayar: Math.round(98_000 * mult),
        tr_created: isoDaysAgo(5, 11),
        tr_estimate: isoDaysAgo(1, 18),
      },
      {
        tr_id: "pt-jt-03",
        tr_invoice: `${prefix}09`,
        pelanggan: { pl_nama: "Bambang Wijaya", pl_nohp: "0813-7788-9900" },
        tr_total: Math.round(220_000 * mult),
        dp_amount: 0,
        sisa_bayar: Math.round(220_000 * mult),
        tr_created: isoDaysAgo(4, 15),
        tr_estimate: isoDaysAgo(1, 12),
      },
    ];

    const rawBelumJatuhTempo = [
      {
        tr_id: "pt-bjt-01",
        tr_invoice: `${prefix}14`,
        pelanggan: { pl_nama: "Rizky Hidayat", pl_nohp: "0878-2211-8899" },
        tr_total: Math.round(125_000 * mult),
        dp_amount: Math.round(50_000 * mult),
        sisa_bayar: Math.round(75_000 * mult),
        tr_created: isoDaysAgo(1, 10),
        tr_estimate: isoDaysAgo(-1, 17),
      },
      {
        tr_id: "pt-bjt-02",
        tr_invoice: `${prefix}17`,
        pelanggan: { pl_nama: "Andi Pratama", pl_nohp: "0812-5567-2233" },
        tr_total: Math.round(68_000 * mult),
        dp_amount: 0,
        sisa_bayar: Math.round(68_000 * mult),
        tr_created: isoDaysAgo(0, 9),
        tr_estimate: isoDaysAgo(-2, 17),
      },
    ];

    const matchSearch = (item: (typeof rawJatuhTempo)[number]) =>
      !searchParam ||
      item.tr_invoice.toLowerCase().includes(searchParam) ||
      item.pelanggan.pl_nama.toLowerCase().includes(searchParam) ||
      item.pelanggan.pl_nohp.toLowerCase().includes(searchParam);

    const jatuhTempo = rawJatuhTempo.filter(matchSearch);
    const belumJatuhTempo = rawBelumJatuhTempo.filter(matchSearch);

    const totalJt = jatuhTempo.reduce((a, b) => a + b.sisa_bayar, 0);
    const totalBjt = belumJatuhTempo.reduce((a, b) => a + b.sisa_bayar, 0);

    return {
      status: 200,
      body: {
        status: true,
        data: {
          summary: {
            total_jatuh_tempo: totalJt,
            count_jatuh_tempo: jatuhTempo.length,
            total_belum_jatuh_tempo: totalBjt,
            count_belum_jatuh_tempo: belumJatuhTempo.length,
          },
          jatuh_tempo: jatuhTempo,
          belum_jatuh_tempo: belumJatuhTempo,
          page: 1,
          limit: 100,
          total: jatuhTempo.length + belumJatuhTempo.length,
          total_pages: 1,
          has_more: false,
        },
      },
    };
  }

  // --- 7 & 8. Laporan Laba & Rugi + Keuntungan (selaras Go API finance_service.go) ---
  if (path === "finance/report-profit-loss") {
    const startParam = params.searchParams.get("start_date") ?? "";
    const endParam = params.searchParams.get("end_date") ?? "";
    const todayYmd = ymdDaysAgo(0);
    // Bedakan skala saat periode sebelumnya (perbandingan KeuntunganReportClient) atau Hari Ini
    const isPrevPeriod = Boolean(endParam && endParam < ymdDaysAgo(0) && startParam && startParam === endParam);
    const isSingleDay = Boolean(startParam && endParam && startParam === endParam);
    const rangeFactor = isPrevPeriod ? 0.11 : isSingleDay && startParam === todayYmd ? 0.125 : endParam && endParam < ymdDaysAgo(6) ? 0.91 : 1;
    const m = mult * rangeFactor;

    const totalOmset = Math.round(28_450_000 * m);
    const pendapatan = Math.round(25_920_000 * m);
    const pengeluaran = Math.round(8_960_000 * m);
    const topUpDeposit = Math.round(3_120_000 * m);
    const refund = Math.round(380_000 * m);
    const labaRugi = pendapatan - pengeluaran;
    const totalTransaksi = Math.max(1, Math.round(318 * m));

    const allDaily = [
      { date: ymdDaysAgo(6), income: Math.round(3_120_000 * mult), expense: Math.round(1_180_000 * mult) },
      { date: ymdDaysAgo(5), income: Math.round(2_890_000 * mult), expense: Math.round(920_000 * mult) },
      { date: ymdDaysAgo(4), income: Math.round(2_480_000 * mult), expense: Math.round(1_050_000 * mult) },
      { date: ymdDaysAgo(3), income: Math.round(3_150_000 * mult), expense: Math.round(890_000 * mult) },
      { date: ymdDaysAgo(2), income: Math.round(2_740_000 * mult), expense: Math.round(810_000 * mult) },
      { date: ymdDaysAgo(1), income: Math.round(3_510_000 * mult), expense: Math.round(960_000 * mult) },
      { date: ymdDaysAgo(0), income: Math.round(2_920_000 * mult), expense: Math.round(830_000 * mult) },
    ].map((d) => ({
      date: d.date,
      tanggal: d.date,
      income: d.income,
      pemasukan: d.income,
      expense: d.expense,
      pengeluaran: d.expense,
      laba_rugi: d.income - d.expense,
    }));

    const scopedDaily = allDaily.filter((d) => {
      if (startParam && d.date < startParam) return false;
      if (endParam && d.date > endParam) return false;
      return true;
    });
    const detailPendapatan = scopedDaily.length > 0 ? scopedDaily : [allDaily[allDaily.length - 1]];

    const detailPengeluaran = [
      { id: "cat-1", nama: "Gaji & Bonus Karyawan", nominal: Math.round(4_600_000 * m), total: Math.round(4_600_000 * m) },
      { id: "cat-2", nama: "Bahan Baku & Chemical", nominal: Math.round(2_050_000 * m), total: Math.round(2_050_000 * m) },
      { id: "cat-3", nama: "Utilitas (Listrik, Air, Gas)", nominal: Math.round(1_710_000 * m), total: Math.round(1_710_000 * m) },
      { id: "cat-4", nama: "Perawatan Mesin", nominal: Math.round(600_000 * m), total: Math.round(600_000 * m) },
    ];

    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_pendapatan: pendapatan,
          total_pengeluaran: pengeluaran,
          beban_operasional: pengeluaran,
          laba_bersih: labaRugi,
          margin_persen: pendapatan > 0 ? Number(((labaRugi / pendapatan) * 100).toFixed(1)) : 0,
          summary: {
            // Key asli Go API
            total_omset: totalOmset,
            total_income: pendapatan,
            total_expense: pengeluaran,
            total_deposit_topup: topUpDeposit,
            total_refund: refund,
            laba_rugi: labaRugi,
            total_transaksi: totalTransaksi,
            // Alias kompatibilitas
            total_pendapatan: pendapatan,
            total_pengeluaran: pengeluaran,
            beban_operasional: pengeluaran,
            laba_bersih: labaRugi,
          },
          metode_pembayaran: [
            { nama: "QRIS", nominal: Math.round(10_420_000 * m), jumlah_transaksi: Math.max(1, Math.round(142 * m)) },
            { nama: "Tunai (Cash)", nominal: Math.round(8_930_000 * m), jumlah_transaksi: Math.max(1, Math.round(119 * m)) },
            { nama: "Transfer Bank", nominal: Math.round(3_450_000 * m), jumlah_transaksi: Math.max(1, Math.round(39 * m)) },
            { nama: "Top Up Deposit", sumber: "deposit", nominal: topUpDeposit, jumlah_transaksi: Math.max(1, Math.round(17 * m)) },
          ],
          detail_pengeluaran: detailPengeluaran,
          kategori_pengeluaran: detailPengeluaran,
          detail_pendapatan: detailPendapatan,
          harian: detailPendapatan,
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
    const day = params.searchParams.get("end_date") ?? ymdDaysAgo(0);
    const rows = [
      { id: "exp-det-1", judul: "Pembayaran rutin", total: Math.round(420_000 * mult), jam: "09:15" },
      { id: "exp-det-2", judul: "Pembelian tambahan", total: Math.round(155_000 * mult), jam: "14:30" },
    ].map(({ jam, ...row }) => ({ ...row, tanggal: `${day}T${jam}:00+07:00`, user_update_nama: "Budi Santoso" }));
    const total_nominal = rows.reduce((sum, row) => sum + row.total, 0);
    return {
      status: 200,
      body: {
        status: true,
        data: {
          akumulasi_harian: [],
          detail_pengeluaran: { data: rows, total: rows.length, header: { total_transaksi: rows.length, total_nominal } },
        },
      },
    };
  }

  // --- 9. Semua Transaksi (selaras report_service.go) ---
  if (path === "report/transactions/summary") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          belum_diambil: isBranch2 ? 5 : 8,
          sudah_diambil: isBranch2 ? 19 : 27,
          selesai: isBranch2 ? 24 : 35,
        },
      },
    };
  }

  if (path === "report/transactions") {
    const statusOrderParam = (params.searchParams.get("status_order") ?? params.searchParams.get("status") ?? "").trim().toLowerCase();
    const statusPayParam = (params.searchParams.get("status_pembayaran") ?? "").trim().toLowerCase();
    const customerIdParam = (params.searchParams.get("customer_id") ?? "").trim();
    const q = (params.searchParams.get("search") ?? "").trim().toLowerCase();
    const prefix = isBranch2 ? "TRX/MGD/2612" : "TRX/KMG/2612";

    const allTrx = [
      {
        id: `${prefix}01`,
        status_order: "Diterima",
        status_pembayaran: "Belum Lunas",
        dp_amount: 0,
        total_akhir: Math.round(68_000 * mult),
        metode_pembayaran: "",
        kasir_name: "Rina Lestari",
        created_at: isoDaysAgo(0, 9),
        tr_estimate: isoDaysAgo(-1, 17),
        pelanggan_id: "cust-5",
        pelanggan: { id: "cust-5", nama: "Andi Pratama", no_hp: "0812-5567-2233", jenis_kelamin: "Laki-laki" },
      },
      {
        id: `${prefix}02`,
        status_order: "Selesai",
        status_pembayaran: "Lunas",
        dp_amount: Math.round(145_000 * mult),
        total_akhir: Math.round(145_000 * mult),
        metode_pembayaran: "QRIS",
        kasir_name: "Rina Lestari",
        created_at: isoDaysAgo(0, 11),
        tr_estimate: isoDaysAgo(0, 17),
        pelanggan_id: "cust-1",
        pelanggan: { id: "cust-1", nama: "Kartika Dewi", no_hp: "0813-4421-9001", jenis_kelamin: "Perempuan" },
      },
      {
        id: `${prefix}03`,
        status_order: "Diproses",
        status_pembayaran: "DP",
        dp_amount: Math.round(50_000 * mult),
        total_akhir: Math.round(125_000 * mult),
        metode_pembayaran: "Transfer Bank",
        kasir_name: "Ahmad Fauzi",
        created_at: isoDaysAgo(1, 10),
        tr_estimate: isoDaysAgo(-1, 16),
        pelanggan_id: "cust-2",
        pelanggan: { id: "cust-2", nama: "Siti Rahmawati", no_hp: "0812-3310-8821", jenis_kelamin: "Perempuan" },
      },
      {
        id: `${prefix}04`,
        status_order: "Siap Diambil",
        status_pembayaran: "Lunas",
        dp_amount: Math.round(92_000 * mult),
        total_akhir: Math.round(92_000 * mult),
        metode_pembayaran: "Deposit Rupiah",
        kasir_name: "Rina Lestari",
        created_at: isoDaysAgo(1, 14),
        tr_estimate: isoDaysAgo(0, 16),
        pelanggan_id: "cust-3",
        pelanggan: { id: "cust-3", nama: "Arief Wicaksono", no_hp: "0857-9912-4410", jenis_kelamin: "Laki-laki" },
      },
      {
        id: `${prefix}05`,
        status_order: "Selesai",
        status_pembayaran: "Lunas",
        dp_amount: Math.round(210_000 * mult),
        total_akhir: Math.round(210_000 * mult),
        metode_pembayaran: "Tunai",
        kasir_name: "Rina Lestari",
        created_at: isoDaysAgo(2, 13),
        tr_estimate: isoDaysAgo(1, 17),
        pelanggan_id: "cust-1",
        pelanggan: { id: "cust-1", nama: "Kartika Dewi", no_hp: "0813-4421-9001", jenis_kelamin: "Perempuan" },
      },
      {
        id: `${prefix}06`,
        status_order: "Selesai",
        status_pembayaran: "Lunas",
        dp_amount: Math.round(115_000 * mult),
        total_akhir: Math.round(115_000 * mult),
        metode_pembayaran: "QRIS",
        kasir_name: "Ahmad Fauzi",
        created_at: isoDaysAgo(3, 15),
        tr_estimate: isoDaysAgo(2, 17),
        pelanggan_id: "cust-4",
        pelanggan: { id: "cust-4", nama: "Dimas Saputra", no_hp: "0811-7723-1120", jenis_kelamin: "Laki-laki" },
      },
      {
        id: `${prefix}07`,
        status_order: "Batal",
        status_pembayaran: "Belum Lunas",
        dp_amount: 0,
        total_akhir: Math.round(75_000 * mult),
        metode_pembayaran: "",
        kasir_name: "Rina Lestari",
        created_at: isoDaysAgo(4, 16),
        tr_estimate: isoDaysAgo(3, 16),
        pelanggan_id: "cust-6",
        pelanggan: { id: "cust-6", nama: "Maya Putri", no_hp: "0819-4433-2211", jenis_kelamin: "Perempuan" },
      },
    ];

    const filtered = allTrx.filter((t) => {
      if (statusOrderParam && t.status_order.toLowerCase() !== statusOrderParam) return false;
      if (statusPayParam && t.status_pembayaran.toLowerCase() !== statusPayParam) return false;
      if (customerIdParam && t.pelanggan_id !== customerIdParam) return false;
      if (
        q &&
        !`${t.id} ${t.pelanggan.nama} ${t.pelanggan.no_hp}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const totalPendapatan = filtered
      .filter((t) => t.status_order !== "Batal")
      .reduce((a, b) => a + b.total_akhir, 0);

    return {
      status: 200,
      body: {
        status: true,
        data: {
          header: {
            total_transaksi: filtered.length,
            total_pendapatan: totalPendapatan,
            trend: "+12%",
          },
          data: filtered,
          total: filtered.length,
          page: 1,
          limit: 100,
        },
      },
    };
  }

  // --- 10. Ringkasan Layanan (selaras ServiceReportResponse Go API) ---
  if (path === "report/services") {
    const statusMode = (params.searchParams.get("status_order") ?? "include").toLowerCase();
    const scale = statusMode === "batal" ? 0.06 : statusMode === "exclude" ? 0.94 : 1;
    const m = mult * scale;

    const list = [
      {
        id: "svc-1",
        nama_layanan: "Cuci Komplit Reguler",
        nama_kategori: "Kiloan",
        total_pesanan: Math.max(1, Math.round(148 * m)),
        qty: Math.max(1, Math.round(520 * m)),
        satuan: "Kg",
        total_harga: Math.round(11_440_000 * m),
      },
      {
        id: "svc-2",
        nama_layanan: "Cuci Komplit Express 6 Jam",
        nama_kategori: "Kiloan",
        total_pesanan: Math.max(1, Math.round(74 * m)),
        qty: Math.max(1, Math.round(215 * m)),
        satuan: "Kg",
        total_harga: Math.round(7_525_000 * m),
      },
      {
        id: "svc-3",
        nama_layanan: "Bed Cover & Selimut",
        nama_kategori: "Satuan",
        total_pesanan: Math.max(1, Math.round(41 * m)),
        qty: Math.max(1, Math.round(52 * m)),
        satuan: "Pcs",
        total_harga: Math.round(3_900_000 * m),
      },
      {
        id: "svc-4",
        nama_layanan: "Dry Clean Jas / Kebaya",
        nama_kategori: "Satuan",
        total_pesanan: Math.max(1, Math.round(26 * m)),
        qty: Math.max(1, Math.round(31 * m)),
        satuan: "Pcs",
        total_harga: Math.round(2_790_000 * m),
      },
      {
        id: "svc-5",
        nama_layanan: "Cuci Karpet Tebal",
        nama_kategori: "Karpet",
        total_pesanan: Math.max(1, Math.round(19 * m)),
        qty: Math.max(1, Math.round(28 * m)),
        satuan: "m²",
        total_harga: Math.round(1_680_000 * m),
      },
      {
        id: "svc-6",
        nama_layanan: "Self Service Koin",
        nama_kategori: "Koin",
        total_pesanan: Math.max(1, Math.round(10 * m)),
        qty: Math.max(1, Math.round(32 * m)),
        satuan: "Koin",
        total_harga: Math.round(1_115_000 * m),
      },
    ];

    const totalPesanan = list.reduce((a, b) => a + b.total_pesanan, 0);
    const totalHarga = list.reduce((a, b) => a + b.total_harga, 0);
    const totalQty = {
      kg: list.filter((x) => x.satuan === "Kg").reduce((a, b) => a + b.qty, 0),
      pcs: list.filter((x) => x.satuan === "Pcs").reduce((a, b) => a + b.qty, 0),
      m: list.filter((x) => x.satuan === "m²").reduce((a, b) => a + b.qty, 0),
      koin: list.filter((x) => x.satuan === "Koin").reduce((a, b) => a + b.qty, 0),
    };

    return {
      status: 200,
      body: {
        status: true,
        data: {
          header: {
            total_layanan: list.length,
            total_pesanan: totalPesanan,
            total_quantity: totalQty,
            total_harga: totalHarga,
          },
          list,
          page: 1,
          limit: 100,
          total: list.length,
          total_pages: 1,
          has_more: false,
        },
      },
    };
  }

  // --- 11 & 12. Laporan Pelanggan & Loyalitas (selaras report_customer_service.go) ---
  if (path === "report-customer/coverage") {
    const sudah = [
      { pelanggan_id: "cust-1", nama: "Kartika Dewi", no_hp: "0813-4421-9001", kode: "PLG-001", jumlah_nota: 14, total_nilai: Math.round(1_840_000 * mult), last_periode: ymdDaysAgo(0), last_transaksi: ymdDaysAgo(0) },
      { pelanggan_id: "cust-2", nama: "Siti Rahmawati", no_hp: "0812-3310-8821", kode: "PLG-002", jumlah_nota: 11, total_nilai: Math.round(1_420_000 * mult), last_periode: ymdDaysAgo(1), last_transaksi: ymdDaysAgo(1) },
      { pelanggan_id: "cust-3", nama: "Arief Wicaksono", no_hp: "0857-9912-4410", kode: "PLG-003", jumlah_nota: 9, total_nilai: Math.round(1_195_000 * mult), last_periode: ymdDaysAgo(1), last_transaksi: ymdDaysAgo(1) },
      { pelanggan_id: "cust-4", nama: "Dimas Saputra", no_hp: "0811-7723-1120", kode: "PLG-004", jumlah_nota: 8, total_nilai: Math.round(980_000 * mult), last_periode: ymdDaysAgo(3), last_transaksi: ymdDaysAgo(3) },
      { pelanggan_id: "cust-5", nama: "Andi Pratama", no_hp: "0812-5567-2233", kode: "PLG-005", jumlah_nota: 7, total_nilai: Math.round(845_000 * mult), last_periode: ymdDaysAgo(0), last_transaksi: ymdDaysAgo(0) },
    ];
    const belum = [
      { pelanggan_id: "cust-7", nama: "Dian Sastro", no_hp: "0812-9090-1122", kode: "PLG-007", jumlah_nota: 0, total_nilai: 0, last_periode: null, last_transaksi: ymdDaysAgo(38) },
      { pelanggan_id: "cust-8", nama: "Rama Wijaya", no_hp: "0813-8181-4455", kode: "PLG-008", jumlah_nota: 0, total_nilai: 0, last_periode: null, last_transaksi: ymdDaysAgo(45) },
      { pelanggan_id: "cust-9", nama: "Novianti Putri", no_hp: "0856-7171-6677", kode: "PLG-009", jumlah_nota: 0, total_nilai: 0, last_periode: null, last_transaksi: null },
    ];
    return {
      status: 200,
      body: {
        status: true,
        data: {
          start_date: params.searchParams.get("start_date") ?? ymdDaysAgo(30),
          end_date: params.searchParams.get("end_date") ?? ymdDaysAgo(0),
          total_pelanggan: sudah.length + belum.length,
          sudah_count: sudah.length,
          belum_count: belum.length,
          total_nota: sudah.reduce((a, b) => a + b.jumlah_nota, 0),
          total_nilai: sudah.reduce((a, b) => a + b.total_nilai, 0),
          sudah,
          belum,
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
          total_pelanggan: Math.round(12 * mult),
          total_pria: Math.round(5 * mult),
          total_wanita: Math.round(7 * mult),
          total_transacting_customers: Math.round(5 * mult),
          transacting_pria: Math.round(3 * mult),
          transacting_wanita: Math.round(2 * mult),
          total_order: Math.round(49 * mult),
          total_nominal: Math.round(6_280_000 * mult),
          new_customers: [
            { tanggal: ymdDaysAgo(1), nama: "Novianti Putri", no_hp: "0856-7171-6677", jenis_kelamin: "Perempuan" },
            { tanggal: ymdDaysAgo(3), nama: "Bayu Setiawan", no_hp: "0812-6677-8899", jenis_kelamin: "Laki-laki" },
            { tanggal: ymdDaysAgo(5), nama: "Maya Putri", no_hp: "0819-4433-2211", jenis_kelamin: "Perempuan" },
          ],
          detail_table: [
            { tanggal: ymdDaysAgo(5), perempuan: 1, laki_laki: 0, total: 1 },
            { tanggal: ymdDaysAgo(3), perempuan: 0, laki_laki: 1, total: 1 },
            { tanggal: ymdDaysAgo(1), perempuan: 1, laki_laki: 0, total: 1 },
          ],
          chart_data: [
            { date: ymdDaysAgo(5), value: 1 },
            { date: ymdDaysAgo(3), value: 1 },
            { date: ymdDaysAgo(1), value: 1 },
          ],
          transactions: [],
        },
      },
    };
  }

  if (path === "report-customer/top") {
    const genderParam = (params.searchParams.get("jenis_kelamin") ?? "").trim().toLowerCase();
    const allTop = [
      { pl_id: "cust-1", pl_nama: "Kartika Dewi", pl_nohp: "0813-4421-9001", pl_jenis_kelamin: "Perempuan", total_order: 14, total_nominal: Math.round(1_840_000 * mult) },
      { pl_id: "cust-2", pl_nama: "Siti Rahmawati", pl_nohp: "0812-3310-8821", pl_jenis_kelamin: "Perempuan", total_order: 11, total_nominal: Math.round(1_420_000 * mult) },
      { pl_id: "cust-3", pl_nama: "Arief Wicaksono", pl_nohp: "0857-9912-4410", pl_jenis_kelamin: "Laki-laki", total_order: 9, total_nominal: Math.round(1_195_000 * mult) },
      { pl_id: "cust-4", pl_nama: "Dimas Saputra", pl_nohp: "0811-7723-1120", pl_jenis_kelamin: "Laki-laki", total_order: 8, total_nominal: Math.round(980_000 * mult) },
      { pl_id: "cust-5", pl_nama: "Andi Pratama", pl_nohp: "0812-5567-2233", pl_jenis_kelamin: "Laki-laki", total_order: 7, total_nominal: Math.round(845_000 * mult) },
      { pl_id: "cust-6", pl_nama: "Maya Putri", pl_nohp: "0819-4433-2211", pl_jenis_kelamin: "Perempuan", total_order: 5, total_nominal: Math.round(610_000 * mult) },
    ];

    const filtered = allTop.filter((c) => {
      if (!genderParam) return true;
      const g = c.pl_jenis_kelamin.toLowerCase();
      if (genderParam === "l" || genderParam.includes("laki") || genderParam.includes("pria")) {
        return g.includes("laki");
      }
      if (genderParam === "p" || genderParam.includes("perempuan") || genderParam.includes("wanita")) {
        return g.includes("perempuan");
      }
      return true;
    });

    const podium = filtered.slice(0, 3);
    const others = filtered.slice(3);
    return {
      status: 200,
      body: {
        status: true,
        data: {
          podium,
          others,
          summary: {
            total_customers: filtered.length,
            total_order: filtered.reduce((a, b) => a + b.total_order, 0),
            total_nominal: filtered.reduce((a, b) => a + b.total_nominal, 0),
          },
          page: 1,
          limit: 100,
          total: filtered.length,
          total_pages: 1,
          has_more: false,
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
          { id: "cust-1", kode: "PLG-001", nama: "Kartika Dewi", no_hp: "0813-4421-9001", alamat: "Kemang Timur No. 12", jenis_kelamin: "Perempuan", status: 1, created_at: isoDaysAgo(90) },
          { id: "cust-2", kode: "PLG-002", nama: "Siti Rahmawati", no_hp: "0812-3310-8821", alamat: "Jl. Bangka Raya No. 7", jenis_kelamin: "Perempuan", status: 1, created_at: isoDaysAgo(75) },
          { id: "cust-3", kode: "PLG-003", nama: "Arief Wicaksono", no_hp: "0857-9912-4410", alamat: "Jl. Kemang Raya No. 5", jenis_kelamin: "Laki-laki", status: 1, created_at: isoDaysAgo(60) },
          { id: "cust-4", kode: "PLG-004", nama: "Dimas Saputra", no_hp: "0811-7723-1120", alamat: "Jl. Ampera Raya No. 18", jenis_kelamin: "Laki-laki", status: 1, created_at: isoDaysAgo(55) },
          { id: "cust-5", kode: "PLG-005", nama: "Andi Pratama", no_hp: "0812-5567-2233", alamat: "Apartemen Kemang Village Tower A", jenis_kelamin: "Laki-laki", status: 1, created_at: isoDaysAgo(42) },
          { id: "cust-6", kode: "PLG-006", nama: "Maya Putri", no_hp: "0819-4433-2211", alamat: "Pejaten Barat No. 19", jenis_kelamin: "Perempuan", status: 1, created_at: isoDaysAgo(10) },
          { id: "cust-7", kode: "PLG-007", nama: "Dian Sastro", no_hp: "0812-9090-1122", alamat: "Jl. Benda No. 3", jenis_kelamin: "Perempuan", status: 1, created_at: isoDaysAgo(80) },
          { id: "cust-8", kode: "PLG-008", nama: "Rama Wijaya", no_hp: "0813-8181-4455", alamat: "Jl. Cilandak Tengah No. 9", jenis_kelamin: "Laki-laki", status: 1, created_at: isoDaysAgo(70) },
          { id: "cust-9", kode: "PLG-009", nama: "Novianti Putri", no_hp: "0856-7171-6677", alamat: "Jl. Pejaten Raya No. 22", jenis_kelamin: "Perempuan", status: 1, created_at: isoDaysAgo(1) },
          { id: "cust-10", kode: "PLG-010", nama: "Rizky Hidayat", no_hp: "0878-2211-8899", alamat: "Jl. Ampera Raya No. 31", jenis_kelamin: "Laki-laki", status: 1, created_at: isoDaysAgo(21) },
        ],
      },
    };
  }

  if (path.startsWith("pelanggan/") && path.endsWith("/ringkasan")) {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          total_transaksi: 14,
          total_nominal: Math.round(1_840_000 * mult),
        },
      },
    };
  }

  if (path.startsWith("pelanggan/") && path.endsWith("/deposit")) {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          balance_rupiah: Math.round(520_000 * mult),
          balance_kg: 12.5,
        },
      },
    };
  }

  // --- Operasional Outlet (selaras model Go API asli) ---
  if (path === "expenses") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { id: "exp-1", judul: "Deterjen Cair 20L", keterangan: "Pembelian 3 jerigen untuk stok mingguan", kategori_nama: "Bahan Baku & Chemical", metode_bayar: "Transfer Bank", kuantitas: 3, satuan: "Jerigen", total: 780_000, tanggal: isoDaysAgo(1), user_update_nama: "Budi Santoso" },
          { id: "exp-2", judul: "Tagihan Listrik PLN", keterangan: "Listrik operasional outlet bulan ini", kategori_nama: "Utilitas (Listrik, Air, Gas)", metode_bayar: "Transfer Bank", kuantitas: 1, satuan: "Bulan", total: 1_240_000, tanggal: isoDaysAgo(3), user_update_nama: "Budi Santoso" },
          { id: "exp-3", judul: "Isi Ulang Gas LPG 12 Kg", keterangan: "4 tabung untuk mesin pengering", kategori_nama: "Utilitas (Listrik, Air, Gas)", metode_bayar: "Tunai", kuantitas: 4, satuan: "Tabung", total: 840_000, tanggal: isoDaysAgo(4), user_update_nama: "Rina Lestari" },
          { id: "exp-4", judul: "Parfum Laundry Sakura", keterangan: "Stok pewangi 10L", kategori_nama: "Bahan Baku & Chemical", metode_bayar: "QRIS", kuantitas: 10, satuan: "Liter", total: 520_000, tanggal: isoDaysAgo(6), user_update_nama: "Rina Lestari" },
          { id: "exp-5", judul: "Servis Mesin Pengering #2", keterangan: "Ganti belt dan pembersihan burner", kategori_nama: "Perawatan Mesin", metode_bayar: "Tunai", kuantitas: 1, satuan: "Jasa", total: 350_000, tanggal: isoDaysAgo(9), user_update_nama: "Dedi Kurniawan" },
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
          { id: "kexp-1", nama: "Bahan Baku & Chemical", status: 1 },
          { id: "kexp-2", nama: "Utilitas (Listrik, Air, Gas)", status: 1 },
          { id: "kexp-3", nama: "Gaji & Bonus Karyawan", status: 1 },
          { id: "kexp-4", nama: "Perawatan Mesin", status: 1 },
          { id: "kexp-5", nama: "Promosi & Kemasan", status: 1 },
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
          {
            id: "ly-kiloan",
            nama: "Kiloan",
            proses: "Cuci · Kering · Setrika · Lipat",
            products: [
              { id: "jp-1", nama: "Cuci Komplit Reguler", harga: 8_000, satuan: "Kg", durasi: 2, durasi_satuan: "Hari", minimal_order: 3 },
              { id: "jp-2", nama: "Cuci Komplit Express 6 Jam", harga: 15_000, satuan: "Kg", durasi: 6, durasi_satuan: "Jam", minimal_order: 2 },
              { id: "jp-3", nama: "Cuci Kering Lipat", harga: 6_500, satuan: "Kg", durasi: 1, durasi_satuan: "Hari", minimal_order: 3 },
              { id: "jp-4", nama: "Setrika Uap Saja", harga: 5_500, satuan: "Kg", durasi: 1, durasi_satuan: "Hari", minimal_order: 2 },
            ],
          },
          {
            id: "ly-satuan",
            nama: "Satuan",
            proses: "Cuci Khusus · Dry Clean",
            products: [
              { id: "jp-5", nama: "Bed Cover King", harga: 45_000, satuan: "Pcs", durasi: 2, durasi_satuan: "Hari", minimal_order: 1 },
              { id: "jp-6", nama: "Dry Clean Jas / Kebaya", harga: 35_000, satuan: "Pcs", durasi: 2, durasi_satuan: "Hari", minimal_order: 1 },
              { id: "jp-7", nama: "Cuci Sepatu Premium", harga: 55_000, satuan: "Pasang", durasi: 2, durasi_satuan: "Hari", minimal_order: 1 },
            ],
          },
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
          { id: "it-1", nama: "Jas / Blazer", status: 1 },
          { id: "it-2", nama: "Gaun / Kebaya", status: 1 },
          { id: "it-3", nama: "Selimut Tebal", status: 1 },
          { id: "it-4", nama: "Boneka Sedang", status: 1 },
          { id: "it-5", nama: "Karpet 2x3 Meter", status: 1 },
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
          { ID: "pf-1", Nama: "Sakura Bloom", Status: 1 },
          { ID: "pf-2", Nama: "Ocean Fresh", Status: 1 },
          { ID: "pf-3", Nama: "Downy Passion", Status: 1 },
          { ID: "pf-4", Nama: "Snappy Luxury", Status: 1 },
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
          { id: "dis-1", nama: "Promo Member Baru 15%", tipe: "Persen", nilai: 15, jadwal_tipe: "rentang_tanggal", tanggal_mulai: ymdDaysAgo(10), tanggal_akhir: ymdDaysAgo(-20), status: 1 },
          { id: "dis-2", nama: "Potongan Cuci > 10 Kg", tipe: "Nominal", nilai: 10_000, jadwal_tipe: "rentang_tanggal", tanggal_mulai: ymdDaysAgo(30), tanggal_akhir: ymdDaysAgo(-30), status: 1 },
          { id: "dis-3", nama: "Diskon Jumat Berkah", tipe: "Persen", nilai: 10, jadwal_tipe: "hari_berulang", hari: "5", status: 1 },
          { id: "dis-4", nama: "Promo Gajian", tipe: "Persen", nilai: 12.5, jadwal_tipe: "rentang_tanggal", tanggal_mulai: ymdDaysAgo(-20), tanggal_akhir: ymdDaysAgo(-30), status: 1 },
          { id: "dis-5", nama: "Diskon Karyawan", tipe: "Nominal", nilai: 5_000, jadwal_tipe: "rentang_tanggal", tanggal_mulai: ymdDaysAgo(60), tanggal_akhir: ymdDaysAgo(-60), status: 0 },
          { id: "dis-6", nama: "Promo Akhir Tahun", tipe: "Persen", nilai: 20, jadwal_tipe: "rentang_tanggal", tanggal_mulai: ymdDaysAgo(25), tanggal_akhir: ymdDaysAgo(2), status: 1 },
        ],
      },
    };
  }

  if (path === "payment-methods") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { Nama: "Transfer Bank", NamaBank: "Mandiri" },
          { Nama: "Tunai" },
          { Nama: "QRIS" },
        ],
      },
    };
  }

  if (path === "inventory/items/archived") {
    return {
      status: 200,
      body: {
        status: true,
        data: [{ id: "inv-9", name: "Pewangi Vanilla (lama)", category_name: "Parfum", stock: 2, unit: "Liter", minimum_stock: 0 }],
      },
    };
  }

  if (path === "inventory/analytics") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          summary: { total: 24, incoming: 7, outgoing: 15, adjustments: 2, purchase_total: 1_850_000 },
          inventory_value: 3_420_000,
          top_items: [
            { item_id: "inv-1", item_name: "Deterjen Liquid Low Foam", item_status: 1, category_name: "Chemical", unit: "Liter", outgoing_count: 8, outgoing_quantity: 26 },
            { item_id: "inv-3", item_name: "Plastik Packing 40x60", item_status: 1, category_name: "Kemasan", unit: "Pcs", outgoing_count: 5, outgoing_quantity: 180 },
          ],
          category_units: [
            { category_name: "Chemical", unit: "Liter", activity_count: 12, incoming_count: 3, outgoing_count: 8, adjustment_count: 1, incoming_quantity: 40, outgoing_quantity: 26 },
            { category_name: "Kemasan", unit: "Pcs", activity_count: 7, incoming_count: 2, outgoing_count: 5, adjustment_count: 0, incoming_quantity: 300, outgoing_quantity: 180 },
          ],
        },
      },
    };
  }

  if (path === "inventory/stock-adjustments") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { reference: "OPN-2612-001", default_reason: "Stok opname bulanan", inspected_count: 5, adjusted_count: 1, actor_name: "Budi Santoso", created_at: isoDaysAgo(3), items: [{ item_id: "inv-5", item_name: "Stain Remover Kerah & Noda", item_unit: "Botol", stock_before: 7, stock_after: 6 }] },
        ],
      },
    };
  }

  if (path === "inventory/units") {
    return {
      status: 200,
      body: { status: true, data: [{ id: "iu-1", name: "Liter" }, { id: "iu-2", name: "Pcs" }, { id: "iu-3", name: "Botol" }] },
    };
  }

  if (path === "inventory/items") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { id: "inv-1", name: "Deterjen Liquid Low Foam", category_name: "Chemical", stock: 42, unit: "Liter", minimum_stock: 15, supplier: "PT Bersih Jaya", updated_at: new Date().toISOString(), pic_name: "Rina Lestari" },
          { id: "inv-2", name: "Pelembut & Pewangi Sakura", category_name: "Parfum", stock: 18, unit: "Liter", minimum_stock: 10, supplier: "CV Aroma Mandiri", updated_at: new Date().toISOString(), pic_name: "Rina Lestari" },
          { id: "inv-3", name: "Plastik Packing 40x60", category_name: "Kemasan", stock: 240, unit: "Pcs", minimum_stock: 100, supplier: "Toko Plastik Jaya", updated_at: new Date().toISOString(), pic_name: "Ahmad Fauzi" },
          { id: "inv-4", name: "Hanger Kawat Premium", category_name: "Perlengkapan", stock: 85, unit: "Pcs", minimum_stock: 50, supplier: "Toko Plastik Jaya", updated_at: new Date().toISOString(), pic_name: "Ahmad Fauzi" },
          { id: "inv-5", name: "Stain Remover Kerah & Noda", category_name: "Chemical", stock: 4, unit: "Botol", minimum_stock: 5, supplier: "PT Bersih Jaya", updated_at: new Date().toISOString(), pic_name: "Dedi Kurniawan" },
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
          { id: "mov-1", item_name: "Deterjen Liquid Low Foam", type: "IN", quantity: 20, stock_before: 22, stock_after: 42, note: "Restock dari supplier", actor_name: "Budi Santoso", created_at: isoDaysAgo(1) },
          { id: "mov-2", item_name: "Stain Remover Kerah & Noda", type: "OUT", quantity: -2, stock_before: 6, stock_after: 4, note: "Pemakaian harian produksi", actor_name: "Dedi Kurniawan", created_at: isoDaysAgo(0) },
          { id: "mov-3", item_name: "Plastik Packing 40x60", type: "OUT", quantity: -45, stock_before: 285, stock_after: 240, note: "Packing nota selesai", actor_name: "Rina Lestari", created_at: isoDaysAgo(0) },
        ],
      },
    };
  }

  if (path === "inventory/categories") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { id: "ic-1", name: "Chemical" },
          { id: "ic-2", name: "Parfum" },
          { id: "ic-3", name: "Kemasan" },
          { id: "ic-4", name: "Perlengkapan" },
        ],
      },
    };
  }

  if (path === "employees") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { id: "pg-1", nama: "Rina Lestari", email: "kasir.demo@piposmart.local", nohp: "0812-8800-2202", type: "base", status: 1, all_outlet_access: false, role: { id: "RL-KASIR", nama: "Kasir" } },
          { id: "pg-2", nama: "Ahmad Fauzi", email: "admin.demo@piposmart.local", nohp: "0812-8800-2203", type: "base", status: 1, all_outlet_access: true, role: { id: "RL-ADMIN", nama: "Admin Outlet" } },
          { id: "pg-3", nama: "Dedi Kurniawan", email: "produksi.demo@piposmart.local", nohp: "0812-8800-2204", type: "addon", active_until: isoDaysAgo(-45), status: 1, all_outlet_access: false, role: { id: "RL-PROD", nama: "Operator Produksi" } },
        ],
      },
    };
  }

  if (path === "roles") {
    if (method === "POST") {
      if (parsed.preset !== "owner") {
        return { status: 403, body: { status: false, message: "Hanya Owner yang dapat membuat role." } };
      }
      const nama = typeof params.body?.nama === "string" ? params.body.nama.trim().toUpperCase() : "";
      const permission =
        params.body?.permission && typeof params.body.permission === "object"
          ? (params.body.permission as Record<string, string[]>)
          : {};
      if (!nama) {
        return { status: 400, body: { status: false, message: "Nama role wajib diisi." } };
      }
      const created: DemoRoleRecord = {
        id: `RL-${Date.now().toString(36).toUpperCase()}`,
        nama,
        permission,
      };
      demoRolesStore.push(created);
      return {
        status: 201,
        body: { status: true, message: "Role berhasil dibuat (Demo)", data: created },
      };
    }
    return {
      status: 200,
      body: {
        status: true,
        data: demoRolesStore,
      },
    };
  }

  if (path.startsWith("roles/")) {
    const roleId = decodeURIComponent(path.slice("roles/".length));
    const idx = demoRolesStore.findIndex((r) => r.id === roleId);
    if (method === "PUT") {
      if (parsed.preset !== "owner") {
        return { status: 403, body: { status: false, message: "Hanya Owner yang dapat mengubah role." } };
      }
      if (idx === -1) {
        return { status: 404, body: { status: false, message: "Role tidak ditemukan." } };
      }
      const nama = typeof params.body?.nama === "string" ? params.body.nama.trim().toUpperCase() : demoRolesStore[idx].nama;
      const permission =
        params.body?.permission && typeof params.body.permission === "object"
          ? (params.body.permission as Record<string, string[]>)
          : demoRolesStore[idx].permission;
      demoRolesStore[idx] = { ...demoRolesStore[idx], nama, permission };
      return {
        status: 200,
        body: { status: true, message: "Role berhasil diperbarui (Demo)", data: demoRolesStore[idx] },
      };
    }
    if (method === "DELETE") {
      if (parsed.preset !== "owner") {
        return { status: 403, body: { status: false, message: "Hanya Owner yang dapat menghapus role." } };
      }
      if (idx === -1) {
        return { status: 404, body: { status: false, message: "Role tidak ditemukan." } };
      }
      demoRolesStore.splice(idx, 1);
      return {
        status: 200,
        body: { status: true, message: "Role berhasil dihapus (Demo)" },
      };
    }
  }

  // --- Berlangganan / Membership & Saldo (Demo Mode) ---
  if (path === "subscriptions/plans") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          {
            code: "BASIC",
            nama: "Basic",
            deskripsi: "Cocok untuk outlet pemula yang ingin kasir & laporan rapi.",
            features: ["DIGITAL_NOTA"],
            max_pegawai: 2,
            products: [
              { product_id: "basic_1m", plan_code: "BASIC", duration_months: 1, bonus_months: 0, price_idr: 49_000, compare_price_idr: 0, badge: "" },
              { product_id: "basic_12m", plan_code: "BASIC", duration_months: 12, bonus_months: 2, price_idr: 490_000, compare_price_idr: 588_000, badge: "BEST_SELLER" },
            ],
          },
          {
            code: "BUSINESS",
            nama: "Business",
            deskripsi: "Untuk outlet berkembang dengan stok bahan, deposit & analisa omset.",
            features: ["DIGITAL_NOTA", "REPORT_OMSET", "REPORT_DEPOSIT", "INVENTORY"],
            max_pegawai: 5,
            products: [
              { product_id: "biz_1m", plan_code: "BUSINESS", duration_months: 1, bonus_months: 0, price_idr: 99_000, compare_price_idr: 0, badge: "" },
              { product_id: "biz_6m", plan_code: "BUSINESS", duration_months: 6, bonus_months: 1, price_idr: 549_000, compare_price_idr: 594_000, badge: "RECOMMENDED" },
              { product_id: "biz_12m", plan_code: "BUSINESS", duration_months: 12, bonus_months: 2, price_idr: 990_000, compare_price_idr: 1_188_000, badge: "BEST_SELLER" },
            ],
          },
          {
            code: "PRO",
            nama: "Pro",
            deskripsi: "Semua fitur lengkap: laba rugi, piutang, absensi, payroll & loyalitas.",
            features: ["DIGITAL_NOTA", "REPORT_OMSET", "REPORT_DEPOSIT", "INVENTORY", "REPORT_DEBT", "ATTENDANCE", "PAYROLL", "KARYAWAN_PERFORMANCE", "REPORT_LOYALTY", "REPORT_SERVICE_SUMMARY", "REPORT_INCOME_DETAIL", "REPORT_PROFIT_LOSS"],
            max_pegawai: 0,
            products: [
              { product_id: "pro_1m", plan_code: "PRO", duration_months: 1, bonus_months: 0, price_idr: 149_000, compare_price_idr: 0, badge: "" },
              { product_id: "pro_12m", plan_code: "PRO", duration_months: 12, bonus_months: 2, price_idr: 1_490_000, compare_price_idr: 1_788_000, badge: "BEST_SELLER" },
            ],
          },
        ],
      },
    };
  }

  if (path === "subscriptions/status") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          access: {
            outlet_id: parsed.outletId,
            status: "ACTIVE",
            plan_code: "PRO",
            plan_nama: "Pro",
            features: ["DIGITAL_NOTA", "REPORT_OMSET", "REPORT_DEPOSIT", "INVENTORY", "REPORT_DEBT", "ATTENDANCE", "PAYROLL", "KARYAWAN_PERFORMANCE", "REPORT_LOYALTY", "REPORT_SERVICE_SUMMARY", "REPORT_INCOME_DETAIL", "REPORT_PROFIT_LOSS"],
            max_pegawai: 0,
            expires_at: isoDaysAgo(-48),
            days_left: 48,
            can_transact: true,
            had_membership: true,
            daily_tx_limit: 0,
            tx_today: 0,
          },
        },
      },
    };
  }

  if (path === "subscriptions/payment-options") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          duitku_enabled: true,
          duitku_production: false,
          manual_enabled: true,
          bank_accounts: [
            { bank: "BCA", number: "1234567890", name: "PT Piposmart Teknologi" },
            { bank: "Mandiri", number: "098765432100", name: "PT Piposmart Teknologi" },
          ],
        },
      },
    };
  }

  if (path === "subscriptions/min-duration") {
    return { status: 200, body: { status: true, data: { min_duration_months: 1 } } };
  }

  if (path === "subscriptions/orders" && method === "GET") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          orders: [
            {
              id: "PO-DEMO-TOPUP-01",
              outlet_id: parsed.outletId,
              product_id: "topup_500k",
              plan_code: "",
              duration_months: 0,
              base_amount: 500_000,
              unique_code: 127,
              bonus: 25_000,
              amount: 500_127,
              kind: "TOPUP",
              method: "MANUAL",
              status: "WAITING_REVIEW",
              expires_at: isoDaysAgo(-1),
              created_at: isoDaysAgo(0),
            },
          ],
          bank_accounts: [
            { bank: "BCA", number: "1234567890", name: "PT Piposmart Teknologi" },
          ],
        },
      },
    };
  }

  if (path === "subscriptions/orders" && method === "POST") {
    return {
      status: 200,
      body: {
        status: true,
        message: "Order pembayaran dibuat (Demo)",
        data: {
          order: {
            id: `PO-DEMO-${Date.now().toString().slice(-4)}`,
            outlet_id: parsed.outletId,
            product_id: "biz_12m",
            plan_code: "BUSINESS",
            duration_months: 12,
            base_amount: 500_000,
            unique_code: 188,
            bonus: 0,
            amount: 500_188,
            kind: "TOPUP",
            method: "MANUAL",
            status: "PENDING",
            expires_at: isoDaysAgo(-1),
            created_at: isoDaysAgo(0),
          },
          bank_accounts: [
            { bank: "BCA", number: "1234567890", name: "PT Piposmart Teknologi" },
          ],
        },
      },
    };
  }

  if (path.startsWith("subscriptions/orders/") && path.endsWith("/cancel") && method === "POST") {
    const orderId = path.split("/")[2] ?? "PO-DEMO";
    return {
      status: 200,
      body: {
        status: true,
        message: "Order dibatalkan (Demo)",
        data: {
          id: orderId,
          outlet_id: parsed.outletId,
          product_id: "biz_12m",
          plan_code: "BUSINESS",
          duration_months: 12,
          base_amount: 500_000,
          unique_code: 188,
          bonus: 0,
          amount: 500_188,
          kind: "TOPUP",
          method: "MANUAL",
          status: "CANCELLED",
        },
      },
    };
  }

  if (path.startsWith("subscriptions/orders/") && path.endsWith("/proof") && method === "POST") {
    const orderId = path.split("/")[2] ?? "PO-DEMO";
    return {
      status: 200,
      body: {
        status: true,
        message: "Bukti transfer terkirim (Demo)",
        data: {
          id: orderId,
          outlet_id: parsed.outletId,
          product_id: "biz_12m",
          plan_code: "BUSINESS",
          duration_months: 12,
          base_amount: 500_000,
          unique_code: 188,
          bonus: 0,
          amount: 500_188,
          kind: "TOPUP",
          method: "MANUAL",
          status: "WAITING_REVIEW",
        },
      },
    };
  }

  if (path.startsWith("subscriptions/orders/") && method === "GET") {
    const orderId = path.split("/")[2] ?? "PO-DEMO";
    return {
      status: 200,
      body: {
        status: true,
        data: {
          order: {
            id: orderId,
            outlet_id: parsed.outletId,
            product_id: "biz_12m",
            plan_code: "BUSINESS",
            duration_months: 12,
            base_amount: 500_000,
            unique_code: 188,
            bonus: 0,
            amount: 500_188,
            kind: "TOPUP",
            method: "MANUAL",
            status: "PENDING",
            expires_at: isoDaysAgo(-1),
            created_at: isoDaysAgo(0),
          },
        },
      },
    };
  }

  if (path === "subscriptions/wallet") {
    return {
      status: 200,
      body: {
        status: true,
        data: {
          wallet: {
            balance: 350_000,
            packages: [
              { id: "topup_250k", name: "Top Up 250rb", amount: 250_000, bonus: 0 },
              { id: "topup_500k", name: "Top Up 500rb", amount: 500_000, bonus: 25_000 },
              { id: "topup_1m", name: "Top Up 1jt", amount: 1_000_000, bonus: 75_000 },
              { id: "topup_2m", name: "Top Up 2jt", amount: 2_000_000, bonus: 200_000 },
            ],
            entries: [
              { id: "we-2", type: "PURCHASE", amount: -149_000, balance_after: 350_000, note: "Membership Pro 1 bulan", created_at: isoDaysAgo(5) },
              { id: "we-1", type: "TOPUP", amount: 499_000, balance_after: 499_000, note: "Top up saldo Rp 499.000", created_at: isoDaysAgo(10) },
            ],
          },
          payment_options: {
            duitku_enabled: true,
            manual_enabled: true,
            bank_accounts: [
              { bank: "BCA", number: "1234567890", name: "PT Piposmart Teknologi" },
            ],
          },
        },
      },
    };
  }

  if (path === "subscriptions/history") {
    return {
      status: 200,
      body: {
        status: true,
        data: [
          { plan_code: "PRO", duration_months: 1, store: "WALLET", period_start: isoDaysAgo(12), period_end: isoDaysAgo(-18), amount_paid: 149_000 },
          { plan_code: "BUSINESS", duration_months: 6, store: "MANUAL", period_start: isoDaysAgo(190), period_end: isoDaysAgo(12), amount_paid: 549_000 },
        ],
      },
    };
  }

  if (path === "subscriptions/wallet/pay" && method === "POST") {
    return { status: 200, body: { status: true, message: "Langganan berhasil diaktifkan (Demo)" } };
  }

  return { status: 200, body: { status: true, message: "Mode Demo", data: [] } };
}
