export function extractDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function formatThousands(raw: string): string {
  const digits = extractDigits(raw);
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function toRupiahString(raw: string): string {
  const formatted = formatThousands(raw);
  return formatted ? `Rp${formatted}` : "";
}

const PERIOD_EN_MAP: Record<string, string> = {
  "/ Tahun": "/ Year",
  "/ 2 Tahun": "/ 2 Years",
  "/ 6 Bulan": "/ 6 Months",
  "/ Bulan": "/ Month",
};

const CTA_EN_MAP: Record<string, string> = {
  "Berlangganan Sekarang": "Subscribe Now",
  Berlangganan: "Subscribe",
  "Coba Gratis 14 Hari": "Try Free 14 Days",
  "Hubungi Kami": "Contact Us",
};

export const EXACT_ID_TO_EN: Record<string, string> = {
  "Untuk mulai beralih dari rekap manual": "For transitioning away from manual spreadsheets",
  "Untuk operasional yang makin ramai": "For busy daily laundry operations",
  "Untuk laundry yang terus bertumbuh": "For fast-growing & multi-branch laundries",
  "Transaksi sepuasnya": "Unlimited transactions",
  "Pantau Status Orderan Secara Real-Time": "Real-time order status tracking",
  "Penambahan Karyawan Maksimal 3 Akun & Otorisasi Akses Fitur": "Up to 3 staff accounts with feature permissions",
  "Penambahan Karyawan Maksimal 5 Akun & Otorisasi Akses Fitur": "Up to 5 staff accounts with feature permissions",
  "Unlimited Penambahan Akun Karyawan & Otorisasi Akses Fitur": "Unlimited staff accounts with feature permissions",
  "Laporan Penjualan, Pelanggan, Pengeluaran, Keuntungan": "Sales, customer, expense & profit reports",
  "Mendapatkan semua Fitur Basic dengan tambahan:": "All Basic features plus:",
  "Mendapatkan semua Fitur Business dengan tambahan:": "All Business features plus:",
  "Laporan Omset & Analisis Kinerja Penjualan": "Revenue & sales performance analytics",
  "Laporan Deposit & Membership": "Deposit & membership reports",
  "Kirim Struk Fisik & Digital via Whatsapp": "Print physical receipts & send digital receipts via WhatsApp",
  "Laporan Loyalitas Pelanggan": "Customer loyalty report",
  "Laporan Perhitungan Gaji Karyawan": "Staff payroll calculation report",
  "Laporan Transaksi Pengerjaan Karyawan": "Staff task completion report",
  "Laporan Inventory": "Inventory report",
  "Laporan Piutang Pelanggan": "Customer receivables report",
};

const TERM_REPLACEMENTS: [RegExp, string][] = [
  [/\bMendapatkan semua Fitur\b/gi, "Includes all Features from"],
  [/\bdengan tambahan\b/gi, "plus"],
  [/\bLaporan\b/gi, "Report"],
  [/\bPenjualan\b/gi, "Sales"],
  [/\bPelanggan\b/gi, "Customers"],
  [/\bPengeluaran\b/gi, "Expenses"],
  [/\bKeuntungan\b/gi, "Profit"],
  [/\bKaryawan\b/gi, "Staff"],
  [/\bTransaksi\b/gi, "Transactions"],
  [/\bMaksimal\b/gi, "Up to"],
  [/\bAkun\b/gi, "Accounts"],
  [/\bOtorisasi Akses Fitur\b/gi, "Feature Access Permissions"],
  [/\bPerbulan\b/gi, "per month"],
  [/\bper bulan\b/gi, "/ month"],
  [/\bper tahun\b/gi, "/ year"],
  [/\bGratis\b/gi, "Free"],
];

export function translatePeriodToEn(period: string): string {
  const trimmed = period.trim();
  if (!trimmed) return "";
  if (PERIOD_EN_MAP[trimmed]) return PERIOD_EN_MAP[trimmed];
  return trimmed.replace(/Tahun/gi, "Year").replace(/Bulan/gi, "Month");
}

export function translateCtaToEn(cta: string): string {
  const trimmed = cta.trim();
  if (!trimmed) return "Subscribe Now";
  return CTA_EN_MAP[trimmed] ?? trimmed;
}

export function translateMonthlyEqToEn(monthlyEq: string): string {
  const trimmed = monthlyEq.trim();
  if (!trimmed) return "";
  return trimmed
    .replace(/^Setara\s+/i, "Equivalent to ")
    .replace(/\bper bulan\b/gi, "/ month")
    .replace(/\bper tahun\b/gi, "/ year")
    .replace(/(Rp\d+)\.(\d{3})(?:\.(\d{3}))?/g, (_m, a, b, c) => (c ? `${a},${b},${c}` : `${a},${b}`));
}

export function translateLineDeterministic(line: string): string {
  const trimmed = line.trim();
  if (!trimmed) return "";
  if (EXACT_ID_TO_EN[trimmed]) return EXACT_ID_TO_EN[trimmed];
  let out = trimmed;
  for (const [pattern, replacement] of TERM_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export type PlanIndonesianInput = {
  subtitle: string;
  period: string;
  monthly_eq: string;
  bullets: string;
  cta_label: string;
};

export type PlanEnglishOutput = {
  subtitle_en: string;
  period_en: string;
  monthly_eq_en: string;
  bullets_en: string;
  cta_label_en: string;
};

export function translatePlanDeterministic(input: PlanIndonesianInput): PlanEnglishOutput {
  const bulletLines = input.bullets
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map(translateLineDeterministic);

  return {
    subtitle_en: translateLineDeterministic(input.subtitle),
    period_en: translatePeriodToEn(input.period),
    monthly_eq_en: translateMonthlyEqToEn(input.monthly_eq),
    bullets_en: bulletLines.join("\n"),
    cta_label_en: translateCtaToEn(input.cta_label),
  };
}
