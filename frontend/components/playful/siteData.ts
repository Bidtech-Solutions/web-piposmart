import type { Locale } from "@/i18n";
import type { FeatureIconKey } from "./FeatureIcon";

export const LINKS = {
  playStore: "https://play.google.com/store/apps/details?id=com.piposmart.app",
  appStore: process.env.NEXT_PUBLIC_APP_STORE_URL ?? "",
  whatsapp: "https://wa.me/62811773036",
  whatsappDemo: "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20jadwalkan%20demo",
  email: "mailto:support@piposmartlaundry.com",
  guideBook: "https://drive.google.com/file/d/1Fro-tD2wbGDE_LDUAYQLnsYnh1U-Wl-I/view",
  youtubeTutorial: "https://www.youtube.com/playlist?list=PL-cZvYzGib65d5I8mzjEbQGafxZ7AwXgW",
  whatsappTutorial: "https://www.whatsapp.com/channel/0029Vb6WozV6buMAdM16Dr1L",
} as const;

export const PARTNER_LOGOS = [
  { src: "/assets/a16-logo-space-laundry.webp", name: "Space Laundry" },
  { src: "/assets/a17-logo-anzu-laundry.webp", name: "Anzu Laundry" },
  { src: "/assets/a18-logo-express-laundry.webp", name: "Express Laundry" },
  { src: "/assets/a19-logo-gloria-laundry.webp", name: "Gloria Laundry" },
  { src: "/assets/a20-logo-junior-laundry.webp", name: "Junior Laundry" },
  { src: "/assets/a21-logo-keisha-laundry.webp", name: "Keisha Laundry" },
  { src: "/assets/a22-logo-djava-laundry.webp", name: "Djava Laundry" },
  { src: "/assets/a23-logo-real-clean-laundry.webp", name: "Real Clean Laundry" },
  { src: "/assets/a24-logo-rumah-laundry.webp", name: "Rumah Laundry" },
  { src: "/assets/a25-logo-siap-laundry.webp", name: "Siap Laundry" },
  { src: "/assets/a26-logo-marisini-laundry.webp", name: "Marisini Laundry" },
  { src: "/assets/a27-logo-cleanlite-laundry.webp", name: "Cleanlite Laundry" },
] as const;

export type WasherCategory = {
  id: string;
  anchor: string;
  title: string;
  lead: string;
  screen: {
    topLeft: string;
    topRight: string;
    heroLabel: string;
    heroValue: string;
    heroSub: string;
    bars?: number[];
    rows: { title: string; sub: string }[];
    chip: string;
  };
  cards: { icon: FeatureIconKey; title: string; desc: string }[];
};

export const WASHER_CATEGORIES_ID: WasherCategory[] = [
  {
    id: "layanan",
    anchor: "kategori-layanan",
    title: "Fitur Layanan",
    lead: "Kiloan, satuan, parfum, dan rak cucian diatur fleksibel dari satu layar.",
    screen: {
      topLeft: "Layanan",
      topRight: "Laundry Melati",
      heroLabel: "Layanan aktif",
      heroValue: "12 layanan",
      heroSub: "Kiloan, satuan, dan paket khusus siap dipilih kasir.",
      rows: [
        { title: "Cuci Kiloan", sub: "Reguler 2 hari · Rp7.000/kg" },
        { title: "Cuci Satuan", sub: "Per item pakaian · Rp15.000" },
        { title: "Parfum Sakura", sub: "Pilihan pelanggan · Tercatat" },
        { title: "Rak Penyimpanan", sub: "Posisi cucian jelas · Rak A-12" },
      ],
      chip: "Pengaturan layanan fleksibel",
    },
    cards: [
      { icon: "sliders", title: "Pengaturan Layanan Lebih Fleksibel", desc: "Cuci kiloan, setrika, sampai paket khusus bisa disesuaikan." },
      { icon: "sparkles", title: "Pilihan Parfum yang Bisa Dicatat", desc: "Parfum pilihan pelanggan tercatat, hasil cucian sesuai keinginan." },
      { icon: "shirt", title: "Detail Item Cucian Lebih Rapi", desc: "Baju, celana, selimut, dan item lain terinput jelas." },
      { icon: "package", title: "Manajemen Rak & Satuan Layanan", desc: "Rak penyimpanan tertata, hitung per kilogram atau per item." },
    ],
  },
  {
    id: "kasir",
    anchor: "kategori-kasir",
    title: "Kasir & Operasional",
    lead: "Omzet, struk, antar jemput, dan pembayaran QRIS terpantau dari satu layar kasir.",
    screen: {
      topLeft: "Kasir",
      topRight: "Hari ini",
      heroLabel: "Omzet hari ini",
      heroValue: "Rp1.250.000",
      heroSub: "32 pesanan masuk, 18 sudah selesai.",
      rows: [
        { title: "Pesanan Dina", sub: "Cuci kiloan 3 kg · Rp24.000" },
        { title: "Pesanan Fajar", sub: "Setrika satuan · Rp18.000" },
        { title: "Struk WhatsApp", sub: "Terkirim ke pelanggan · Otomatis" },
        { title: "Orderan Terpantau", sub: "Dari mana pun berada · Real-time" },
      ],
      chip: "Kasir dan operasional satu layar",
    },
    cards: [
      { icon: "trending", title: "Analisa Omset", desc: "Pemasukan outlet terpantau dari hari ke hari." },
      { icon: "receiptText", title: "Struk Digital Integrasi ke WhatsApp", desc: "Struk otomatis siap cetak atau kirim ke pelanggan." },
      { icon: "radar", title: "Pantau Orderan dari Jarak Jauh", desc: "Status cucian jelas, di mana pun juragan berada." },
      { icon: "users", title: "Karyawan & Outlet", desc: "Akun karyawan dan outlet diatur dengan otorisasi akses fitur." },
    ],
  },
  {
    id: "deposit",
    anchor: "kategori-deposit",
    title: "Deposit & Pelanggan",
    lead: "Pembayaran diamankan di muka, data pelanggan tercatat rapi.",
    screen: {
      topLeft: "Pelanggan",
      topRight: "Deposit",
      heroLabel: "Saldo deposit Dina",
      heroValue: "Rp150.000",
      heroSub: "Laundry berikutnya tinggal potong saldo.",
      rows: [
        { title: "Potong Saldo", sub: "Transaksi terakhir · Rp24.000" },
        { title: "Riwayat Pelanggan", sub: "Tersusun otomatis · Rapi" },
        { title: "Piutang Pelanggan", sub: "Tanggungan terlihat jelas · Terpantau" },
        { title: "Loyalitas", sub: "Pelanggan paling setia · Terbaca" },
      ],
      chip: "Pembayaran diamankan di muka",
    },
    cards: [
      { icon: "wallet", title: "Deposit Pelanggan", desc: "Pelanggan tinggal potong saldo tiap laundry." },
      { icon: "userCheck", title: "Laporan Pelanggan", desc: "Riwayat pelanggan tersusun otomatis dari transaksi." },
      { icon: "clock", title: "Laporan Piutang Pelanggan", desc: "Tanggungan pelanggan terlihat jelas, tidak ada yang terlewat." },
      { icon: "heart", title: "Laporan Loyalitas Pelanggan", desc: "Pelanggan paling setia terbaca dari datanya." },
    ],
  },
  {
    id: "laporan",
    anchor: "kategori-laporan",
    title: "Laporan Otomatis",
    lead: "Tujuh laporan tersusun sendiri dari transaksi kasir, tanpa rekap manual.",
    screen: {
      topLeft: "Laporan",
      topRight: "Otomatis",
      heroLabel: "Keuntungan bulan ini",
      heroValue: "Rp8.450.000",
      heroSub: "Tersusun sendiri dari transaksi kasir.",
      bars: [38, 55, 47, 72, 64, 92],
      rows: [
        { title: "Penjualan", sub: "Per hari dan per layanan · Terbaca" },
        { title: "Pengeluaran", sub: "Biaya operasional tercatat · Rapi" },
      ],
      chip: "Tanpa rekap manual",
    },
    cards: [
      { icon: "dollar", title: "Laporan Keuntungan", desc: "Untung bersih terpantau jelas dari satu aplikasi." },
      { icon: "receipt", title: "Laporan Pengeluaran", desc: "Biaya operasional tercatat, margin tetap terjaga." },
      { icon: "barChart", title: "Laporan Penjualan", desc: "Penjualan per hari dan per layanan terbaca langsung." },
      { icon: "layers", title: "Laporan Transaksi Layanan", desc: "Layanan paling laris dan paling sepi kelihatan." },
    ],
  },
];

