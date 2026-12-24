import { DEVICES_LIST_FALLBACK, type DeviceCatalogItem } from "@/components/playful/siteData";
import type { Locale } from "@/i18n";
import type { Device } from "@/lib/api";

function fallbackDeviceImage(name: string): string {
  const low = name.toLowerCase();
  if (low.includes("pos")) return "/assets/perangkat-pos-android.webp";
  if (low.includes("printer")) return "/assets/perangkat-printer-bluetooth.webp";
  return "/assets/perangkat-kertas-thermal.webp";
}

function formatRupiahDec(amount: number): string {
  if (!amount || amount <= 0) return "Rp -";
  return `Rp ${amount.toLocaleString("id-ID")},00`;
}

/** Perangkat aktif dari API; daftar cadangan dipakai kalau API kosong atau mati. */
export function toDeviceCatalog(devices: Device[]): DeviceCatalogItem[] {
  const active = devices.filter((d) => d.active);
  if (active.length === 0) return DEVICES_LIST_FALLBACK;
  return active.map((d) => ({
    id: String(d.id),
    name: d.name,
    price: d.price,
    image: d.image_url || fallbackDeviceImage(d.name),
  }));
}

export function DeviceCard({
  device,
  locale,
}: {
  device: DeviceCatalogItem;
  locale: Locale;
}) {
  const isEn = locale === "en";
  const waHref = `https://wa.me/62811773036?text=${encodeURIComponent(
    isEn ? `Hello Piposmart, I want to buy ${device.name}` : `Halo Piposmart, saya mau beli ${device.name}`,
  )}`;

  return (
    <article className="device-card">
      <div className="device-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={device.image} alt={device.name} loading="lazy" />
      </div>
      <h3>{device.name}</h3>
      <p className="device-price">{formatRupiahDec(device.price)}</p>
      <a className="device-buy" href={waHref} target="_blank" rel="noopener noreferrer">
        {isEn ? "Buy Now" : "Beli Sekarang"}
      </a>
    </article>
  );
}
