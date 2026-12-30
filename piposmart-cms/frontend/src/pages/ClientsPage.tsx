import CollectionManager, { type CollectionConfig } from "@/components/CollectionManager";

const config: CollectionConfig = {
  resource: "customers",
  title: "Klien / Logo Mitra",
  description: "Foto klien laundry berlangganan yang tampil di beranda. Gunakan foto asli dari klien yang sudah memberi izin.",
  noun: "klien",
  imageKey: "photo_url",
  detailKey: "city",
  fields: [
    { key: "name", label: "Nama laundry / klien", type: "text", required: true, placeholder: "Contoh: Laundry Melati" },
    { key: "city", label: "Kota", type: "text", placeholder: "Contoh: Batam" },
    { key: "story", label: "Catatan internal", type: "textarea", placeholder: "Catatan internal admin (di situs hanya foto yang tampil)" },
    { key: "photo_url", label: "Foto / Logo", type: "image", required: true },
    { key: "sort_order", label: "Urutan tampil", type: "number", placeholder: "Contoh: 1" },
    { key: "consent", label: "Klien sudah mengizinkan fotonya ditampilkan", type: "checkbox", hint: "Wajib dicentang agar foto bisa tampil." },
    { key: "active", label: "Tampilkan di situs", type: "checkbox" },
  ],
};

export default function ClientsPage() {
  return <CollectionManager config={config} />;
}