export const WASHER_CATEGORIES_EN: WasherCategory[] = [
  {
    ...WASHER_CATEGORIES_ID[0],
    title: "Service Features",
    lead: "Kilo, per-item, fragrances, and rack storage managed flexibly in one screen.",
    screen: {
      topLeft: "Services",
      topRight: "Laundry Melati",
      heroLabel: "Active services",
      heroValue: "12 services",
      heroSub: "Kilo, per-piece, and special packages ready at checkout.",
      rows: [
        { title: "Wash & Fold", sub: "Regular 2 days · Rp7,000/kg" },
        { title: "Per-Piece Wash", sub: "Per garment · Rp15,000" },
        { title: "Sakura Fragrance", sub: "Customer choice · Recorded" },
        { title: "Storage Rack", sub: "Clear shelf slot · Rack A-12" },
      ],
      chip: "Flexible service configuration",
    },
    cards: [
      { icon: "sliders", title: "Flexible Service Setup", desc: "Customize wash-by-weight, ironing, and custom bundles easily." },
      { icon: "sparkles", title: "Recorded Fragrance Choices", desc: "Log customer scent preferences so every wash turns out right." },
      { icon: "shirt", title: "Clean Itemized Garment Entry", desc: "Shirts, pants, blankets, and delicate items clearly recorded." },
      { icon: "package", title: "Rack & Unit Management", desc: "Keep shelves organized and price by weight or individual piece." },
    ],
  },
  {
    ...WASHER_CATEGORIES_ID[1],
    title: "POS & Operations",
    lead: "Revenue, receipts, and orders tracked in real time from one cashier screen.",
    screen: {
      topLeft: "Cashier",
      topRight: "Today",
      heroLabel: "Today's revenue",
      heroValue: "Rp1.250.000",
      heroSub: "32 incoming orders, 18 completed.",
      rows: [
        { title: "Order Dina", sub: "Wash & fold 3 kg · Rp24,000" },
        { title: "Order Fajar", sub: "Per-piece iron · Rp18,000" },
        { title: "WhatsApp Receipt", sub: "Sent to customer · Auto" },
        { title: "Live Order Monitor", sub: "From anywhere · Real-time" },
      ],
      chip: "Cashier & ops in one screen",
    },
    cards: [
      { icon: "trending", title: "Revenue Analytics", desc: "Track outlet revenue performance day by day." },
      { icon: "receiptText", title: "WhatsApp Digital Receipts", desc: "Receipts ready to print or send automatically via WhatsApp." },
      { icon: "radar", title: "Remote Order Tracking", desc: "Clear order status wherever the owner is." },
      { icon: "users", title: "Staff & Multi-Outlet", desc: "Manage staff accounts and branches with role permissions." },
    ],
  },
  {
    ...WASHER_CATEGORIES_ID[2],
    title: "Deposits & Customers",
    lead: "Secure upfront payments and neatly structured customer records.",
    screen: {
      topLeft: "Customers",
      topRight: "Deposit",
      heroLabel: "Dina's deposit balance",
      heroValue: "Rp150.000",
      heroSub: "Next drop-off deducts balance automatically.",
      rows: [
        { title: "Balance Deduction", sub: "Last transaction · Rp24,000" },
        { title: "Customer History", sub: "Auto-organized · Neat" },
        { title: "Customer Receivables", sub: "Unpaid dues clearly visible" },
        { title: "Loyalty", sub: "Most loyal repeat customers" },
      ],
      chip: "Upfront payments secured",
    },
    cards: [
      { icon: "wallet", title: "Customer Deposit", desc: "Customers simply deduct balance each laundry visit." },
      { icon: "userCheck", title: "Customer Reports", desc: "Customer history compiles automatically from every order." },
      { icon: "clock", title: "Receivables Report", desc: "See every unpaid pickup clearly with zero missed balances." },
      { icon: "heart", title: "Customer Loyalty Report", desc: "Spot your top returning customers straight from real data." },
    ],
  },
  {
    ...WASHER_CATEGORIES_ID[3],
    title: "Automated Reports",
    lead: "Seven reports compiled directly from cashier transactions without manual recap.",
    screen: {
      topLeft: "Reports",
      topRight: "Automatic",
      heroLabel: "Net profit this month",
      heroValue: "Rp8.450.000",
      heroSub: "Auto-built from cashier orders.",
      bars: [38, 55, 47, 72, 64, 92],
      rows: [
        { title: "Sales", sub: "Daily & per-service breakdown" },
        { title: "Expenses", sub: "Operational costs neatly logged" },
      ],
      chip: "Zero manual spreadsheets",
    },
    cards: [
      { icon: "dollar", title: "Profit Report", desc: "Track net profit clearly inside one app." },
      { icon: "receipt", title: "Expense Report", desc: "Log operational costs to protect your margins." },
      { icon: "barChart", title: "Sales Report", desc: "Read daily and per-service sales figures instantly." },
      { icon: "layers", title: "Service Transaction Report", desc: "See best-selling and slower services at a glance." },
    ],
  },
];

export type ReportTabItem = {
  id: string;
  tab: string;
  title: string;
  desc: string;
  num: string;
  cap: string;
  rows: [string, string, number][];
};

export const REPORTS_DATA_ID: ReportTabItem[] = [
  {
    id: "keuntungan",
    tab: "Keuntungan",
    title: "Laporan Keuntungan",
    desc: "Untung bersih kelihatan apa adanya: pemasukan dikurangi biaya operasional, tanpa juragan menghitung ulang di akhir bulan.",
    num: "Rp6.240.000",
    cap: "untung bersih bulan ini",
    rows: [
      ["Pemasukan laundry", "Rp11.850.000", 100],
      ["Biaya operasional", "Rp3.920.000", 38],
      ["Gaji karyawan", "Rp1.690.000", 18],
      ["Untung bersih", "Rp6.240.000", 56],
    ],
  },
  {
    id: "pengeluaran",
    tab: "Pengeluaran",
    title: "Laporan Pengeluaran",
    desc: "Deterjen, gas, listrik, sampai plastik packing tercatat per kategori, jadi kebocoran biaya cepat ketahuan.",
    num: "Rp3.920.000",
    cap: "pengeluaran bulan ini",
    rows: [
      ["Listrik & air", "Rp1.450.000", 100],
      ["Deterjen & pewangi", "Rp980.000", 68],
      ["Gas", "Rp720.000", 50],
      ["Plastik & packing", "Rp770.000", 54],
    ],
  },
  {
    id: "penjualan",
    tab: "Penjualan",
    title: "Laporan Penjualan",
    desc: "Semua transaksi kasir per hari, per kasir, dan per metode bayar. Tutup hari tinggal cocokkan, tidak perlu rekap.",
    num: "Rp1.250.000",
    cap: "penjualan hari ini · 32 pesanan",
    rows: [
      ["Tunai", "Rp540.000", 72],
      ["QRIS", "Rp460.000", 61],
      ["Potong deposit", "Rp180.000", 28],
      ["Transfer", "Rp70.000", 14],
    ],
  },
  {
    id: "pelanggan",
    tab: "Pelanggan",
    title: "Laporan Pelanggan",
    desc: "Siapa yang paling sering laundry dan siapa yang sudah lama tidak datang, semuanya dari data transaksi yang sudah ada.",
    num: "214",
    cap: "pelanggan tercatat",
    rows: [
      ["Pelanggan aktif bulan ini", "138 orang", 86],
      ["Pelanggan baru", "24 orang", 24],
      ["Pemegang deposit", "28 orang", 30],
      ["Lama tidak datang", "31 orang", 34],
    ],
  },
  {
    id: "piutang",
    tab: "Piutang Pelanggan",
    title: "Laporan Piutang Pelanggan",
    desc: "Cucian yang sudah diambil tapi belum lunas tidak lagi mengandalkan ingatan. Nama dan sisanya jelas di satu daftar.",
    num: "Rp385.000",
    cap: "piutang dari 6 pelanggan",
    rows: [
      ["Bimo Aditama", "Rp120.000", 100],
      ["Nadia Prameswari", "Rp95.000", 79],
      ["Galih Saputra", "Rp70.000", 58],
      ["3 pelanggan lain", "Rp100.000", 83],
    ],
  },
  {
    id: "layanan",
    tab: "Transaksi Layanan",
    title: "Laporan Transaksi Layanan",
    desc: "Layanan mana yang paling laku, kiloan atau satuan, supaya harga dan promo juragan tidak lagi pakai feeling.",
    num: "486 kg",
    cap: "cucian bulan ini",
    rows: [
      ["Cuci lipat", "312 kg", 100],
      ["Cuci setrika", "174 kg", 56],
      ["Satuan · jas & gaun", "46 pcs", 30],
      ["Bed cover", "38 pcs", 25],
    ],
  },
  {
    id: "loyalitas",
    tab: "Loyalitas Pelanggan",
    title: "Laporan Loyalitas Pelanggan",
    desc: "Pelanggan setia kelihatan dari seberapa sering mereka balik. Yang paling rajin bisa juragan kasih promo duluan.",
    num: "42",
    cap: "pelanggan setia bulan ini",
    rows: [
      ["Dina Putri", "14 kali laundry", 100],
      ["Sari Wulandari", "11 kali laundry", 79],
      ["Fajar Nugroho", "9 kali laundry", 64],
      ["Raka Pradana", "8 kali laundry", 57],
    ],
  },
];

export const REPORTS_DATA_EN: ReportTabItem[] = [
  {
    id: "keuntungan",
    tab: "Profit",
    title: "Profit Report",
    desc: "See true net profit clearly: income minus operational expenses without month-end manual calculations.",
    num: "Rp6.240.000",
    cap: "net profit this month",
    rows: [
      ["Laundry income", "Rp11.850.000", 100],
      ["Operational costs", "Rp3.920.000", 38],
      ["Staff payroll", "Rp1.690.000", 18],
      ["Net profit", "Rp6.240.000", 56],
    ],
  },
  {
    id: "pengeluaran",
    tab: "Expenses",
    title: "Expense Report",
    desc: "Detergent, gas, electricity, and packaging costs grouped by category so leaks are caught early.",
    num: "Rp3.920.000",
    cap: "expenses this month",
    rows: [
      ["Electricity & water", "Rp1.450.000", 100],
      ["Detergent & softener", "Rp980.000", 68],
      ["Gas", "Rp720.000", 50],
      ["Packaging supplies", "Rp770.000", 54],
    ],
  },
  {
    id: "penjualan",
    tab: "Sales",
    title: "Sales Report",
    desc: "Every cashier transaction broken down by day, cashier, and payment method for instant daily closing.",
    num: "Rp1.250.000",
    cap: "today's sales · 32 orders",
    rows: [
      ["Cash", "Rp540.000", 72],
      ["QRIS", "Rp460.000", 61],
      ["Deposit deduction", "Rp180.000", 28],
      ["Bank transfer", "Rp70.000", 14],
    ],
  },
  {
    id: "pelanggan",
    tab: "Customers",
    title: "Customer Report",
    desc: "See who washes most often and who hasn't returned in a while directly from transaction history.",
    num: "214",
    cap: "registered customers",
    rows: [
      ["Active this month", "138 people", 86],
      ["New customers", "24 people", 24],
      ["Deposit holders", "28 people", 30],
      ["Inactive customers", "31 people", 34],
    ],
  },
  {
    id: "piutang",
    tab: "Receivables",
    title: "Customer Receivables Report",
    desc: "Picked-up orders that haven't been settled stay visible with exact names and remaining balances.",
    num: "Rp385.000",
    cap: "receivables across 6 customers",
    rows: [
      ["Bimo Aditama", "Rp120.000", 100],
      ["Nadia Prameswari", "Rp95.000", 79],
      ["Galih Saputra", "Rp70.000", 58],
      ["3 other customers", "Rp100.000", 83],
    ],
  },
  {
    id: "layanan",
    tab: "Service Transactions",
    title: "Service Transaction Report",
    desc: "Know which kilo or per-item service sells best so pricing and promos rely on facts, not guesses.",
    num: "486 kg",
    cap: "laundry volume this month",
    rows: [
      ["Wash & fold", "312 kg", 100],
      ["Wash & iron", "174 kg", 56],
      ["Per-piece · suit & gown", "46 pcs", 30],
      ["Bed covers", "38 pcs", 25],
    ],
  },
  {
    id: "loyalitas",
    tab: "Loyalty",
    title: "Customer Loyalty Report",
    desc: "Identify repeat customers effortlessly so you can reward your regulars first.",
    num: "42",
    cap: "loyal regulars this month",
    rows: [
      ["Dina Putri", "14 visits", 100],
      ["Sari Wulandari", "11 visits", 79],
      ["Fajar Nugroho", "9 visits", 64],
      ["Raka Pradana", "8 visits", 57],
    ],
  },
];

