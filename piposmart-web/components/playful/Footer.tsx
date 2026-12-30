"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import BlurText from "./react-bits/BlurText";
import { LINKS } from "./siteData";

export default function Footer() {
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

  return (
    <footer className="kaki kaki-red" id="kontak">
      <div className="kaki-shell">
        <div className="kaki-top">
          <div className="kaki-left">
            <div className="kaki-socials" aria-label="Media sosial & kontak">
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
                Aplikasi Kasir & Operasional Laundry
                <br />
                Indonesia
              </p>
              <a href={LINKS.email}>support@piposmartlaundry.com</a>
              <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">
                (+62) 811-773-036
              </a>
            </div>
          </div>

          <div className="kaki-cols">
            <nav aria-label="Menu halaman">
              {colHead("menu", "HALAMAN")}
              <ul>
                <li>
                  <Link href="/">Beranda</Link>
                </li>
                <li>
                  <Link href="/fitur">Fitur</Link>
                </li>
                <li>
                  <Link href="/harga">Harga</Link>
                </li>
                <li>
                  <Link href="/solusi">Solusi Bisnis</Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Eksplorasi layanan">
              {colHead("explore", "LAYANAN")}
              <ul>
                <li>
                  <Link href="/artikel">Artikel</Link>
                </li>
                <li>
                  <Link href="/artikel?cat=promo">Promo</Link>
                </li>
                <li>
                  <Link href="/kemitraan">Kemitraan</Link>
                </li>
                <li>
                  <Link href="/harga#bundle">Bundle Kasir</Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Dukungan dan panduan">
              {colHead("support", "PANDUAN")}
              <ul>
                <li>
                  <Link href="/bantuan">Pusat Bantuan</Link>
                </li>
                <li>
                  <Link href="/snk/terms">Syarat & Ketentuan</Link>
                </li>
                <li>
                  <Link href="/snk/privacy-policy">Kebijakan Privasi</Link>
                </li>
                <li>
                  <a href={LINKS.guideBook} target="_blank" rel="noopener noreferrer">
                    Buku Panduan
                  </a>
                </li>
                <li>
                  <a href={LINKS.whatsappTutorial} target="_blank" rel="noopener noreferrer">
                    Saluran WhatsApp
                  </a>
                </li>
                <li>
                  <a href={LINKS.whatsappDemo} target="_blank" rel="noopener noreferrer">
                    Jadwalkan Demo
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="kaki-divider">
          <span className="kaki-line" aria-hidden="true" />
          <a className="kaki-pill" href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
            Mulai Gratis
          </a>
        </div>

        <div className="kaki-bottom">
          <div>
            <p className="kaki-desc">
              Dari laundry kiloan hingga jaringan multi-outlet, Piposmart menjaga transaksi kasir, deposit pelanggan, dan tujuh laporan keuangan tetap rapi otomatis.
            </p>
            <p className="kaki-license">
              Lisensi Penggunaan Resmi Aplikasi Kasir Laundry Piposmart · PT Piposmart Digital Indonesia.
            </p>
          </div>

          <div className="kaki-legal">
            <Link href="/snk/terms">SYARAT &amp; KETENTUAN</Link>
            <Link href="/snk/privacy-policy">KEBIJAKAN PRIVASI</Link>
            <a href={LINKS.guideBook} target="_blank" rel="noopener noreferrer">
              BUKU PANDUAN
            </a>
            <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">
              HUBUNGI KAMI
            </a>
          </div>
        </div>

        <div className="kaki-copyright">
          <span>© 2026 PT Piposmart Digital Indonesia. Seluruh hak cipta dilindungi.</span>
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
