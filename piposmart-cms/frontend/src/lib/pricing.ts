export function formatRupiah(amount: number): string {
  const n = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${n.toLocaleString("id-ID")}`;
}

/** Format digit string with Indonesian dot thousand separators (e.g. "798000" -> "798.000"). */
export function formatThousands(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Convert formatted digit string into stored Rupiah label ("798.000" -> "Rp 798.000"). */
export function toRupiahString(raw: string): string {
  const formatted = formatThousands(raw);
  return formatted ? `Rp ${formatted}` : "";
}