export type PromoCardItem = {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  image: string;
  alt: string;
  href: string;
};

export const FALLBACK_PROMOS: PromoCardItem[] = [
  {
    slug: "basic-1-year-deal",
    title: "Basic 1 Year Deal",
    category: "Promo",
    excerpt: "Mulai digitalisasi laundry dengan biaya lebih hemat!",
    image: "/assets/a28-promo-basic-1-year-deal-paket-1-tahun-b.webp",
    alt: "Promo Basic 1 Year Deal: paket 1 tahun Basic Rp858.000, gratis 1 bulan Basic",
    href: "/artikel/basic-1-year-deal",
  },
  {
    slug: "basic-platinum",
    title: "Basic Platinum",
    category: "Promo",
    excerpt: "Lebih lama berlangganan, lebih banyak hematnya!",
    image: "/assets/a29-promo-basic-platinum-paket-1-tahun-6-bu.webp",
    alt: "Promo Basic Platinum: paket 1 tahun 6 bulan Basic Rp1.398.000, gratis 2 bulan Basic",
    href: "/artikel/basic-platinum",
  },
  {
    slug: "basic-more-time-deal",
    title: "Basic More Time Deal",
    category: "Promo",
    excerpt: "Hemat lebih besar untuk bisnis laundry yang terus berkembang!",
    image: "/assets/a30-promo-basic-more-time-deal-paket-2-tahu.webp",
    alt: "Promo Basic More Time Deal: paket 2 tahun Basic Rp1.716.000, gratis 3 bulan Basic",
    href: "/artikel/basic-more-time-deal",
  },
];

export type PackagePlan = {
  name: string;
  featured?: boolean;
  subtitle: string;
  strikePrice: string;
  price: string;
  period: string;
  monthlyEq: string;
  bullets: string[];
  waHref: string;
  ctaLabel: string;
};

export const PACKAGES_ID: PackagePlan[] = [
  {
    name: "Basic",
    subtitle: "Untuk mulai beralih dari rekap manual",
    strikePrice: "Rp936.000",
    price: "Rp858.000",
    period: "/ Tahun",
    monthlyEq: "Setara Rp71.500 per bulan",
    bullets: [
      "Transaksi sepuasnya",
      "Pantau Status Orderan Secara Real-Time",
      "Penambahan Karyawan Maksimal 3 Akun & Otorisasi Akses Fitur",
      "Laporan Penjualan, Pelanggan, Pengeluaran, Keuntungan",
    ],
    waHref: "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20berlangganan%20paket%20Basic",
    ctaLabel: "Berlangganan Sekarang",
  },
  {
    name: "Business",
    featured: true,
    subtitle: "Untuk operasional yang makin ramai",
    strikePrice: "Rp1.416.000",
    price: "Rp1.298.000",
    period: "/ Tahun",
    monthlyEq: "Setara ±Rp108.200 per bulan",
    bullets: [
      "Mendapatkan semua Fitur Basic dengan tambahan:",
      "Laporan Omset & Analisis Kinerja Penjualan",
      "Laporan Deposit & Membership",
      "Penambahan Karyawan Maksimal 5 Akun & Otorisasi Akses Fitur",
      "Kirim Struk Fisik & Digital via Whatsapp",
    ],
    waHref: "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20berlangganan%20paket%20Business",
    ctaLabel: "Berlangganan Sekarang",
  },
  {
    name: "Pro",
    subtitle: "Untuk laundry yang terus bertumbuh",
    strikePrice: "Rp2.016.000",
    price: "Rp1.688.000",
    period: "/ Tahun",
    monthlyEq: "Setara ±Rp140.700 per bulan",
    bullets: [
      "Mendapatkan semua Fitur Business dengan tambahan:",
      "Laporan Loyalitas Pelanggan",
      "Laporan Perhitungan Gaji Karyawan",
      "Laporan Transaksi Pengerjaan Karyawan",
      "Laporan Inventory",
      "Laporan Piutang Pelanggan",
      "Unlimited Penambahan Akun Karyawan & Otorisasi Akses Fitur",
    ],
    waHref: "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20berlangganan%20paket%20Pro",
    ctaLabel: "Berlangganan Sekarang",
  },
];

export const PACKAGES_EN: PackagePlan[] = [
  {
    ...PACKAGES_ID[0],
    subtitle: "For transitioning away from manual spreadsheets",
    period: "/ Year",
    monthlyEq: "Equivalent to Rp71,500 / month",
    bullets: [
      "Unlimited transactions",
      "Real-time order status tracking",
      "Up to 3 staff accounts with feature permissions",
      "Sales, customer, expense & profit reports",
    ],
    ctaLabel: "Subscribe Now",
  },
  {
    ...PACKAGES_ID[1],
    subtitle: "For busy daily laundry operations",
    period: "/ Year",
    monthlyEq: "Equivalent to ±Rp108,200 / month",
    bullets: [
      "All Basic features plus:",
      "Revenue & sales performance analytics",
      "Deposit & membership reports",
      "Up to 5 staff accounts with feature permissions",
      "Print physical receipts & send digital receipts via WhatsApp",
    ],
    ctaLabel: "Subscribe Now",
  },
  {
    ...PACKAGES_ID[2],
    subtitle: "For fast-growing & multi-branch laundries",
    period: "/ Year",
    monthlyEq: "Equivalent to ±Rp140,700 / month",
    bullets: [
      "All Business features plus:",
      "Customer loyalty report",
      "Staff payroll calculation report",
      "Staff task completion report",
      "Inventory report",
      "Customer receivables report",
      "Unlimited staff accounts with feature permissions",
    ],
    ctaLabel: "Subscribe Now",
  },
];

export type BundleItem = {
  name: string;
  image: string;
  alt: string;
  items: string[];
  priceText: string;
  priceSub: string;
  waHref: string;
  ctaLabel: string;
};

export const BUNDLES_ID: BundleItem[] = [
  {
    name: "Jagoan Business",
    image: "/assets/a32-printer-thermal-bundle-jagoan-business-d.webp",
    alt: "Printer thermal bundle Jagoan Business dari Piposmart",
    items: ["Langganan Business 12 bulan", "Printer thermal", "20 roll kertas thermal"],
    priceText: "Mulai Rp1.589.000",
    priceSub: "Harga bundle promo spesial",
    waHref: "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20pesan%20bundle%20Jagoan%20Business",
    ctaLabel: "Pesan Jagoan Business",
  },
  {
    name: "POS Bundle Business",
    image: "/assets/a33-pos-android-thermal-bundle-pos-bundle-bu.webp",
    alt: "POS Android thermal bundle POS Bundle Business dari Piposmart",
    items: ["Langganan Business 12 bulan", "POS Android", "20 roll kertas thermal"],
    priceText: "Tanya harga bundle",
    priceSub: "Harga promo spesial via WhatsApp",
    waHref: "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20pesan%20bundle%20POS%20Bundle%20Business",
    ctaLabel: "Pesan POS Bundle Business",
  },
  {
    name: "Starter Pro",
    image: "/assets/a34-printer-thermal-bundle-starter-pro-dari.webp",
    alt: "Printer thermal bundle Starter Pro dari Piposmart",
    items: ["Langganan Pro 12 bulan", "Printer thermal", "20 roll kertas thermal"],
    priceText: "Tanya harga bundle",
    priceSub: "Harga promo spesial via WhatsApp",
    waHref: "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20pesan%20bundle%20Starter%20Pro",
    ctaLabel: "Pesan Starter Pro",
  },
  {
    name: "POS Bundle Pro",
    image: "/assets/a35-pos-android-thermal-bundle-pos-bundle-pr.webp",
    alt: "POS Android thermal bundle POS Bundle Pro dari Piposmart",
    items: ["Langganan Pro 12 bulan", "POS Android", "20 roll kertas thermal"],
    priceText: "Tanya harga bundle",
    priceSub: "Harga promo spesial via WhatsApp",
    waHref: "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20pesan%20bundle%20POS%20Bundle%20Pro",
    ctaLabel: "Pesan POS Bundle Pro",
  },
];

