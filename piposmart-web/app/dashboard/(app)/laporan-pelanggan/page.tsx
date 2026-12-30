import { redirect } from "next/navigation";

export default function LegacyLaporanPelangganRedirect() {
  redirect("/dashboard/laporan/pelanggan");
}
