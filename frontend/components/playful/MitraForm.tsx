"use client";

import { useState, type FormEvent } from "react";

import type { Locale } from "@/i18n";

export default function MitraForm({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const [nama, setNama] = useState("");
  const [kota, setKota] = useState("");
  const [jenis, setJenis] = useState("Mitra outlet laundry");
  const [pesan, setPesan] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const n = nama.trim();
    const k = kota.trim();
    const p = pesan.trim();
    const teks =
      "Halo Piposmart, saya " +
      (n || "(nama)") +
      (k ? " dari " + k : "") +
      ". Saya berminat jadi mitra Piposmart (" +
      jenis +
      ")." +
      (p ? " " + p : "") +
      " Mohon info kemitraannya.";
    window.open("https://wa.me/62811773036?text=" + encodeURIComponent(teks), "_blank", "noopener");
  };

  return (
    <form className="mitra-form" id="mitra-form" onSubmit={handleSubmit}>
      <label>
        {isEn ? "Name" : "Nama"}
        <input
          id="mitra-nama"
          type="text"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder={isEn ? "Your name or business name" : "Nama juragan atau nama usaha"}
          autoComplete="name"
        />
      </label>

      <label>
        {isEn ? "City" : "Kota"}
        <input
          id="mitra-kota"
          type="text"
          value={kota}
          onChange={(e) => setKota(e.target.value)}
          placeholder={isEn ? "Your business city" : "Kota usaha juragan"}
          autoComplete="address-level2"
        />
      </label>

      <label>
        {isEn ? "Partnership Type" : "Jenis kemitraan"}
        <select id="mitra-jenis" value={jenis} onChange={(e) => setJenis(e.target.value)}>
          <option value="Mitra outlet laundry">{isEn ? "Laundry outlet partner" : "Mitra outlet laundry"}</option>
          <option value="Mitra penjualan / agen">{isEn ? "Sales partner / agent" : "Mitra penjualan / agen"}</option>
          <option value="Mitra perangkat kasir">{isEn ? "POS hardware partner" : "Mitra perangkat kasir"}</option>
          <option value="Lainnya">{isEn ? "Other" : "Lainnya"}</option>
        </select>
      </label>

      <label>
        {isEn ? "Tell us briefly" : "Ceritakan singkat"}
        <textarea
          id="mitra-pesan"
          rows={3}
          value={pesan}
          onChange={(e) => setPesan(e.target.value)}
          placeholder={
            isEn
              ? "Tell us about your current business and preferred collaboration"
              : "Usaha juragan sekarang seperti apa, dan mau kerja sama dalam bentuk apa"
          }
        />
      </label>

      <button type="submit">{isEn ? "Send via WhatsApp" : "Kirim lewat WhatsApp"}</button>

      <p className="kecil">
        {isEn
          ? "Exact partnership terms are discussed directly with the Piposmart team via WhatsApp 0811-773-036."
          : "Syarat dan bentuk kemitraan pastinya dibicarakan langsung dengan tim Piposmart lewat WhatsApp 0811-773-036."}
      </p>
    </form>
  );
}