export const BUNDLES_EN: BundleItem[] = [
  {
    ...BUNDLES_ID[0],
    items: ["12-month Business subscription", "Thermal printer", "20 thermal paper rolls"],
    priceText: "From Rp1,589,000",
    priceSub: "Special promo bundle rate",
    ctaLabel: "Order Jagoan Business",
  },
  {
    ...BUNDLES_ID[1],
    items: ["12-month Business subscription", "Android POS terminal", "20 thermal paper rolls"],
    priceText: "Ask bundle price",
    priceSub: "Special promo via WhatsApp",
    ctaLabel: "Order POS Bundle Business",
  },
  {
    ...BUNDLES_ID[2],
    items: ["12-month Pro subscription", "Thermal printer", "20 thermal paper rolls"],
    priceText: "Ask bundle price",
    priceSub: "Special promo via WhatsApp",
    ctaLabel: "Order Starter Pro",
  },
  {
    ...BUNDLES_ID[3],
    items: ["12-month Pro subscription", "Android POS terminal", "20 thermal paper rolls"],
    priceText: "Ask bundle price",
    priceSub: "Special promo via WhatsApp",
    ctaLabel: "Order POS Bundle Pro",
  },
];

export const HOME_PREVIEW_ARTICLES_FALLBACK = [
  {
    slug: "jagoan-business-hemat",
    image: "/assets/a31-tim-piposmart-di-outlet-laundry-menunjuk.webp",
    alt: "Tim Piposmart di outlet laundry menunjukkan aplikasi",
    category: "Artikel Piposmart",
    title: "Kelola Laundry Tanpa Ribet, Untung Lebih Cepat",
    excerpt: "Temukan tips dan solusi praktis untuk mengubah cara kelola laundry jadi lebih simpel dan menguntungkan.",
    href: "/artikel",
  },
  {
    slug: "pos-bundle-business",
    image: "/assets/img-8-pekerja-laundry-menyetrika-dengan-aplika.webp",
    alt: "Pekerja laundry menyetrika dengan aplikasi Piposmart di dekatnya",
    category: "Promo menarik Piposmart",
    title: "POS Bundle Business",
    excerpt: "Promo menarik Piposmart untuk juragan yang mau operasional kasirnya makin satset. Baca selengkapnya di halaman artikel.",
    href: "/artikel/pos-bundle-business",
  },
  {
    slug: "jagoan-business-hemat",
    image: "/assets/img-9-pemilik-laundry-bersama-piposmart.webp",
    alt: "Pemilik laundry bersama Piposmart",
    category: "Promo menarik Piposmart",
    title: "Jagoan Business Hemat",
    excerpt: "Promo menarik Piposmart untuk laundry yang terus bertumbuh. Baca selengkapnya di halaman artikel.",
    href: "/artikel/jagoan-business-hemat",
  },
];

export type DeviceCatalogItem = {
  id: string;
  name: string;
  price: number;
  image: string;
};

export const DEVICES_LIST_FALLBACK: DeviceCatalogItem[] = [
  { id: "pos-android", name: "POS Android", price: 3600000, image: "/assets/perangkat-pos-android.webp" },
  {
    id: "printer-bluetooth-thermal",
    name: "Printer Bluetooth Thermal",
    price: 399000,
    image: "/assets/perangkat-printer-bluetooth.webp",
  },
  {
    id: "kertas-thermal-57x48",
    name: "Kertas Thermal 57x48 cm",
    price: 5400,
    image: "/assets/perangkat-kertas-thermal.webp",
  },
  {
    id: "kertas-thermal-57x38",
    name: "Kertas Thermal 57x38 cm",
    price: 3800,
    image: "/assets/perangkat-kertas-thermal.webp",
  },
  {
    id: "kertas-thermal-57x30",
    name: "Kertas Thermal 57x30 cm",
    price: 3500,
    image: "/assets/perangkat-kertas-thermal.webp",
  },
];

export type HeaderDropdownItem = {
  label: string;
  sublabel?: string;
  href: string;
  icon: FeatureIconKey;
  external?: boolean;
  /** Menu desktop: judul kolom, nama pendek, dan satu baris penjelasan. */
  group?: string;
  shortLabel?: string;
  desc?: string;
  order?: number;
};

export type HeaderDropdownConfig = {
  badge: string;
  title: string;
  description: string;
  moreLabel: string;
  moreHref: string;
  promoText: string;
  listHeading: string;
  viewAllLabel: string;
  viewAllHref: string;
  items: HeaderDropdownItem[];
};

export type HeaderNavItem = {
  key: "beranda" | "fitur" | "harga" | "solusi" | "artikel" | "kemitraan" | "bantuan";
  href: string;
  label: string;
  match: (pathname: string) => boolean;
  dropdown?: HeaderDropdownConfig;
};

export function getHeaderNav(locale: Locale): HeaderNavItem[] {
  const isEn = locale === "en";
  return [
    {
      key: "beranda",
      href: "/",
      label: isEn ? "Home" : "Beranda",
      match: (p) => p === "/",
    },
    {
      key: "fitur",
      href: "/fitur",
      label: isEn ? "Features" : "Fitur",
      match: (p) => p.startsWith("/fitur") || p === "/lihat-semua-fitur",
      dropdown: {
        badge: isEn ? "App Features" : "Fitur Aplikasi",
        title: isEn ? "Features" : "Fitur",
        description: isEn
          ? "Explore more about Piposmart smart laundry POS features."
          : "Temukan informasi fitur Piposmart lebih lanjut.",
        moreLabel: isEn ? "Learn More" : "Lebih Lanjut",
        moreHref: "/fitur",
        promoText: isEn ? "Download Piposmart here" : "Download di sini",
        listHeading: isEn ? "Piposmart App Features" : "Fitur Aplikasi Piposmart",
        viewAllLabel: isEn ? "View all features" : "Lihat semua fitur",
        viewAllHref: "/fitur",
        items: [
          {
            label: isEn ? "Service Features" : "Fitur Layanan",
            href: "/fitur/fitur-layanan",
            order: 1,
            group: isEn ? "Daily transactions" : "Transaksi harian",
            shortLabel: isEn ? "Services" : "Layanan",
            desc: isEn ? "Set service types and prices" : "Atur jenis layanan dan harga",
            icon: "sliders",
          },
          {
            label: isEn ? "Order Features" : "Fitur Pesanan",
            href: "/fitur/fitur-pesanan",
            order: 2,
            group: isEn ? "Daily transactions" : "Transaksi harian",
            shortLabel: isEn ? "Orders" : "Pesanan",
            desc: isEn ? "Record orders quickly" : "Catat order dengan cepat",
            icon: "clipboardList",
          },
          {
            label: isEn ? "Customer Features" : "Fitur Pelanggan",
            href: "/fitur/fitur-pelanggan",
            order: 3,
            group: isEn ? "Daily transactions" : "Transaksi harian",
            shortLabel: isEn ? "Customers" : "Pelanggan",
            desc: isEn ? "Store and find customer data" : "Simpan dan cari data pelanggan",
            icon: "userCheck",
          },
          {
            label: isEn ? "Pickup & Delivery Features" : "Fitur Antar Jemput",
            href: "/fitur/fitur-antar-jemput",
            order: 3.5,
            group: isEn ? "Daily transactions" : "Transaksi harian",
            shortLabel: isEn ? "Pickup & Delivery" : "Antar Jemput",
            desc: isEn ? "Record addresses and fees" : "Catat alamat dan biaya",
            icon: "truck",
          },
          {
            label: isEn ? "QRIS Features" : "Fitur QRIS",
            href: "/fitur/fitur-qris",
            order: 3.9,
            group: isEn ? "Finance" : "Keuangan",
            shortLabel: isEn ? "QRIS" : "QRIS",
            desc: isEn ? "Accept QR payments" : "Terima pembayaran QR",
            icon: "qrCode",
          },
          {
            label: isEn ? "Staff Features" : "Fitur Karyawan",
            href: "/fitur/fitur-karyawan",
            order: 7,
            group: isEn ? "Outlets & account" : "Outlet & akun",
            shortLabel: isEn ? "Staff" : "Karyawan",
            desc: isEn ? "Manage accounts and access" : "Kelola akun dan hak akses",
            icon: "users",
          },
          {
            label: isEn ? "Expense Features" : "Fitur Pengeluaran",
            href: "/fitur/fitur-pengeluaran",
            order: 5,
            group: isEn ? "Finance" : "Keuangan",
            shortLabel: isEn ? "Expenses" : "Pengeluaran",
            desc: isEn ? "Track operating costs" : "Pantau biaya operasional",
            icon: "receipt",
          },
          {
            label: isEn ? "Business Report Features" : "Fitur Laporan Usaha",
            href: "/fitur/fitur-laporan-usaha",
            order: 4,
            group: isEn ? "Finance" : "Keuangan",
            shortLabel: isEn ? "Business Reports" : "Laporan Usaha",
            desc: isEn ? "Automatic recaps, available anytime" : "Rekap otomatis, bisa dibuka kapan saja",
            icon: "barChart",
          },
          {
            label: isEn ? "Top Up Features" : "Fitur Top Up",
            href: "/fitur/fitur-top-up",
            order: 9,
            group: isEn ? "Outlets & account" : "Outlet & akun",
            shortLabel: isEn ? "Top Up" : "Top Up",
            desc: isEn ? "Top up your balance anytime" : "Isi saldo kapan saja",
            icon: "arrowUpCircle",
          },
          {
            label: isEn ? "History Features" : "Fitur History",
            href: "/fitur/fitur-history",
            order: 6,
            group: isEn ? "Finance" : "Keuangan",
            shortLabel: isEn ? "History" : "History",
            desc: isEn ? "Check transaction history" : "Cek riwayat transaksi",
            icon: "history",
          },
          {
            label: isEn ? "Add Outlet Features" : "Fitur Tambah Outlet",
            href: "/fitur/fitur-tambah-outlet",
            order: 8,
            group: isEn ? "Outlets & account" : "Outlet & akun",
            shortLabel: isEn ? "Add Outlet" : "Tambah Outlet",
            desc: isEn ? "Many outlets in one account" : "Banyak outlet dalam satu akun",
            icon: "store",
          },
        ],
      },
    },
    {
      key: "harga",
      href: "/harga",
      label: isEn ? "Pricing" : "Harga",
      match: (p) => p.startsWith("/harga"),
    },
    {
      key: "solusi",
      href: "/solusi",
      label: isEn ? "Business Solutions" : "Solusi Bisnis",
      match: (p) => p.startsWith("/solusi") || p.startsWith("/laundry-"),
      dropdown: {
        badge: isEn ? "Business Types" : "Solusi Laundry",
        title: isEn ? "Business Solutions" : "Solusi Bisnis",
        description: isEn
          ? "Complete POS workflows tailored for every type of laundry business."
          : "Semua solusi untuk segala jenis bisnis laundry juragan.",
        moreLabel: isEn ? "Learn More" : "Lebih Lanjut",
        moreHref: "/solusi",
        promoText: isEn ? "Download Piposmart here" : "Download di sini",
        listHeading: isEn ? "Laundry Business Solutions" : "Solusi Berbagai Bisnis Laundry",
        viewAllLabel: isEn ? "View all" : "Lihat semua",
        viewAllHref: "/solusi",
        items: [
          { label: isEn ? "Per-Item Laundry" : "Laundry Satuan", href: "/solusi#laundry-satuan", icon: "shirt" },
          { label: isEn ? "Kilo Laundry" : "Laundry Kiloan", href: "/solusi#laundry-kiloan", icon: "basket" },
          { label: isEn ? "Coin Laundry" : "Laundry Koin", href: "/solusi#laundry-koin", icon: "coins" },
          { label: isEn ? "Express Laundry" : "Laundry Express", href: "/solusi#laundry-express", icon: "zap" },
          {
            label: isEn ? "Hotel & Business Laundry" : "Laundry Hotel & Bisnis",
            href: "/solusi#laundry-hotel-bisnis",
            icon: "building2",
          },
          {
            label: isEn ? "Hybrid Self-Service Laundry" : "Laundry Self Service Hybrid",
            href: "/solusi#laundry-self-service",
            icon: "package",
          },
        ],
      },
    },
    {
      key: "artikel",
      href: "/artikel",
      label: isEn ? "Articles" : "Artikel",
      match: (p) => p.startsWith("/artikel"),
    },
    {
      key: "kemitraan",
      href: "/kemitraan",
      label: isEn ? "Partnership" : "Kemitraan",
      match: (p) => p.startsWith("/kemitraan"),
    },
    {
      key: "bantuan",
      href: "/bantuan",
      label: isEn ? "Support" : "Bantuan",
      match: (p) => p.startsWith("/bantuan"),
      dropdown: {
        badge: isEn ? "Support Center" : "Pusat Bantuan",
        title: isEn ? "Support" : "Bantuan",
        description: isEn
          ? "Find quick start guides, video tutorials, and direct help from the Piposmart team."
          : "Temukan panduan aplikasi, tutorial video, dan dukungan langsung dari tim Piposmart.",
        moreLabel: isEn ? "Learn More" : "Lebih Lanjut",
        moreHref: "/bantuan",
        promoText: isEn ? "Download Piposmart here" : "Download di sini",
        listHeading: isEn ? "Piposmart Support Center" : "Pusat Bantuan Piposmart",
        viewAllLabel: isEn ? "View all" : "Lihat semua",
        viewAllHref: "/bantuan",
        items: [
          {
            label: isEn ? "Help Center & FAQ" : "Pusat Bantuan",
            sublabel: isEn ? "Quick start steps & answers" : "Panduan mulai cepat & FAQ",
            href: "/bantuan",
            icon: "helpCircle",
          },
          {
            label: isEn ? "Contact Us" : "Hubungi Kami",
            sublabel: "WhatsApp 0811-773-036",
            href: LINKS.whatsapp,
            icon: "messageCircle",
            external: true,
          },
          {
            label: isEn ? "Piposmart Guidebook" : "Buku Panduan Piposmart",
            sublabel: "Google Drive",
            href: LINKS.guideBook,
            icon: "bookOpen",
            external: true,
          },
          {
            label: isEn ? "YouTube Tutorials" : "Tutorial YouTube",
            sublabel: isEn ? "Full app video playlist" : "Panduan video lengkap aplikasi",
            href: LINKS.youtubeTutorial,
            icon: "youtube",
            external: true,
          },
          {
            label: isEn ? "WhatsApp Tutorials" : "Tutorial WhatsApp",
            sublabel: isEn ? "Official Piposmart channel" : "Saluran panduan & update resmi",
            href: LINKS.whatsappTutorial,
            icon: "whatsapp",
            external: true,
          },
        ],
      },
    },
  ];
}

