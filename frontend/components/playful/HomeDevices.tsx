import { Calculator, Printer, ReceiptText } from "lucide-react";

import type { Locale } from "@/i18n";
import { DeviceCard } from "./DeviceCards";
import DeviceSlider from "./DeviceSlider";
import type { DeviceCatalogItem } from "./siteData";

const ICONS = [Calculator, Printer, ReceiptText];

const COPY = {
  id: {
    title: "Piposmart Juga Menyediakan",
    highlight: "Perangkat Laundry",
    lead: "Perangkat yang terhubung dengan Piposmart membantu Anda mencatat pesanan, mencetak struk, dan menjalankan operasional laundry dengan lebih praktis.",
    items: [
      ["Perangkat kasir", "Kelola transaksi laundry."],
      ["Printer Bluetooth", "Cetak struk dengan praktis."],
      ["Kertas thermal", "Lengkapi kebutuhan cetak struk."],
    ],
    art: "POS Android, printer thermal Bluetooth, dan gulungan kertas thermal",
  },
  en: {
    title: "Piposmart Also Provides",
    highlight: "Laundry Hardware",
    lead: "Devices that work with Piposmart help you record orders, print receipts, and run your laundry more easily.",
    items: [
      ["Cashier device", "Manage laundry transactions."],
      ["Bluetooth printer", "Print receipts with ease."],
      ["Thermal paper", "Keep your receipts printing."],
    ],
    art: "Android POS, Bluetooth thermal printer, and thermal paper rolls",
  },
};

/** Perangkat di beranda: penjelasan singkat, lalu carousel produk yang sama dengan halaman Harga. */
export default function HomeDevices({ devices, locale }: { devices: DeviceCatalogItem[]; locale: Locale }) {
  const copy = COPY[locale === "en" ? "en" : "id"];

  return (
    <section className="home-devices" id="perangkat" aria-labelledby="perangkat-judul">
      <div className="hd-inner">
        <h2 id="perangkat-judul" data-reveal>
          {copy.title} <span>{copy.highlight}</span>
        </h2>

        <div className="hd-art">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/foto-perangkat.webp" alt={copy.art} width={1200} height={900} loading="lazy" />
        </div>

        <div className="hd-body" data-reveal>
          <p className="hd-lead">{copy.lead}</p>
          <ul className="hd-list">
            {copy.items.map(([name, desc], i) => {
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
        <DeviceSlider locale={locale}>
          {devices.map((device) => (
            <DeviceCard key={device.id} device={device} locale={locale} />
          ))}
        </DeviceSlider>
      </div>
    </section>
  );
}
