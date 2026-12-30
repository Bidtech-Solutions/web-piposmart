import { redirect } from "next/navigation";

export default function DashboardLaporanIndexRedirect() {
  redirect("/dashboard/laporan/penjualan");
}