export type FeatureDetailCard = {
  title: string;
  desc: string;
  icon: FeatureIconKey;
};

export type FeaturePageSpec = {
  slug: string;
  eyebrow: string;
  headline: string;
  sub: string;
  /** Kosong bila belum ada tangkapan layar asli; halaman menampilkan ikon. */
  heroImage?: string;
  phoneMedia?: { kind: "video"; src: string } | { kind: "image"; src: string };
  icon?: FeatureIconKey;
  cards: FeatureDetailCard[];
};

export const FEATURE_PAGES_ID: FeaturePageSpec[] = [
  {
    slug: "fitur-layanan",
    eyebrow: "Fitur Layanan",
    headline: "Atur Transaksi Lebih Cepat dan Efisien",
    sub: "Setiap transaksi tercatat otomatis sehingga memudahkan kontrol biaya bisnis Juragan.",
    heroImage: "/assets/fitur/fitur-layanan.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-layanan.webp" },
    cards: [
      {
        title: "Pengaturan Layanan Lebih Fleksibel",
        desc: "Juragan bisa menyesuaikan jenis layanan sesuai kebutuhan, mulai dari cuci kiloan, setrika, hingga paket khusus.",
        icon: "sliders",
      },
      {
        title: "Pilihan Parfum yang Bisa Dicatat",
        desc: "Memudahkan mencatat pilihan parfum pelanggan agar hasil cucian sesuai keinginan mereka.",
        icon: "sparkles",
      },
      {
        title: "Detail Item Cucian Lebih Rapi",
        desc: "Setiap jenis item (baju, celana, selimut, dll.) bisa diinput, sehingga data cucian lebih jelas dan akurat.",
        icon: "shirt",
      },
      {
        title: "Manajemen Rak & Satuan Layanan",
        desc: "Mempermudah menata cucian berdasarkan rak penyimpanan serta menghitung layanan per kilogram atau per item.",
        icon: "package",
      },
    ],
  },
  {
    slug: "fitur-pesanan",
    eyebrow: "Fitur Pesanan",
    headline: "Kelola Pesanan Lebih Praktis dan Cepat",
    sub: "Mencatat setiap order secara otomatis sehingga lebih cepat, rapi, dan tanpa ribet.",
    heroImage: "/assets/fitur/fitur-pesanan.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-pesanan.webp" },
    cards: [
      {
        title: "Pencatatan Order Otomatis",
        desc: "Setiap pesanan pelanggan langsung tersimpan rapi tanpa perlu menulis manual.",
        icon: "clipboardList",
      },
      {
        title: "Pilihan Layanan Lebih Mudah",
        desc: "Pilih layanan yang dibutuhkan pelanggan dengan cepat dari daftar layanan yang sudah Juragan atur.",
        icon: "zap",
      },
      {
        title: "Transaksi Lebih Cepat dan Akurat",
        desc: "Total biaya dihitung otomatis, termasuk harga per kilogram, sehingga minim salah hitung.",
        icon: "receiptText",
      },
      {
        title: "Pantau Order Secara Real-Time",
        desc: "Status setiap pesanan bisa dilihat kapan saja agar Juragan selalu tahu progres cucian.",
        icon: "radar",
      },
    ],
  },
  {
    slug: "fitur-pelanggan",
    eyebrow: "Fitur Pelanggan",
    headline: "Simpan & Kelola Data Pelanggan dengan Mudah",
    sub: "Data pelanggan tersimpan rapi, mudah dicari, dan siap dipakai untuk layanan lebih cepat.",
    heroImage: "/assets/fitur/fitur-pelanggan.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-pelanggan.webp" },
    cards: [
      {
        title: "Informasi Pelanggan Tersimpan Rapi",
        desc: "Nama, nomor telepon, alamat, dan jumlah transaksi pelanggan tercatat dalam satu tempat.",
        icon: "userCheck",
      },
      {
        title: "Pantau Keuangan Secara Lengkap",
        desc: "Lihat tagihan yang belum lunas, total transaksi, dan status pembayaran setiap pelanggan.",
        icon: "wallet",
      },
      {
        title: "Riwayat Transaksi Transparan",
        desc: "Setiap transaksi pelanggan tersimpan lengkap dengan tanggal, nominal, dan keterangan.",
        icon: "history",
      },
      {
        title: "Akses Cepat untuk Kelola Data",
        desc: "Edit, hapus, atau tambah deposit pelanggan hanya dengan beberapa ketukan.",
        icon: "heart",
      },
    ],
  },
  {
    slug: "fitur-karyawan",
    eyebrow: "Fitur Karyawan",
    headline: "Manajemen Data Karyawan Jadi Lebih Mudah",
    sub: "Tambahkan, atur, dan kelola akun karyawan dengan cepat untuk memudahkan pengawasan bisnis.",
    heroImage: "/assets/fitur/fitur-karyawan.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-karyawan.webp" },
    cards: [
      {
        title: "Pengelolaan Data Karyawan Lengkap",
        desc: "Email, tanggal masuk, dan peran setiap karyawan tersimpan rapi dan mudah dicari.",
        icon: "users",
      },
      {
        title: "Pengaturan Hak Akses Fleksibel",
        desc: "Buat role sendiri dan atur menu yang bisa diakses tiap karyawan sesuai tugasnya.",
        icon: "sliders",
      },
      {
        title: "Kontrol Otorisasi Fitur",
        desc: "Batasi akses ke transaksi, laporan, dan keuangan agar data usaha tetap aman.",
        icon: "shield",
      },
      {
        title: "Manajemen Lebih Praktis",
        desc: "Tambah, ubah, atau nonaktifkan akun karyawan kapan saja langsung dari aplikasi.",
        icon: "userCheck",
      },
    ],
  },
  {
    slug: "fitur-pengeluaran",
    eyebrow: "Fitur Pengeluaran",
    headline: "Pantau Semua Pengeluaran Secara Efisien",
    sub: "Setiap transaksi tercatat otomatis sehingga memudahkan kontrol biaya bisnis Juragan.",
    heroImage: "/assets/fitur/fitur-pengeluaran.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-pengeluaran.webp" },
    cards: [
      {
        title: "Pencatatan Otomatis & Rapi",
        desc: "Semua pengeluaran bisnis tercatat dengan detail, mulai dari kebutuhan operasional hingga biaya tambahan.",
        icon: "receipt",
      },
      {
        title: "Kontrol Biaya Lebih Mudah",
        desc: "Memudahkan pemilik usaha memantau pengeluaran harian, mingguan, maupun bulanan secara efisien.",
        icon: "clock",
      },
      {
        title: "Transparansi Keuangan",
        desc: "Setiap pengeluaran bisa dilihat kembali dengan jelas, lengkap dengan tanggal, nominal, dan keterangan.",
        icon: "fileText",
      },
      {
        title: "Mendukung Laporan Keuangan Akurat",
        desc: "Data pengeluaran yang tersimpan rapi membantu penyusunan laporan keuangan lebih cepat dan tepat.",
        icon: "trending",
      },
    ],
  },
  {
    slug: "fitur-laporan-usaha",
    eyebrow: "Fitur Laporan Usaha",
    headline: "Kelola Laporan Usaha Lebih Mudah Tanpa Ribet",
    sub: "Semua data transaksi otomatis tersimpan dan bisa diakses kapan saja, sehingga laporan usaha selalu rapi dan teratur.",
    heroImage: "/assets/fitur/fitur-laporan-usaha.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-laporan-usaha.webp" },
    cards: [
      {
        title: "Pemantauan Bisnis Lebih Mudah",
        desc: "Semua laporan penting tersedia dalam satu menu sehingga perkembangan usaha bisa dipantau lebih cepat dan praktis.",
        icon: "barChart",
      },
      {
        title: "Analisis Keuangan Detail",
        desc: "Informasi omset, keuntungan, pengeluaran, hingga deposit tercatat jelas untuk membantu pengambilan keputusan yang tepat.",
        icon: "dollar",
      },
      {
        title: "Manajemen Pelanggan Terarah",
        desc: "Dengan laporan pelanggan, loyalitas, dan piutang, pemilik usaha dapat memahami perilaku pelanggan dan mengelola tagihan.",
        icon: "users",
      },
      {
        title: "Efisiensi Operasional",
        desc: "Laporan pengeluaran dan layanan memudahkan kontrol biaya sekaligus mengetahui layanan yang paling diminati pelanggan.",
        icon: "layers",
      },
    ],
  },
  {
    slug: "fitur-top-up",
    eyebrow: "Fitur Top Up",
    headline: "Top Up Gampang, Bisnis Makin Lancar!",
    sub: "Isi saldo untuk mengaktifkan atau memperpanjang membership outlet Juragan.",
    heroImage: "/assets/fitur/fitur-topup.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-top-up.webp" },
    cards: [
      {
        title: "Transparansi Status Transaksi",
        desc: "Status top up ditampilkan jelas, misalnya Menunggu pembayaran, Lunas, Kedaluwarsa, atau Dibatalkan.",
        icon: "arrowUpCircle",
      },
      {
        title: "Kontrol Transaksi Lebih Baik",
        desc: "Top up yang masih pending bisa dibatalkan atau dilanjutkan pembayarannya.",
        icon: "sliders",
      },
      {
        title: "Riwayat Jelas dan Rinci",
        desc: "Nominal, metode pembayaran, dan tanggal setiap top up tersimpan rapi.",
        icon: "receiptText",
      },
      {
        title: "Pengelolaan Saldo Lebih Aman",
        desc: "Saldo dipakai untuk aktivasi membership. Di sebagian perangkat, top up belum tersedia.",
        icon: "shield",
      },
    ],
  },
  {
    slug: "fitur-history",
    eyebrow: "Fitur History",
    headline: "Riwayat Jelas, Keputusan Bisnis Jadi Lebih Mudah!",
    sub: "Cek riwayat transaksi dengan mudah, semua tercatat rapi untuk kelancaran usaha Juragan.",
    heroImage: "/assets/fitur/fitur-history.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-history.webp" },
    cards: [
      {
        title: "Catatan Transaksi Lengkap",
        desc: "Top up dan pembelian membership tercatat otomatis beserta waktu dan nominalnya.",
        icon: "history",
      },
      {
        title: "Transparansi Keuangan",
        desc: "Saldo masuk dan keluar ditampilkan dengan warna berbeda agar mudah dibedakan.",
        icon: "wallet",
      },
      {
        title: "Kontrol Usaha Lebih Mudah",
        desc: "Riwayat yang jelas membantu Juragan memeriksa dan mengevaluasi keuangan usaha.",
        icon: "trending",
      },
      {
        title: "Riwayat Tersimpan Aman",
        desc: "Seluruh riwayat tersimpan di akun dan bisa dibuka kembali kapan saja.",
        icon: "shield",
      },
    ],
  },
  {
    slug: "fitur-tambah-outlet",
    eyebrow: "Fitur Tambah Outlet",
    headline: "Kelola Banyak Outlet Sekaligus, Bisnis Makin Maksimal!",
    sub: "Kelola banyak outlet dalam satu akun, praktis dan aman untuk mendukung bisnis Juragan tetap lancar.",
    heroImage: "/assets/fitur/fitur-tambah-outlet.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-tambah-outlet.webp" },
    cards: [
      {
        title: "Kelola Banyak Cabang Sekaligus",
        desc: "Semua cabang laundry bisa dikelola dari satu akun tanpa perlu berganti aplikasi.",
        icon: "store",
      },
      {
        title: "Perluas Jangkauan Usaha",
        desc: "Tambah outlet baru kapan saja saat bisnis Juragan berkembang.",
        icon: "building2",
      },
      {
        title: "Data Outlet Tercatat Rapi",
        desc: "Nama, kontak, dan lokasi setiap outlet tersimpan jelas dan mudah diperbarui.",
        icon: "fileText",
      },
      {
        title: "Kontrol Bisnis Lebih Efisien",
        desc: "Pantau performa seluruh outlet secara praktis dari satu tempat.",
        icon: "radar",
      },
    ],
  },
  {
    slug: "fitur-antar-jemput",
    eyebrow: "Fitur Antar Jemput",
    headline: "Jemput dan Antar Cucian, Tercatat Sekalian",
    sub: "Alamat dan biaya jemput atau antar dicatat langsung di dalam pesanan, tanpa catatan terpisah.",
    icon: "truck",
    heroImage: "/assets/fitur/fitur-antar-jemput.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-antar-jemput.webp" },
    cards: [
      {
        title: "Jemput, Antar, atau Keduanya",
        desc: "Aktifkan layanan jemput dan antar sesuai kebutuhan tiap pelanggan.",
        icon: "truck",
      },
      {
        title: "Alamat Tersimpan di Pesanan",
        desc: "Alamat jemput dan alamat antar dicatat terpisah pada setiap order.",
        icon: "mapPin",
      },
      {
        title: "Biaya Masuk ke Total",
        desc: "Biaya antar jemput ikut dihitung dalam tagihan. Kosongkan jika layanannya gratis.",
        icon: "receiptText",
      },
      {
        title: "Kabari Pelanggan via WhatsApp",
        desc: "Saat cucian siap, kirim pemberitahuan layanan antar ke WhatsApp pelanggan.",
        icon: "messageCircle",
      },
    ],
  },
  {
    slug: "fitur-qris",
    eyebrow: "Fitur QRIS",
    headline: "Terima Pembayaran QRIS Langsung dari Kasir",
    sub: "Kode QR dibuat sesuai nominal tagihan dan status pembayarannya diperbarui otomatis di aplikasi.",
    icon: "qrCode",
    heroImage: "/assets/fitur/fitur-qris.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-qris.webp" },
    cards: [
      {
        title: "QR Sesuai Nominal",
        desc: "Setiap pesanan punya QRIS dengan jumlah tagihan yang sudah terisi.",
        icon: "qrCode",
      },
      {
        title: "Status Terpantau Otomatis",
        desc: "Begitu pembayaran diterima, pesanan langsung tercatat lunas.",
        icon: "radar",
      },
      {
        title: "Bisa untuk Pelunasan",
        desc: "Sisa tagihan pesanan juga bisa dilunasi lewat QRIS.",
        icon: "wallet",
      },
      {
        title: "Referensi Pembayaran Tersimpan",
        desc: "Waktu bayar dan nomor referensi tampil setelah pembayaran berhasil.",
        icon: "shield",
      },
    ],
  },
];

