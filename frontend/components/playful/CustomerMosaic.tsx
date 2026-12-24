"use client";

import { X } from "lucide-react";
import { useRef, useState, type TouchEvent } from "react";

import type { Locale } from "@/i18n";
import type { Customer } from "@/lib/api";
import { getLenisInstance } from "./SmoothScroll";

/** Foto pelanggan dari /admin/pelanggan, berjalan terus dan bisa diklik. Tanpa foto, section tidak tampil. */
export default function CustomerMosaic({ customers, locale }: { customers: Customer[]; locale: Locale }) {
  const isEn = locale === "en";
  const title = isEn ? "They already use Piposmart" : "Mereka Sudah Pakai Piposmart";
  const count = customers.length;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef(0);
  const byPointer = useRef(false);
  const [index, setIndex] = useState(0);
  const [opened, setOpened] = useState(false);
  if (count === 0) return null;
  const current = customers[index % count];

  // Pola bento berulang tiap 7 foto; dibulatkan ke kelipatan 7 supaya sambungan loop tidak berlubang,
  // dan minimal 14 supaya satu putaran selalu lebih lebar dari layar.
  const total = Math.max(14, Math.ceil(count / 7) * 7);
  const tiles = Array.from({ length: total }, (_, i) => i % count);

  const open = (i: number) => {
    setIndex(i);
    setOpened(true);
    dialogRef.current?.showModal();
    getLenisInstance()?.stop();
  };
  const step = (delta: number) => setIndex((i) => (i + delta + count) % count);
  const onTouchEnd = (e: TouchEvent) => {
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  };

  return (
    <section className="pelanggan" aria-labelledby="pelanggan-judul">
      <h2 id="pelanggan-judul">{title}</h2>
      <div className="pl-marquee">
        <div className={`pl-track${opened ? " is-paused" : ""}`} style={{ animationDuration: `${total * 4}s` }}>
          {[0, 1].map((copy) => (
            <ul className="pl-grid" key={copy} aria-hidden={copy === 1 || undefined}>
              {tiles.map((photo, i) => {
                const repeated = copy === 1 || i >= count;
                return (
                  <li key={i} aria-hidden={repeated || undefined}>
                    <button
                      type="button"
                      tabIndex={repeated ? -1 : undefined}
                      onClick={(e) => {
                        byPointer.current = e.detail > 0;
                        open(photo);
                      }}
                      aria-haspopup="dialog"
                      aria-label={`${isEn ? "View photo" : "Lihat foto"} ${photo + 1}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={customers[photo].photo_url} alt="" loading="lazy" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className="pl-dialog"
        aria-label={isEn ? "Photo" : "Foto"}
        data-lenis-prevent
        onClose={() => {
          setOpened(false);
          // Fokus yang kembali ke foto akan menahan animasi; dilepas kalau dibuka lewat klik, bukan keyboard.
          if (byPointer.current) (document.activeElement as HTMLElement | null)?.blur();
          getLenisInstance()?.start();
        }}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={onTouchEnd}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={current.photo_url} alt={current.name} />
        <button type="button" className="pl-close" onClick={() => dialogRef.current?.close()} aria-label={isEn ? "Close" : "Tutup"}>
          <X aria-hidden="true" />
        </button>
      </dialog>
    </section>
  );
}
