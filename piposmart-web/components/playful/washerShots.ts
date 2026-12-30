// Isi layar HP di section mesin cuci. Untuk mengganti gambar: timpa file di
// public/assets/layar/ (screenshot polos tanpa bingkai HP, rasio sekitar 9:19.5),
// atau ubah nama di bawah.
const shot = (name: string) => `/assets/layar/fitur-${name}.webp`;

const layanan = shot("layanan");
const pesanan = shot("pesanan");
const laporan = shot("laporan-usaha");
const pelanggan = shot("pelanggan");
const pengeluaran = shot("pengeluaran");
const karyawan = shot("karyawan");

/** `cover` tampil saat semua baris tertutup, `rows` mengikuti urutan baris fitur. */
export const WASHER_SHOTS: Record<string, { cover: string; rows: string[] }> = {
  layanan: { cover: layanan, rows: [layanan, layanan, layanan, layanan] },
  kasir: { cover: pesanan, rows: [laporan, pesanan, pesanan, karyawan] },
  deposit: { cover: pelanggan, rows: [pelanggan, laporan, pelanggan, laporan] },
  laporan: { cover: laporan, rows: [laporan, pengeluaran, laporan, laporan] },
};