export const FEATURE_PAGES_EN: FeaturePageSpec[] = [
  {
    ...FEATURE_PAGES_ID[0],
    eyebrow: "Service Features",
    headline: "Configure Transactions Faster and More Efficiently",
    sub: "Every transaction logs automatically to simplify cost control for your laundry outlet.",
    cards: [
      {
        ...FEATURE_PAGES_ID[0].cards[0],
        title: "More Flexible Service Setup",
        desc: "Customize wash-by-weight, ironing, and specialty packages tailored to your shop.",
      },
      {
        ...FEATURE_PAGES_ID[0].cards[1],
        title: "Recorded Fragrance Choices",
        desc: "Easily log customer perfume requests so every finished batch matches expectations.",
      },
      {
        ...FEATURE_PAGES_ID[0].cards[2],
        title: "Cleaner Itemized Garment Entry",
        desc: "Log shirts, pants, blankets, and delicate pieces clearly for accurate tracking.",
      },
      {
        ...FEATURE_PAGES_ID[0].cards[3],
        title: "Rack & Unit Management",
        desc: "Organize garments by shelf slot and price seamlessly by weight or per piece.",
      },
    ],
  },
  {
    ...FEATURE_PAGES_ID[1],
    eyebrow: "Order Features",
    headline: "Handle Incoming Orders Effortlessly",
    sub: "Log every customer order automatically for faster, cleaner, error-free counter operations.",
    cards: [
      {
        ...FEATURE_PAGES_ID[1].cards[0],
        title: "Automatic Order Logging",
        desc: "Every drop-off saves cleanly without handwritten tickets or spreadsheets.",
      },
      {
        ...FEATURE_PAGES_ID[1].cards[1],
        title: "Simpler Service Selection",
        desc: "Pick the service a customer needs quickly from the service list you have set up.",
      },
      {
        ...FEATURE_PAGES_ID[1].cards[2],
        title: "Faster, Accurate Billing",
        desc: "Totals calculate automatically including kilo rates, minimizing pricing mistakes.",
      },
      {
        ...FEATURE_PAGES_ID[1].cards[3],
        title: "Track Orders in Real Time",
        desc: "Check order stages anytime so owners and staff always know wash progress.",
      },
    ],
  },
  {
    ...FEATURE_PAGES_ID[2],
    eyebrow: "Customer Features",
    headline: "Save & Manage Customer Data Effortlessly",
    sub: "Organized customer records make search instant and repeat checkout much faster.",
    cards: [
      {
        ...FEATURE_PAGES_ID[2].cards[0],
        title: "Clean Customer Profiles",
        desc: "Names, phone numbers, addresses, and order counts organized in one database.",
      },
      {
        ...FEATURE_PAGES_ID[2].cards[1],
        title: "Complete Balance Visibility",
        desc: "Inspect unpaid dues, total spend, and payment statuses per customer.",
      },
      {
        ...FEATURE_PAGES_ID[2].cards[2],
        title: "Transparent Order History",
        desc: "Every customer receipt logs cleanly with date, amount, and notes.",
      },
      {
        ...FEATURE_PAGES_ID[2].cards[3],
        title: "Quick Balance & Profile Edits",
        desc: "Edit customer profiles or add deposit top-ups in just a few taps.",
      },
    ],
  },
  {
    ...FEATURE_PAGES_ID[3],
    eyebrow: "Staff Features",
    headline: "Managing Staff Accounts Made Simple",
    sub: "Add, organize, and control staff access quickly for confident shop supervision.",
    cards: [
      {
        ...FEATURE_PAGES_ID[3].cards[0],
        title: "Complete Staff Directory",
        desc: "Emails, join dates, and assigned roles organized clearly in one list.",
      },
      {
        ...FEATURE_PAGES_ID[3].cards[1],
        title: "Flexible Role Permissions",
        desc: "Create your own roles and choose which menus each staff member can access.",
      },
      {
        ...FEATURE_PAGES_ID[3].cards[2],
        title: "Feature Authorization Control",
        desc: "Restrict sensitive reports, financial totals, and voids to keep data safe.",
      },
      {
        ...FEATURE_PAGES_ID[3].cards[3],
        title: "Instant Staff Management",
        desc: "Add, update, or deactivate staff accounts directly from the app anytime.",
      },
    ],
  },
  {
    ...FEATURE_PAGES_ID[4],
    eyebrow: "Expense Features",
    headline: "Monitor Every Operational Cost Cleanly",
    sub: "Log expenses automatically so protecting outlet margins becomes second nature.",
    cards: [
      {
        ...FEATURE_PAGES_ID[4].cards[0],
        title: "Structured Expense Logging",
        desc: "Record detergent supplies, utilities, and ad-hoc shop costs in detail.",
      },
      {
        ...FEATURE_PAGES_ID[4].cards[1],
        title: "Daily, Weekly & Monthly Control",
        desc: "Review spending patterns across timeframes without digging through paper receipts.",
      },
      {
        ...FEATURE_PAGES_ID[4].cards[2],
        title: "Full Financial Transparency",
        desc: "Every cost entry preserves date, nominal value, and clear notes.",
      },
      {
        ...FEATURE_PAGES_ID[4].cards[3],
        title: "Accurate Profit Reporting",
        desc: "Clean cost tracking powers fast, trustworthy net profit statements.",
      },
    ],
  },
  {
    ...FEATURE_PAGES_ID[5],
    eyebrow: "Business Report Features",
    headline: "Business Reports Without Manual Spreadsheets",
    sub: "All cashier data saves automatically so financial and operational reports stay audit-ready.",
    cards: [
      {
        ...FEATURE_PAGES_ID[5].cards[0],
        title: "Unified Outlet Overview",
        desc: "Access every vital report from one menu to track business growth quickly.",
      },
      {
        ...FEATURE_PAGES_ID[5].cards[1],
        title: "Detailed Financial Analytics",
        desc: "Revenue, net profit, expenses, and deposits clearly compiled for sharp decisions.",
      },
      {
        ...FEATURE_PAGES_ID[5].cards[2],
        title: "Customer & Receivables Insights",
        desc: "Understand loyalty tiers and follow up on unpaid balances effortlessly.",
      },
      {
        ...FEATURE_PAGES_ID[5].cards[3],
        title: "Operational Efficiency Metrics",
        desc: "Spot top-selling services alongside daily outlet expense ratios.",
      },
    ],
  },
  {
    ...FEATURE_PAGES_ID[6],
    eyebrow: "Top Up Features",
    headline: "Easy Top-Ups, Smooth Daily Operations!",
    sub: "Top up your balance to activate or extend your outlet membership.",
    cards: [
      {
        ...FEATURE_PAGES_ID[6].cards[0],
        title: "Clear Transaction Statuses",
        desc: "Top up status is shown clearly, such as Awaiting payment, Paid, Expired, or Cancelled.",
      },
      {
        ...FEATURE_PAGES_ID[6].cards[1],
        title: "Better Payment Control",
        desc: "Pending top-ups can be resumed or cancelled cleanly in one tap.",
      },
      {
        ...FEATURE_PAGES_ID[6].cards[2],
        title: "Detailed Top-Up History",
        desc: "Amount, payment channel, and timestamps stay neatly logged.",
      },
      {
        ...FEATURE_PAGES_ID[6].cards[3],
        title: "Secure Balance Management",
        desc: "The balance is used to activate membership. Top up is not yet available on some devices.",
      },
    ],
  },
  {
    ...FEATURE_PAGES_ID[7],
    eyebrow: "History Features",
    headline: "Clear History Makes Business Decisions Easy!",
    sub: "Inspect transaction logs anytime with clean credit and debit breakdowns.",
    cards: [
      {
        ...FEATURE_PAGES_ID[7].cards[0],
        title: "Complete Log Coverage",
        desc: "Top-ups and membership renewals record automatically with full timestamps.",
      },
      {
        ...FEATURE_PAGES_ID[7].cards[1],
        title: "Color-Coded Cash Flow",
        desc: "Incoming and outgoing balances stand out visually for quick scanning.",
      },
      {
        ...FEATURE_PAGES_ID[7].cards[2],
        title: "Easier Outlet Audits",
        desc: "Detailed transaction logs simplify routine reconciliation and reviews.",
      },
      {
        ...FEATURE_PAGES_ID[7].cards[3],
        title: "Safely Archived Records",
        desc: "Your historical records stay accessible right inside your account anytime.",
      },
    ],
  },
  {
    ...FEATURE_PAGES_ID[8],
    eyebrow: "Add Outlet Features",
    headline: "Run Multiple Outlets Seamlessly From One App!",
    sub: "Manage every laundry branch under a single account as your business expands.",
    cards: [
      {
        ...FEATURE_PAGES_ID[8].cards[0],
        title: "Multi-Branch Centralization",
        desc: "Switch and supervise all branches without juggling separate apps or logins.",
      },
      {
        ...FEATURE_PAGES_ID[8].cards[1],
        title: "Scale Locations Anytime",
        desc: "Launch and onboard new branches whenever your business grows.",
      },
      {
        ...FEATURE_PAGES_ID[8].cards[2],
        title: "Organized Branch Directory",
        desc: "Branch names, contacts, and addresses stay clean and easy to update.",
      },
      {
        ...FEATURE_PAGES_ID[8].cards[3],
        title: "Unified Performance Oversight",
        desc: "Monitor every branch's daily metrics efficiently from one dashboard.",
      },
    ],
  },
  {
    slug: "fitur-antar-jemput",
    eyebrow: "Pickup & Delivery Features",
    headline: "Laundry Pickup and Delivery, Recorded With the Order",
    sub: "Pickup or delivery addresses and fees are saved inside the order, with no separate notes.",
    icon: "truck",
    heroImage: "/assets/fitur/fitur-antar-jemput.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-antar-jemput.webp" },
    cards: [
      {
        title: "Pickup, Delivery, or Both",
        desc: "Turn pickup and delivery on as each customer needs.",
        icon: "truck",
      },
      {
        title: "Addresses Saved on the Order",
        desc: "Pickup and delivery addresses are recorded separately on every order.",
        icon: "mapPin",
      },
      {
        title: "Fees Added to the Total",
        desc: "Pickup and delivery fees are included in the bill. Leave empty if free.",
        icon: "receiptText",
      },
      {
        title: "Notify Customers on WhatsApp",
        desc: "When laundry is ready, send a delivery notice to the customer on WhatsApp.",
        icon: "messageCircle",
      },
    ],
  },
  {
    slug: "fitur-qris",
    eyebrow: "QRIS Features",
    headline: "Accept QRIS Payments Right at the Cashier",
    sub: "A QR code is generated for the exact bill amount and the payment status updates automatically in the app.",
    icon: "qrCode",
    heroImage: "/assets/fitur/fitur-qris.webp",
    phoneMedia: { kind: "image", src: "/assets/layar/fitur-qris.webp" },
    cards: [
      {
        title: "QR With the Exact Amount",
        desc: "Every order gets a QRIS with the bill amount already filled in.",
        icon: "qrCode",
      },
      {
        title: "Automatic Status",
        desc: "Once payment is received, the order is marked as paid.",
        icon: "radar",
      },
      {
        title: "Works for Settlements",
        desc: "The remaining balance of an order can also be paid with QRIS.",
        icon: "wallet",
      },
      {
        title: "Payment Reference Saved",
        desc: "Payment time and reference number are shown after a successful payment.",
        icon: "shield",
      },
    ],
  },
];

