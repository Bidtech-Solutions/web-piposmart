"use client";

import { useEffect, useState } from "react";

import type { Locale } from "@/i18n";
import { LINKS } from "./siteData";

/** Tombol menempel di bawah layar mobile; tersembunyi selama layar ber-HP, mesin cuci, atau footer terlihat. */
export default function MobileDock({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const [show, setShow] = useState(false);

  useEffect(() => {
    const targets = ["hero", "selanjutnya", "fitur", "mesin", "kontak"]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const visible = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      setShow(visible.size === 0);
    }, { rootMargin: "-50% 0px 0px 0px" });
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className={show ? "m-dock on" : "m-dock"}>
      <a className="m-dock-ghost" href="#harga">
        {isEn ? "See Pricing" : "Lihat Harga"}
      </a>
      <a className="m-dock-solid" href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
        {isEn ? "Free Trial" : "Coba Gratis"}
      </a>
    </div>
  );
}
