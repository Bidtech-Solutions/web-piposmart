import Image from "next/image";
import { AlertCircle, ArrowRight, BadgeCheck, CircleSlash } from "lucide-react";

import { toneGradient } from "@/components/dashboard/SubscriptionQuickModal";
import { formatDateID } from "@/lib/dashboard/client";

type Access = {
  status: string;
  plan_code: string;
  plan_nama: string;
  features: string[];
  max_pegawai: number;
  expires_at: string | null;
  days_left: number;
  had_membership: boolean;
};

/** Kartu utama halaman Berlangganan: langsung menjawab "sudah berlangganan atau belum?". */
export default function SubscriptionStatusCard({
  access,
  outletName,
  onChoosePlan,
}: {
  access: Access | null;
  outletName: string;
  onChoosePlan: () => void;
}) {
  const active = access?.status === "ACTIVE";
  const trial = access?.status === "TRIAL";
  const days = Math.max(0, access?.days_left ?? 0);
  const soon = active && days <= 7;

  const badge = active
    ? { text: "Sudah berlangganan", icon: BadgeCheck, cls: "bg-emerald-500 text-white" }
    : trial || !access?.had_membership
      ? { text: "Belum berlangganan", icon: CircleSlash, cls: "bg-amber-400 text-[#3b2500]" }
      : { text: "Langganan berakhir", icon: AlertCircle, cls: "bg-[#fff] text-[#b91c1c]" };

  const tone = active
    ? toneGradient(access?.plan_code ?? "PRO")
    : trial
      ? "bg-[linear-gradient(135deg,#075985_0%,#0369a1_45%,#0ea5e9_100%)]"
      : "bg-[linear-gradient(135deg,#7f1d1d_0%,#b91c1c_50%,#ef4444_100%)]";

  const title = active ? `Paket ${access?.plan_nama}` : trial ? "Masa coba gratis" : "Paket tidak aktif";
  const note = active
    ? soon
      ? "Masa aktif hampir habis. Perpanjang sekarang supaya fitur tidak terputus."
      : "Semua fitur paket ini bisa dipakai di outlet Anda."
    : trial
      ? "Semua fitur bisa dicoba. Pilih paket sebelum masa coba habis."
      : "Transaksi dibatasi sampai Anda memilih paket.";

  const facts = [
    { label: "Sisa waktu", value: active || trial ? `${days} hari` : "Habis" },
    {
      label: active || trial ? "Berlaku sampai" : "Berakhir pada",
      value: access?.expires_at ? formatDateID(access.expires_at) : "-",
    },
    {
      label: "Karyawan",
      value: active ? (access?.max_pegawai ? `Hingga ${access.max_pegawai}` : "Tanpa batas") : trial ? "Masa coba" : "-",
    },
  ];
  const Icon = badge.icon;

  return (
    <div className={`relative h-full min-h-[224px] overflow-hidden rounded-3xl p-6 text-white shadow-lg ${tone}`}>
      {/* Sisi kiri digelapkan supaya tulisan putih tetap terbaca di atas warna emas/biru muda */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.42)_0%,rgba(0,0,0,0.22)_55%,transparent_85%)]" />
      <div className="absolute -right-10 -bottom-24 h-72 w-72 rounded-full bg-white/10" />
      <div className="absolute right-4 -bottom-16 h-48 w-48 rounded-full bg-white/10" />
      <Image
        src="/assets/dashboard/login/pipo-hero.webp"
        alt=""
        width={452}
        height={691}
        unoptimized
        className="pointer-events-none absolute right-7 -bottom-14 hidden h-[250px] w-auto select-none drop-shadow-[0_12px_18px_rgba(0,0,0,0.3)] sm:block"
      />

      <div className="relative z-10 flex h-full flex-col justify-between gap-5 sm:pr-48">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${badge.cls}`}>
              <Icon className="h-3.5 w-3.5" strokeWidth={2.6} />
              {badge.text}
            </span>
            {outletName && <span className="truncate text-xs font-semibold text-white/90">{outletName}</span>}
          </div>
          <h2 className="mt-3 font-heading text-[28px] leading-tight font-extrabold">{title}</h2>
          <p className="mt-1 max-w-md text-[13px] leading-relaxed font-medium text-white/90">{note}</p>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <dl className="flex flex-wrap gap-x-7 gap-y-2">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="text-[11px] font-medium text-white/85">{f.label}</dt>
                <dd className="text-[15px] font-extrabold tabular-nums">{f.value}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={onChoosePlan}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#fff] px-4 text-xs font-extrabold text-[#1e293b] transition hover:bg-[#f1f5f9] active:scale-[0.98]"
          >
            {active ? "Perpanjang paket" : "Pilih paket"}
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.6} />
          </button>
        </div>
      </div>
    </div>
  );
}