export function getFeaturePages(locale: Locale): FeaturePageSpec[] {
  return locale === "en" ? FEATURE_PAGES_EN : FEATURE_PAGES_ID;
}

export function getFeaturePage(slug: string, locale: Locale): FeaturePageSpec | undefined {
  const list = getFeaturePages(locale);
  const normalized = slug.startsWith("fitur-") ? slug : `fitur-${slug}`;
  return list.find((item) => item.slug === slug || item.slug === normalized);
}

export type SolutionPageSpec = {
  slug: string;
  label: string;
  headline: string;
  desc: string;
  image: string;
  icon: FeatureIconKey;
  bullets: string[];
};

export const SOLUTIONS_DATA_ID: SolutionPageSpec[] = [
  {
    slug: "laundry-satuan",
    label: "Laundry Satuan",
    headline: "Fitur Manajemen Order Laundry Satuan",
    desc: "Catat setiap pakaian atau barang secara detail dengan harga dan layanan tambahan yang jelas, membuat transaksi lebih cepat, rapi, dan tanpa salah hitung.",
    image: "/assets/solusi/solusi-bisnis-satu.webp",
    icon: "shirt",
    bullets: [
      "Detail item cucian terinput jelas per potong pakaian",
      "Layanan satuan & dry clean dengan tarif per item",
      "Pilihan parfum & perlakuan khusus tercatat rapi",
      "Status pengerjaan order terpantau real-time",
    ],
  },
  {
    slug: "laundry-kiloan",
    label: "Laundry Kiloan",
    headline: "Laundry Kiloan Lebih Mudah dengan Status Order Real-Time",
    desc: "Nikmati kemudahan memantau cucian kiloan Juragan, dari proses penerimaan hingga selesai, semuanya tercatat otomatis dan dapat dipantau secara langsung tanpa ribet.",
    image: "/assets/solusi/solusi-bisnis-dua.webp",
    icon: "basket",
    bullets: [
      "Pengaturan layanan kiloan fleksibel, harga per kilogram jelas",
      "Rak penyimpanan tertata rapi agar cucian tidak tertukar",
      "Pilihan parfum pelanggan tersimpan di transaksi",
      "Struk digital otomatis terkirim ke WhatsApp pelanggan",
    ],
  },
  {
    slug: "laundry-koin",
    label: "Laundry Koin",
    headline: "Fitur Loyalty Laundry Koin dengan Reward Otomatis",
    desc: "Setiap pelanggan yang mencuci akan langsung mendapat poin otomatis, bisa ditukar dengan diskon atau bonus cuci gratis, bikin mereka betah dan makin sering balik lagi.",
    image: "/assets/solusi/solusi-bisnis-tiga.webp",
    icon: "coins",
    bullets: [
      "Pencatatan transaksi penggunaan mesin koin otomatis",
      "Saldo deposit & reward poin pelanggan tercatat rapi",
      "Pantau pengeluaran dan pemasukan harian real-time",
      "Laporan loyalitas membaca pelanggan paling setia",
    ],
  },
  {
    slug: "laundry-express",
    label: "Laundry Express",
    headline: "Tracking Cucian Mudah, Solusi Cerdas untuk Laundry Express",
    desc: "Semua tahapan cucian bisa dipantau langsung dari aplikasi, mengurangi salah komunikasi dan mempercepat layanan.",
    image: "/assets/solusi/solusi-bisnis-empat.webp",
    icon: "zap",
    bullets: [
      "Tarif dan estimasi pengerjaan kilat fleksibel",
      "Antrian & prioritas order terpantau kasir dan pemilik",
      "Struk digital & update status otomatis ke WhatsApp",
      "Analisa layanan express terlaris tersusun otomatis",
    ],
  },
  {
    slug: "laundry-hotel-bisnis",
    label: "Laundry Hotel & Bisnis",
    headline: "Praktis! Input Order Laundry Bisnis Skala Besar dalam 1 Nota",
    desc: "Input order laundry besar hingga ratusan juta cukup dengan 1 nota praktis dan cocok untuk laundry hotel & bisnis.",
    image: "/assets/solusi/solusi-bisnis-lima.webp",
    icon: "building2",
    bullets: [
      "Input order volume besar hingga ratusan juta dalam 1 nota",
      "Deposit dan membership untuk pelanggan korporasi/kos",
      "Laporan piutang pelanggan menjaga tagihan tetap terkawal",
      "Pantau banyak cabang outlet dari mana saja secara jarak jauh",
    ],
  },
  {
    slug: "laundry-self-service",
    label: "Laundry Self Service Hybrid",
    headline: "Laporan Keuangan Otomatis, Bisnis Self-Service Lebih Terkontrol",
    desc: "Setiap transaksi tercatat otomatis, lengkap dengan pemasukan harian hingga bulanan.",
    image: "/assets/solusi/solusi-bisnis-enam.webp",
    icon: "package",
    bullets: [
      "Mendukung layanan cuci mandiri maupun titip proses (hybrid)",
      "Transaksi kasir terekam otomatis tanpa rekap manual",
      "Potong saldo deposit pelanggan dengan praktis di kasir",
      "Laporan penjualan, pengeluaran, & laba tersusun sendiri",
    ],
  },
];

