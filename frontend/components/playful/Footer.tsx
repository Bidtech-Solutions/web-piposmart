"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import type { Locale } from "@/i18n";
import { setLocale } from "@/lib/actions";
import BlurText from "./react-bits/BlurText";
import { LINKS } from "./siteData";

export default function Footer({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isEn = locale === "en";

  const [openCol, setOpenCol] = useState<string | null>(null);

  // Judul kolom: teks biasa di desktop, tombol buka-tutup di mobile.
  const colHead = (id: string, label: string) => (
    <h3>
      <span className="kaki-h">{label}</span>
      <button
        type="button"
        className="kaki-acc"
        aria-expanded={openCol === id}
        onClick={() => setOpenCol(openCol === id ? null : id)}
      >
        {label}
        <span aria-hidden="true">{openCol === id ? "−" : "+"}</span>
      </button>
    </h3>
  );

  const changeLocale = (next: Locale) => {
    if (next === locale) return;
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  };

  return (
    <footer className="kaki kaki-red" id="kontak">
      <div className="kaki-shell">
        <div className="kaki-top">
          <div className="kaki-left">
            <div className="kaki-socials" aria-label={isEn ? "Social media & channels" : "Media sosial & kontak"}>
              <a
                href="https://www.instagram.com/piposmart/"
                target="_blank"
                rel="noopener noreferrer"
                className="kaki-soc"
                aria-label="Instagram Piposmart"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href={LINKS.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="kaki-soc"
                aria-label="WhatsApp Piposmart"
              >
                <MessageCircle strokeWidth={1.8} aria-hidden="true" />
              </a>
              <a
                href={LINKS.youtubeTutorial}
                target="_blank"
                rel="noopener noreferrer"
                className="kaki-soc"
                aria-label="YouTube Piposmart"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="2.5" y="5" width="19" height="14" rx="4.5" />
                  <path d="m10 9 5.5 3-5.5 3V9Z" fill="currentColor" stroke="none" />
                </svg>
              </a>
            </div>

            <div className="kaki-info">
              <p>
                {isEn
                  ? "Laundry Cashier & Operations App"
                  : "Aplikasi Kasir & Operasional Laundry"}
                <br />
                Indonesia
              </p>
              <a href={LINKS.email}>support@piposmartlaundry.com</a>
              <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">
                (+62) 811-773-036
              </a>
            </div>

            <div className="kaki-lang" role="group" aria-label={isEn ? "Language" : "Pilih bahasa"}>
              <button
                type="button"
                className={locale === "id" ? "on" : undefined}
                disabled={isPending}
                onClick={() => changeLocale("id")}
              >
                ID
              </button>
              <button
                type="button"
                className={locale === "en" ? "on" : undefined}
                disabled={isPending}
                onClick={() => changeLocale("en")}
              >
                EN
              </button>
            </div>
          </div>

          <div className="kaki-cols">
            <nav aria-label={isEn ? "Menu links" : "Menu halaman"}>
              {colHead("menu", isEn ? "MENU" : "HALAMAN")}
              <ul>
                <li>
                  <Link href="/">{isEn ? "Home" : "Beranda"}</Link>
                </li>
                <li>
                  <Link href="/fitur">{isEn ? "Features" : "Fitur"}</Link>
                </li>
                <li>
                  <Link href="/harga">{isEn ? "Pricing" : "Harga"}</Link>
                </li>
                <li>
                  <Link href="/solusi">{isEn ? "Solutions" : "Solusi Bisnis"}</Link>
                </li>
              </ul>
            </nav>

            <nav aria-label={isEn ? "Explore links" : "Eksplorasi layanan"}>
              {colHead("explore", isEn ? "EXPLORE" : "LAYANAN")}
              <ul>
                <li>
                  <Link href="/artikel">{isEn ? "Articles" : "Artikel"}</Link>
                </li>
                <li>
                  <Link href="/artikel?cat=promo">{isEn ? "Promos" : "Promo"}</Link>
                </li>
                <li>
                  <Link href="/kemitraan">{isEn ? "Partnership" : "Kemitraan"}</Link>
                </li>
                <li>
                  <Link href="/harga#bundle">{isEn ? "POS Bundles" : "Bundle Kasir"}</Link>
                </li>
              </ul>
            </nav>

            <nav aria-label={isEn ? "Support links" : "Dukungan dan panduan"}>
              {colHead("support", isEn ? "SUPPORT" : "PANDUAN")}
              <ul>
                <li>
                  <Link href="/bantuan">{isEn ? "Help Center" : "Pusat Bantuan"}</Link>
                </li>
                <li>
                  <Link href="/snk/terms">{isEn ? "Terms & Conditions" : "Syarat & Ketentuan"}</Link>
                </li>
                <li>
                  <Link href="/snk/privacy-policy">{isEn ? "Privacy Policy" : "Kebijakan Privasi"}</Link>
                </li>
                <li>
                  <a href={LINKS.guideBook} target="_blank" rel="noopener noreferrer">
                    {isEn ? "Manual Book" : "Buku Panduan"}
                  </a>
                </li>
                <li>
                  <a href={LINKS.whatsappTutorial} target="_blank" rel="noopener noreferrer">
                    {isEn ? "WA Channel" : "Saluran WhatsApp"}
                  </a>
                </li>
                <li>
                  <a href={LINKS.whatsappDemo} target="_blank" rel="noopener noreferrer">
                    {isEn ? "Schedule Demo" : "Jadwalkan Demo"}
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="kaki-divider">
          <span className="kaki-line" aria-hidden="true" />
          <a className="kaki-pill" href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
            {isEn ? "Get Started" : "Mulai Gratis"}
          </a>
        </div>

        <div className="kaki-bottom">
          <div>
            <p className="kaki-desc">
              {isEn
                ? "From kilo wash-and-fold to multi-branch outlets, Piposmart keeps orders, customer deposits, and seven automatic financial reports organized."
                : "Dari laundry kiloan hingga jaringan multi-outlet, Piposmart menjaga transaksi kasir, deposit pelanggan, dan tujuh laporan keuangan tetap rapi otomatis."}
            </p>
            <p className="kaki-license">
              {isEn
                ? "Official Piposmart Application Usage License · PT Piposmart Digital Indonesia."
                : "Lisensi Penggunaan Resmi Aplikasi Kasir Laundry Piposmart · PT Piposmart Digital Indonesia."}
            </p>
          </div>

          <div className="kaki-legal">
            <Link href="/snk/terms">
              {isEn ? "TERMS & CONDITIONS" : "SYARAT & KETENTUAN"}
            </Link>
            <Link href="/snk/privacy-policy">
              {isEn ? "PRIVACY POLICY" : "KEBIJAKAN PRIVASI"}
            </Link>
            <a href={LINKS.guideBook} target="_blank" rel="noopener noreferrer">
              {isEn ? "MANUAL BOOK" : "BUKU PANDUAN"}
            </a>
            <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">
              {isEn ? "CONTACT SUPPORT" : "HUBUNGI KAMI"}
            </a>
          </div>
        </div>

        <div className="kaki-copyright">
          <span>
            {isEn
              ? "Copyright © 2026 PT Piposmart Digital Indonesia. All rights reserved."
              : "Copyright © 2026 PT Piposmart Digital Indonesia. Seluruh hak cipta dilindungi."}
          </span>
        </div>
      </div>

      <div className="kaki-nama" aria-hidden="true">
        <BlurText
          text="Piposmart"
          animateBy="letters"
          direction="bottom"
          trigger="view"
          threshold={0.35}
          delay={55}
          stepDuration={0.4}
          blur={14}
          distance={46}
        />
      </div>
    </footer>
  );
}
