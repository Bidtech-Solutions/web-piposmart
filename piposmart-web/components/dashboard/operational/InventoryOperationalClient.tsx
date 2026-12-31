"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Package,
  RefreshCw,
  Search,
  Tag,
} from "lucide-react";

import { AnalyticsSkeleton } from "@/components/dashboard/charts/AnalyticsSkeleton";
import {
  MotionCard,
  MotionSection,
  SlidingSegmentedControl,
} from "@/components/dashboard/DashboardMotion";
import {
  dashFetch,
  extractList,
  formatDateTimeID,
  formatNumber,
  pickNumber,
  pickString,
} from "@/lib/dashboard/client";

const CARD_SHADOW_CLS =
  "shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),0_4px_14px_-6px_rgba(15,23,42,0.06)]";

type InvItem = {
  id: string;
  name: string;
  categoryName: string;
  stock: number;
  unit: string;
  minimumStock: number;
  supplier: string;
  picName: string;
};

type InvMovement = {
  id: string;
  itemName: string;
  type: string;
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  note: string;
  actorName: string;
  createdAt: string;
};

type InvCategory = { id: string; name: string };

export default function InventoryOperationalClient() {
  const [tab, setTab] = useState<"items" | "movements" | "categories">("items");
  const [search, setSearch] = useState("");
  const [onlyCritical, setOnlyCritical] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);

  const [items, setItems] = useState<InvItem[]>([]);
  const [movements, setMovements] = useState<InvMovement[]>([]);
  const [categories, setCategories] = useState<InvCategory[]>([]);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [itemRes, movRes, catRes] = await Promise.all([
          dashFetch<unknown>("inventory/items"),
          dashFetch<unknown>("inventory/movements?page=1&limit=100").catch(() => null),
          dashFetch<unknown>("inventory/categories").catch(() => null),
        ]);
        if (!alive) return;

        setItems(
          extractList<Record<string, unknown>>(itemRes).map((r, i) => ({
            id: pickString(r, ["id", "ii_id"], `inv-${i}`),
            name: pickString(r, ["name", "nama", "inv_nama"], `Barang ${i + 1}`),
            categoryName: pickString(r, ["category_name", "kategori_nama"], "Umum"),
            stock: pickNumber(r, ["stock", "current_stock", "stok"]),
            unit: pickString(r, ["unit", "unit_name", "satuan"], "Unit"),
            minimumStock: pickNumber(r, ["minimum_stock", "min_stock", "stok_min"]),
            supplier: pickString(r, ["supplier"], ""),
            picName: pickString(r, ["pic_name"], ""),
          })),
        );

        setMovements(
          extractList<Record<string, unknown>>(movRes).map((m, i) => ({
            id: pickString(m, ["id", "ism_id"], `mov-${i}`),
            itemName: pickString(m, ["item_name", "nama_barang"], "Barang"),
            type: pickString(m, ["type", "movement_type", "jenis"], "—"),
            quantity: pickNumber(m, ["quantity", "qty", "delta"]),
            stockBefore: pickNumber(m, ["stock_before"]),
            stockAfter: pickNumber(m, ["stock_after"]),
            note: pickString(m, ["note", "notes", "keterangan"], "—"),
            actorName: pickString(m, ["actor_name"], "Sistem"),
            createdAt: pickString(m, ["created_at", "tanggal"], ""),
          })),
        );

        setCategories(
          extractList<Record<string, unknown>>(catRes).map((c, i) => ({
            id: pickString(c, ["id", "ic_id"], `cat-${i}`),
            name: pickString(c, ["name", "nama"], `Kategori ${i + 1}`),
          })),
        );
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Gagal memuat data stok bahan.");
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

  const criticalCount = useMemo(
    () => items.filter((it) => it.minimumStock > 0 && it.stock <= it.minimumStock).length,
    [items],
  );
  const safeCount = items.length - criticalCount;

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (onlyCritical && !(it.minimumStock > 0 && it.stock <= it.minimumStock)) return false;
      if (!q) return true;
      return `${it.name} ${it.categoryName} ${it.supplier}`.toLowerCase().includes(q);
    });
  }, [items, search, onlyCritical]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Stok Bahan (Inventory)
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Pantau stok deterjen, parfum, kemasan, barang kritis, serta riwayat keluar/masuk stok.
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

      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <MotionCard index={0}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Package className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Total Barang</div>
            <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-slate-900">
              {formatNumber(items.length)} item
            </div>
          </div>
        </MotionCard>

        <MotionCard index={1}>
          <div className={`dash-card-interactive rounded-2xl border border-slate-200/85 bg-white p-4.5 ${CARD_SHADOW_CLS}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Stok Aman</div>
            <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-emerald-600">
              {formatNumber(safeCount)} item
            </div>
          </div>
        </MotionCard>

        <MotionCard index={2}>
          <div
            className={`dash-card-interactive rounded-2xl border p-4.5 ${CARD_SHADOW_CLS} ${
              criticalCount > 0 ? "border-rose-200 bg-rose-50/40" : "border-slate-200/85 bg-white"
            }`}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100/80 text-brand">
              <AlertTriangle className="h-4.5 w-4.5" />
            </span>
            <div className="mt-3 text-xs font-semibold text-slate-500">Stok Kritis</div>
            <div className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-brand">
              {formatNumber(criticalCount)} item
            </div>
          </div>
        </MotionCard>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <SlidingSegmentedControl
          layoutId="inv-op-tab"
          variant="white"
          options={[
            { id: "items", label: "Daftar Barang" },
            { id: "movements", label: "Riwayat Pergerakan" },
            { id: "categories", label: "Kategori" },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === "items" && (
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs">
              <input
                type="checkbox"
                checked={onlyCritical}
                onChange={(e) => setOnlyCritical(e.target.checked)}
                className="accent-brand"
              />
              <span>Hanya Stok Kritis</span>
            </label>
            <div className="relative min-w-[200px] sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari barang..."
                className="w-full rounded-xl border border-slate-200/90 bg-white py-1.5 pl-8 pr-3 text-xs shadow-2xs outline-none focus:border-brand"
              />
            </div>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton cards={0} withTable />
      ) : tab === "items" ? (
        <MotionSection>
          <section className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}>
            {filteredItems.length === 0 ? (
              <div className="p-10 text-center text-xs font-medium text-slate-500">
                Belum ada barang stok yang cocok.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-bold">Nama Barang</th>
                      <th className="px-4 py-3 font-bold">Kategori</th>
                      <th className="px-4 py-3 text-right font-bold">Stok Saat Ini</th>
                      <th className="px-4 py-3 text-right font-bold">Stok Min.</th>
                      <th className="px-4 py-3 font-bold">Supplier</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {filteredItems.map((it) => {
                      const isCritical = it.minimumStock > 0 && it.stock <= it.minimumStock;
                      return (
                        <tr
                          key={it.id}
                          className={`dash-row-hover ${isCritical ? "bg-rose-50/35" : ""}`}
                        >
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{it.name}</div>
                            {it.picName && (
                              <div className="text-[10.5px] font-medium text-slate-400">
                                PIC: {it.picName}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-600">{it.categoryName}</td>
                          <td
                            className={`px-4 py-3 text-right font-extrabold ${
                              isCritical ? "text-brand" : "text-slate-900"
                            }`}
                          >
                            {formatNumber(it.stock)} {it.unit}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-slate-500">
                            {formatNumber(it.minimumStock)} {it.unit}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-500">
                            {it.supplier || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                isCritical
                                  ? "bg-rose-100 text-brand"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {isCritical ? "Kritis" : "Aman"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </MotionSection>
      ) : tab === "movements" ? (
        <MotionSection>
          <section className={`overflow-hidden rounded-2xl border border-slate-200/85 bg-white ${CARD_SHADOW_CLS}`}>
            {movements.length === 0 ? (
              <div className="p-10 text-center text-xs font-medium text-slate-500">
                Belum ada riwayat pergerakan stok.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50/80 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-bold">Barang</th>
                      <th className="px-4 py-3 font-bold">Jenis</th>
                      <th className="px-4 py-3 text-right font-bold">Jumlah</th>
                      <th className="px-4 py-3 font-bold">Perubahan Stok</th>
                      <th className="px-4 py-3 font-bold">Catatan</th>
                      <th className="px-4 py-3 font-bold">Oleh</th>
                      <th className="px-4 py-3 font-bold">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {movements.map((m) => (
                      <tr key={m.id} className="dash-row-hover">
                        <td className="px-4 py-3 font-bold text-slate-900">{m.itemName}</td>
                        <td className="px-4 py-3 font-semibold text-slate-600">{m.type}</td>
                        <td
                          className={`px-4 py-3 text-right font-extrabold ${
                            m.quantity >= 0 ? "text-emerald-600" : "text-brand"
                          }`}
                        >
                          {m.quantity > 0 ? `+${formatNumber(m.quantity)}` : formatNumber(m.quantity)}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-600">
                          {m.stockBefore || m.stockAfter ? (
                            <span className="inline-flex items-center gap-1">
                              {formatNumber(m.stockBefore)}
                              <ArrowRight className="h-3 w-3 text-slate-400" />
                              <strong>{formatNumber(m.stockAfter)}</strong>
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="max-w-[200px] truncate px-4 py-3 text-slate-500">{m.note}</td>
                        <td className="px-4 py-3 text-slate-500">{m.actorName}</td>
                        <td className="px-4 py-3 text-slate-500">
                          {m.createdAt ? formatDateTimeID(m.createdAt) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </MotionSection>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <div
              key={c.id}
              className={`dash-card-interactive flex items-center gap-3 rounded-2xl border border-slate-200/85 bg-white p-4 ${CARD_SHADOW_CLS}`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Tag className="h-4 w-4" />
              </span>
              <div className="font-heading text-sm font-extrabold text-slate-900">{c.name}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
