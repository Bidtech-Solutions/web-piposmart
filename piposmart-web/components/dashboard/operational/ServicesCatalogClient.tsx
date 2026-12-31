"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Layers,
  Percent,
  RefreshCw,
  Search,
  Shirt,
  Sparkles,
} from "lucide-react";

import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import {
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import {
  dashFetch,
  extractList,
  formatDateID,
  formatNumber,
  formatRp,
  pickNumber,
  pickString,
} from "@/lib/dashboard/client";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

type CatalogTab = "layanan" | "items" | "parfums" | "discounts";

type ServiceProduct = {
  id: string;
  nama: string;
  harga: number;
  satuan: string;
  durasi: number;
  durasiSatuan: string;
  minimalOrder: number;
};

type ServiceCategory = {
  id: string;
  nama: string;
  proses: string;
  products: ServiceProduct[];
};

type SimpleItem = { id: string; nama: string; status: number; harga?: number };

type DiscountItem = {
  id: string;
  nama: string;
  tipe: string;
  nilai: number;
  jadwalTipe: string;
  hari: string;
  mulai: string;
  akhir: string;
  status: number;
};

const HARI_LABEL: Record<string, string> = {
  "1": "Sen",
  "2": "Sel",
  "3": "Rab",
  "4": "Kam",
  "5": "Jum",
  "6": "Sab",
  "7": "Min",
};

export default function ServicesCatalogClient() {
  const [tab, setTab] = useState<CatalogTab>("layanan");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);

  const [services, setServices] = useState<ServiceCategory[]>([]);
  const [items, setItems] = useState<SimpleItem[]>([]);
  const [parfums, setParfums] = useState<SimpleItem[]>([]);
  const [discounts, setDiscounts] = useState<DiscountItem[]>([]);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [layRes, itemRes, prfRes, dskRes] = await Promise.all([
          dashFetch<unknown>("layanan"),
          dashFetch<unknown>("items").catch(() => null),
          dashFetch<unknown>("parfums").catch(() => null),
          dashFetch<unknown>("discounts").catch(() => null),
        ]);
        if (!alive) return;

        // Go API /layanan mengembalikan array Layanan dengan nested products[]
        const layList = extractList<Record<string, unknown>>(layRes).map((l, i) => {
          const prodsRaw = Array.isArray(l.products)
            ? (l.products as Record<string, unknown>[])
            : [];
          const products: ServiceProduct[] =
            prodsRaw.length > 0
              ? prodsRaw.map((p, pi) => ({
                  id: pickString(p, ["id", "jp_id"], `prod-${i}-${pi}`),
                  nama: pickString(p, ["nama", "jp_nama"], "Produk"),
                  harga: pickNumber(p, ["harga", "jp_harga"]),
                  satuan: pickString(p, ["satuan", "jp_satuan"], "Kg"),
                  durasi: pickNumber(p, ["durasi", "jp_durasi"]),
                  durasiSatuan: pickString(p, ["durasi_satuan", "jp_durasi_satuan"], "Hari"),
                  minimalOrder: pickNumber(p, ["minimal_order", "jp_minimal_order"]),
                }))
              : [
                  {
                    id: `flat-${i}`,
                    nama: pickString(l, ["nama", "lyn_nama"], "Layanan"),
                    harga: pickNumber(l, ["harga", "lyn_harga"]),
                    satuan: pickString(l, ["satuan", "lyn_satuan"], ""),
                    durasi: 0,
                    durasiSatuan: pickString(l, ["durasi", "lyn_durasi"], ""),
                    minimalOrder: 0,
                  },
                ];
          return {
            id: pickString(l, ["id", "ly_id"], `ly-${i}`),
            nama: pickString(l, ["nama", "ly_nama", "lyn_nama"], `Layanan ${i + 1}`),
            proses: pickString(l, ["proses", "ly_proses"], ""),
            products,
          };
        });
        setServices(layList);

        setItems(
          extractList<Record<string, unknown>>(itemRes).map((it, i) => ({
            id: pickString(it, ["id", "it_id"], `it-${i}`),
            nama: pickString(it, ["nama", "it_item", "itm_nama"], `Item ${i + 1}`),
            status:
              typeof it.status === "number"
                ? it.status
                : typeof it.it_status === "number"
                  ? it.it_status
                  : 1,
            harga: pickNumber(it, ["harga", "itm_harga"]) || undefined,
          })),
        );

        // Parfum struct Go tidak punya json tag -> key kapital Nama/Status/ID
        setParfums(
          extractList<Record<string, unknown>>(prfRes).map((pf, i) => ({
            id: pickString(pf, ["ID", "id", "pf_id"], `pf-${i}`),
            nama: pickString(pf, ["Nama", "nama", "prf_nama"], `Parfum ${i + 1}`),
            status:
              typeof pf.Status === "number"
                ? pf.Status
                : typeof pf.status === "number"
                  ? pf.status
                  : 1,
            harga: pickNumber(pf, ["harga", "prf_harga"]) || undefined,
          })),
        );

        setDiscounts(
          extractList<Record<string, unknown>>(dskRes).map((d, i) => ({
            id: pickString(d, ["id", "dis_id"], `dsk-${i}`),
            nama: pickString(d, ["nama", "dsk_nama", "dis_nama"], `Diskon ${i + 1}`),
            tipe: pickString(d, ["tipe", "dsk_tipe", "dis_jenis"], "Persen"),
            nilai: pickNumber(d, ["nilai", "dsk_nilai", "dis_nilai_diskon"]),
            jadwalTipe: pickString(d, ["jadwal_tipe"], "rentang_tanggal"),
            hari: pickString(d, ["hari"], ""),
            mulai: pickString(d, ["tanggal_mulai"], ""),
            akhir: pickString(d, ["tanggal_akhir"], ""),
            status:
              typeof d.status === "number"
                ? d.status
                : typeof d.dsk_status === "number"
                  ? d.dsk_status
                  : 1,
          })),
        );
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Gagal memuat katalog layanan.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [nonce]);

  const q = search.trim().toLowerCase();

  const filteredServices = useMemo(() => {
    if (!q) return services;
    return services
      .map((s) => ({
        ...s,
        products: s.products.filter(
          (p) =>
            s.nama.toLowerCase().includes(q) ||
            p.nama.toLowerCase().includes(q) ||
            p.satuan.toLowerCase().includes(q),
        ),
      }))
      .filter((s) => s.products.length > 0 || s.nama.toLowerCase().includes(q));
  }, [services, q]);

  const filteredItems = useMemo(
    () => (!q ? items : items.filter((i) => i.nama.toLowerCase().includes(q))),
    [items, q],
  );
  const filteredParfums = useMemo(
    () => (!q ? parfums : parfums.filter((p) => p.nama.toLowerCase().includes(q))),
    [parfums, q],
  );
  const filteredDiscounts = useMemo(
    () => (!q ? discounts : discounts.filter((d) => d.nama.toLowerCase().includes(q))),
    [discounts, q],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Layanan &amp; Harga
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Katalog layanan laundry beserta daftar produk, item satuan, pilihan parfum, dan promo
            diskon.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          aria-label="Muat ulang"
          className="flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand/40 hover:text-brand active:scale-95"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <SlidingSegmentedControl
          layoutId="catalog-tab"
          variant="white"
          options={[
            { id: "layanan", label: `Layanan (${services.length})` },
            { id: "items", label: `Item Satuan (${items.length})` },
            { id: "parfums", label: `Parfum (${parfums.length})` },
            { id: "discounts", label: `Diskon (${discounts.length})` },
          ]}
          value={tab}
          onChange={setTab}
        />

        <div className="relative min-w-[200px] sm:w-60">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari di katalog..."
            className="w-full rounded-xl border border-slate-200/90 bg-white py-1.5 pl-8 pr-3 text-xs shadow-2xs outline-none focus:border-brand"
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={3} withTable={false} />
      ) : tab === "layanan" ? (
        <MotionSection className="space-y-4">
          {filteredServices.length === 0 ? (
            <div className={`rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500 ${CARD_SHADOW_CLS}`}>
              Belum ada layanan yang sesuai.
            </div>
          ) : (
            filteredServices.map((svc) => (
              <section
                key={svc.id}
                className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-brand">
                      <Layers className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-extrabold text-slate-900">
                        {svc.nama}
                      </h2>
                      {svc.proses && (
                        <p className="text-[11px] font-medium text-slate-500">{svc.proses}</p>
                      )}
                    </div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                    {svc.products.length} paket
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  {svc.products.map((prod) => (
                    <div
                      key={prod.id}
                      className="rounded-xl border border-slate-200/75 bg-slate-50/50 p-3.5 text-xs"
                    >
                      <div className="font-heading text-sm font-extrabold text-slate-900">
                        {prod.nama}
                      </div>
                      <div className="mt-1 font-heading text-base font-extrabold tabular-nums text-brand">
                        {formatRp(prod.harga)}
                        {prod.satuan && (
                          <span className="ml-1 text-[11px] font-semibold text-slate-500">
                            / {prod.satuan}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500">
                        {(prod.durasi > 0 || prod.durasiSatuan) && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 shadow-2xs">
                            <Clock className="h-3 w-3 text-slate-400" />
                            {prod.durasi > 0 ? `${prod.durasi} ` : ""}
                            {prod.durasiSatuan}
                          </span>
                        )}
                        {prod.minimalOrder > 0 && (
                          <span className="rounded-md bg-white px-2 py-0.5 shadow-2xs">
                            Min. {prod.minimalOrder} {prod.satuan}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </MotionSection>
      ) : tab === "items" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((it) => (
            <div
              key={it.id}
              className={`dash-card-interactive flex items-center justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Shirt className="h-4 w-4" />
                </span>
                <div>
                  <div className="font-heading text-sm font-extrabold text-slate-900">{it.nama}</div>
                  {it.harga ? (
                    <div className="text-xs font-bold tabular-nums text-brand">
                      {formatRp(it.harga)}
                    </div>
                  ) : null}
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  it.status === 1 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                }`}
              >
                {it.status === 1 ? "Aktif" : "Nonaktif"}
              </span>
            </div>
          ))}
        </div>
      ) : tab === "parfums" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredParfums.map((pf) => (
            <div
              key={pf.id}
              className={`dash-card-interactive flex items-center justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <div className="font-heading text-sm font-extrabold text-slate-900">{pf.nama}</div>
                  {pf.harga ? (
                    <div className="text-xs font-bold tabular-nums text-slate-600">
                      +{formatRp(pf.harga)}
                    </div>
                  ) : (
                    <div className="text-[11px] font-medium text-emerald-600">Gratis / Termasuk</div>
                  )}
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  pf.status === 1 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                }`}
              >
                {pf.status === 1 ? "Aktif" : "Nonaktif"}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredDiscounts.map((d) => {
            const isPercent = d.tipe.toLowerCase().includes("persen") || d.tipe.includes("%");
            const hariList = d.hari
              ? d.hari
                  .split(",")
                  .map((h) => HARI_LABEL[h.trim()] ?? h.trim())
                  .join(", ")
              : "";
            return (
              <div
                key={d.id}
                className={`dash-card-interactive flex items-start justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Percent className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="font-heading text-sm font-extrabold text-slate-900">{d.nama}</div>
                    <div className="mt-0.5 font-heading text-base font-extrabold tabular-nums text-brand">
                      {isPercent ? `${formatNumber(d.nilai)}%` : formatRp(d.nilai)}
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-slate-500">
                      {d.jadwalTipe === "hari_berulang" && hariList
                        ? `Berulang tiap: ${hariList}`
                        : d.mulai && d.akhir
                          ? `${formatDateID(d.mulai)} – ${formatDateID(d.akhir)}`
                          : "Berlaku sesuai pengaturan"}
                    </div>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    d.status === 1 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {d.status === 1 ? "Aktif" : "Nonaktif"}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
