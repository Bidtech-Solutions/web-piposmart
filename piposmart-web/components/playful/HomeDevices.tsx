import { Calculator, Printer, ReceiptText } from "lucide-react";

import { DeviceCard } from "./DeviceCards";
import DeviceSlider from "./DeviceSlider";
import type { DeviceCatalogItem } from "./siteData";

const ICONS = [Calculator, Printer, ReceiptText];

const ITEMS = [
  ["Perangkat kasir", "Kelola transaksi laundry."],
  ["Printer Bluetooth", "Cetak struk dengan praktis."],
  ["Kertas thermal", "Lengkapi kebutuhan cetak struk."],
] as const;

/** Perangkat di beranda: penjelasan singkat, lalu carousel produk yang sama dengan halaman Harga. */
export default function HomeDevices({ devices }: { devices: DeviceCatalogItem[] }) {
  return (
    <section className="home-devices" id="perangkat" aria-labelledby="perangkat-judul">
      <div className="hd-inner">
        <h2 id="perangkat-judul" data-reveal>
          Piposmart Juga Menyediakan <span>Perangkat Laundry</span>
        </h2>

        <div className="hd-art">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/foto-perangkat.webp"
            alt="POS Android, printer thermal Bluetooth, dan gulungan kertas thermal"
            width={1200}
            height={900}
            loading="lazy"
          />
        </div>

        <div className="hd-body" data-reveal>
          <p className="hd-lead">
            Perangkat yang terhubung dengan Piposmart membantu Anda mencatat pesanan, mencetak struk, dan menjalankan operasional laundry dengan lebih praktis.
          </p>
          <ul className="hd-list">
            {ITEMS.map(([name, desc], i) => {
              const Icon = ICONS[i];
              return (
                <li key={name}>
                  <Icon aria-hidden="true" strokeWidth={1.8} />
                  <div>
                    <h3>{name}</h3>
                    <p>{desc}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="hd-devices">
        <DeviceSlider>
          {devices.map((device) => (
            <DeviceCard key={device.id} device={device} />
          ))}
        </DeviceSlider>
      </div>
    </section>
  );
}
