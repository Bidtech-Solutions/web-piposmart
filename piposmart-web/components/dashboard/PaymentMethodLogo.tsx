"use client";

import { useEffect, useState } from "react";

/**
 * Logo resmi Bank, E-Wallet, QRIS, dan Tunai yang disalin 1:1 dari aset mobile
 * (`app/lib/core/utils/payment_asset_util.dart` -> `/images/payments/*.webp`).
 */

export function resolvePaymentLogoPath(name?: string | null): {
  src: string;
  alt: string;
  isCategoryIcon: boolean;
} {
  const raw = (name ?? "").trim();
  const s = raw.toLowerCase();

  // Bank resmi
  if (s.includes("bca")) return { src: "/images/payments/bca.webp", alt: "BCA", isCategoryIcon: false };
  if (s.includes("mandiri")) return { src: "/images/payments/mandiri-wide.webp", alt: "Mandiri", isCategoryIcon: false };
  if (s.includes("bni")) return { src: "/images/payments/bni.webp", alt: "BNI", isCategoryIcon: false };
  if (s.includes("bri") || s.includes("rakyat indonesia")) {
    return { src: "/images/payments/bri.webp", alt: "BRI", isCategoryIcon: false };
  }
  if (s.includes("bsi") || s.includes("syariah")) {
    return { src: "/images/payments/bsi.webp", alt: "BSI", isCategoryIcon: false };
  }
  if (s.includes("cimb")) return { src: "/images/payments/cimb.webp", alt: "CIMB Niaga", isCategoryIcon: false };

  // E-Wallet resmi
  if (s.includes("gopay")) return { src: "/images/payments/gopay.webp", alt: "GoPay", isCategoryIcon: false };
  if (s.includes("ovo")) return { src: "/images/payments/ovo.webp", alt: "OVO", isCategoryIcon: false };
  if (s.includes("dana")) return { src: "/images/payments/dana.webp", alt: "DANA", isCategoryIcon: false };
  if (s.includes("shopee") || s.includes("spay")) {
    return { src: "/images/payments/shope-pay.webp", alt: "ShopeePay", isCategoryIcon: false };
  }
  if (s.includes("linkaja") || s.includes("link aja")) {
    return { src: "/images/payments/link-aja.webp", alt: "LinkAja", isCategoryIcon: false };
  }
  if (s.includes("seabank")) return { src: "/images/payments/seabnk.webp", alt: "SeaBank", isCategoryIcon: false };

  // Kategori umum
  if (s.includes("qris")) return { src: "/images/payments/qris.webp", alt: "QRIS", isCategoryIcon: false };
  if (s.includes("transfer") || s.includes("bank") || s.includes("va") || s.includes("virtual")) {
    return { src: "/images/payments/icon_bank.webp", alt: "Transfer Bank", isCategoryIcon: true };
  }
  if (s.includes("e-wallet") || s.includes("ewallet") || s.includes("dompet")) {
    return { src: "/images/payments/icon_Ewallet.webp", alt: "E-Wallet", isCategoryIcon: true };
  }

  return { src: "/images/payments/icon_cash.webp", alt: raw || "Tunai", isCategoryIcon: true };
}

// Nama metode (mis. "Transfer Bank") -> nama bank rekeningnya (mis. "Mandiri"),
// diambil sekali per muat halaman. Pindah outlet memuat ulang halaman.
let bankNamesRequest: Promise<Record<string, string>> | null = null;

function loadBankNames(): Promise<Record<string, string>> {
  bankNamesRequest ??= fetch("/dashboard/api/payment-methods", { credentials: "same-origin" })
    .then((res) => (res.ok ? res.json() : null))
    .then((body: { data?: unknown } | null) => {
      const map: Record<string, string> = {};
      for (const row of Array.isArray(body?.data) ? (body.data as Record<string, unknown>[]) : []) {
        const method = String(row.Nama ?? row.nama ?? "").trim().toLowerCase();
        const bank = String(row.NamaBank ?? row.bank_name ?? "").trim();
        if (method && bank) map[method] = bank;
      }
      return map;
    })
    .catch(() => {
      bankNamesRequest = null;
      return {};
    });
  return bankNamesRequest;
}

export default function PaymentMethodLogo({
  name,
  size = "md",
  className = "",
}: {
  name?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [bankNames, setBankNames] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    void loadBankNames().then((map) => {
      if (alive) setBankNames(map);
    });
    return () => {
      alive = false;
    };
  }, []);

  const bank = bankNames[(name ?? "").trim().toLowerCase()];
  const { src, alt, isCategoryIcon } = resolvePaymentLogoPath(bank ? `${name} ${bank}` : name);
  // Kotak seragam supaya semua metode sejajar.
  const boxCls =
    size === "sm" ? "h-8 w-11 rounded-lg" : size === "lg" ? "h-12 w-16 rounded-xl" : "h-10 w-13 rounded-xl";
  // Logo memenuhi kotak; ikon kategori (persegi) diberi jarak lebih agar tidak penuh.
  const padCls = isCategoryIcon ? "p-1.5" : "p-1";

  return (
    <span
      className={`payment-logo-chip inline-flex shrink-0 items-center justify-center overflow-hidden border border-slate-200/85 bg-white shadow-2xs ${boxCls} ${padCls} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="h-full w-full object-contain"
      />
    </span>
  );
}