export const SOLUTIONS_DATA_EN: SolutionPageSpec[] = [
  {
    ...SOLUTIONS_DATA_ID[0],
    label: "Per-Item Laundry",
    headline: "Per-Item Laundry Order Management",
    desc: "Log every garment in detail with transparent per-piece pricing and add-on treatments for fast, error-free checkout.",
    bullets: [
      "Detailed per-garment logging for every incoming order",
      "Dedicated per-item & dry-clean pricing tiers",
      "Fragrance preferences and care notes neatly recorded",
      "Real-time progress tracking from intake to pickup",
    ],
  },
  {
    ...SOLUTIONS_DATA_ID[1],
    label: "Kilo Laundry",
    headline: "Smarter Kilo Laundry with Real-Time Order Status",
    desc: "Track kilo laundry runs effortlessly from intake to completion—everything logs automatically and stays visible live.",
    bullets: [
      "Flexible weight-based pricing rules per kilogram",
      "Clean storage rack mapping so loads never swap",
      "Saved customer scent choices on each order",
      "Automated digital receipts delivered via WhatsApp",
    ],
  },
  {
    ...SOLUTIONS_DATA_ID[2],
    label: "Coin Laundry",
    headline: "Coin Laundry Loyalty Features with Automated Rewards",
    desc: "Reward loyal customers automatically with points redeemable for discounts or free wash cycles to boost repeat visits.",
    bullets: [
      "Automated logging across coin & token machines",
      "Clean customer deposit & loyalty point balances",
      "Real-time daily income and supply expense checks",
      "Customer loyalty insights straight from transaction data",
    ],
  },
  {
    ...SOLUTIONS_DATA_ID[3],
    label: "Express Laundry",
    headline: "Easy Laundry Tracking for Fast-Turnaround Express Shops",
    desc: "Monitor every wash stage directly inside the app to eliminate miscommunication and accelerate turnaround.",
    bullets: [
      "Flexible express pricing tiers and deadlines",
      "Priority order status visible to staff and owners",
      "Instant WhatsApp digital receipt delivery",
      "Automated analytics on best-selling express packages",
    ],
  },
  {
    ...SOLUTIONS_DATA_ID[4],
    label: "Hotel & Business Laundry",
    headline: "High-Volume Commercial & Hotel Laundry on One Single Receipt",
    desc: "Log large-scale commercial or hotel laundry orders in one clean invoice tailored for B2B operations.",
    bullets: [
      "Handle large-value B2B & linen batches in a single receipt",
      "Corporate deposits and recurring billing accounts",
      "Receivables tracking so unpaid invoices stay visible",
      "Manage multiple branches remotely from anywhere",
    ],
  },
  {
    ...SOLUTIONS_DATA_ID[5],
    label: "Hybrid Self-Service Laundry",
    headline: "Automated Financials for Total Self-Service Control",
    desc: "Every transaction records automatically—from daily cashier flow to monthly profit and expense recaps.",
    bullets: [
      "Built for both walk-in self-service and hybrid drop-offs",
      "Zero manual spreadsheets—cashier entries sync live",
      "Fast deposit balance deductions per visit",
      "Sales, expenses, and net profit reports built automatically",
    ],
  },
];

export function getSolutionPages(locale: Locale): SolutionPageSpec[] {
  return locale === "en" ? SOLUTIONS_DATA_EN : SOLUTIONS_DATA_ID;
}

export function getSolutionPage(slug: string, locale: Locale): SolutionPageSpec | undefined {
  const list = getSolutionPages(locale);
  const normalized = slug.startsWith("laundry-") ? slug : `laundry-${slug}`;
  return list.find((item) => item.slug === slug || item.slug === normalized);
}
