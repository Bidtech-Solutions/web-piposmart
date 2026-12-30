"use client";

import { useState, type FormEvent } from "react";

export default function MitraForm() {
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
        Nama
        <input
          id="mitra-nama"
          type="text"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Nama juragan atau nama usaha"
          autoComplete="name"
        />
      </label>

      <label>
        Kota
        <input
          id="mitra-kota"
          type="text"
          value={kota}
          onChange={(e) => setKota(e.target.value)}
          placeholder="Kota usaha juragan"
          autoComplete="address-level2"
        />
      </label>

      <label>
        Jenis kemitraan
        <select id="mitra-jenis" value={jenis} onChange={(e) => setJenis(e.target.value)}>
          <option value="Mitra outlet laundry">Mitra outlet laundry</option>
          <option value="Mitra penjualan / agen">Mitra penjualan / agen</option>
          <option value="Mitra perangkat kasir">Mitra perangkat kasir</option>
          <option value="Lainnya">Lainnya</option>
        </select>
      </label>

      <label>
        Ceritakan singkat
        <textarea
          id="mitra-pesan"
          rows={3}
          value={pesan}
          onChange={(e) => setPesan(e.target.value)}
          placeholder="Usaha juragan sekarang seperti apa, dan mau kerja sama dalam bentuk apa"
        />
      </label>

      <button type="submit">Kirim lewat WhatsApp</button>

      <p className="kecil">
        Syarat dan bentuk kemitraan pastinya dibicarakan langsung dengan tim Piposmart lewat WhatsApp 0811-773-036.
      </p>
    </form>
  );
}
