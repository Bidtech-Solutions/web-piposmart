// Data harga (angka tidak diterjemahkan). Urutan paket = pricingPage.plans di kamus i18n.
export const plans = [
  { id: "basic", price: 858_000, originalPrice: 936_000, highlight: false },
  { id: "business", price: 1_298_000, originalPrice: 1_416_000, highlight: true },
  { id: "pro", price: 1_688_000, originalPrice: 2_016_000, highlight: false },
] as const;

// Urutan = pricingPage.devices.items. Gambar dipetakan di komponen.
export const devicePrices = [3_600_000, 399_000, 5_400, 3_800, 3_500] as const;

// Baris tabel perbandingan: [Basic, Business, Pro]. Urutan = pricingPage.compare.rows.
export const compareMatrix: readonly (readonly [boolean, boolean, boolean])[] = [
  [true, true, true],
  [true, true, true],
  [true, true, true],
  [true, true, true],
  [true, true, true],
  [true, true, true],
  [false, true, true],
  [false, true, true],
  [false, true, true],
  [false, false, true],
  [false, false, true],
  [false, false, true],
  [false, false, true],
  [false, false, true],
  [false, false, true],
];

const rupiah = new Intl.NumberFormat("id-ID");

export function formatRupiah(value: number) {
  return `Rp ${rupiah.format(value)}`;
}

export function formatThousands(input: string): string {
  const digits = input.replace(/\D+/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function toRupiahString(input: string): string {
  const formatted = formatThousands(input);
  return formatted ? `Rp${formatted}` : "";
}

export function discountPercent(price: number, original: number) {
  return Math.round(((original - price) / original) * 100);
}
