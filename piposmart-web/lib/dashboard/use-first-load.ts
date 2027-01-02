import { useState } from "react";

/**
 * True hanya saat data pertama kali dimuat. Saat filter diganti, isi lama tetap
 * tampil sampai data baru datang, sehingga tinggi halaman tidak naik-turun.
 */
export function useFirstLoad(loading: boolean): boolean {
  const [done, setDone] = useState(!loading);
  if (!done && !loading) setDone(true);
  return !done && loading;
}
