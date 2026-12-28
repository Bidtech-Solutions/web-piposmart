"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ChevronDown, Globe, Plus, Search, Star, Upload, X } from "lucide-react";

import { adminApi } from "@/lib/adminClient";
import {
  formatThousands,
  toRupiahString,
  translatePlanDeterministic,
  type PlanEnglishOutput,
} from "@/lib/autoTranslateEn";
import AdminPageHeader from "./AdminPageHeader";
import AdminToast, { type ToastMessage } from "./AdminToast";
import MediaPickerModal from "./MediaPickerModal";
import ViewModeToggle, { useAdminViewMode } from "./ViewModeToggle";

export type Field = {
  key: string;
  label: string;
  type: "text" | "textarea" | "image" | "number" | "checkbox" | "select" | "currency";
  required?: boolean;
  hint?: string;
  placeholder?: string;
  options?: readonly string[];
  allowCustom?: boolean;
  customPlaceholder?: string;
  colSpan?: 1 | 2;
};

export type CollectionConfig = {
  /** Nama endpoint admin: partners, plans, atau customers. */
  resource: string;
  title: string;
  description: string;
  /** Kata benda untuk tombol dan pesan, mis. "mitra". */
  noun: string;
  fields: Field[];
  /** Kolom yang ditampilkan sebagai keterangan di bawah nama. */
  detailKey?: string;
  imageKey?: string;
  modalWidth?: "md" | "wide";
  autoTranslatePlan?: boolean;
};

type Row = Record<string, unknown> & { id: number; name: string; active: boolean; sort_order: number };
type Draft = Record<string, string | boolean>;

const byOrder = (a: Row, b: Row) => a.sort_order - b.sort_order || a.id - b.id;
const inputClass =
  "mt-1.5 block w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10";

const CUSTOM_SELECT_SENTINEL = "__custom__";

const PLAN_TIER_STYLE: Record<string, { headerCls: string }> = {
  basic: {
    headerCls: "bg-[linear-gradient(155deg,#ff7a18_0%,#e51418_100%)] text-white",
  },
  business: {
    headerCls: "bg-[linear-gradient(155deg,#f5b400_0%,#e8590c_100%)] text-white",
  },
  pro: {
    headerCls: "bg-[linear-gradient(155deg,#e5142b_0%,#7c1fa2_100%)] text-white",
  },
};

function getPlanTierVisual(name: string) {
  const n = name.toLowerCase();
  if (n.includes("basic")) return PLAN_TIER_STYLE.basic;
  if (n.includes("busi")) return PLAN_TIER_STYLE.business;
  if (n.includes("pro")) return PLAN_TIER_STYLE.pro;
  return null;
}

function defaultWaLink(planName: string) {
  const clean = planName.trim() || "Piposmart";
  return `https://wa.me/62811773036?text=${encodeURIComponent(`Halo Piposmart, saya mau berlangganan paket ${clean}`)}`;
}

export default function CollectionManager({ config }: { config: CollectionConfig }) {
  const { resource, title, description, noun, fields, detailKey, imageKey, modalWidth = "md", autoTranslatePlan } = config;
  const [items, setItems] = useState<Row[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "hidden">("");
  const [viewMode, handleViewChange] = useAdminViewMode(`pipo_admin_${resource}_view`, "list");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<ToastMessage>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [customSelectKeys, setCustomSelectKeys] = useState<Record<string, boolean>>({});
  const [showEnPreview, setShowEnPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickerFor, setPickerFor] = useState("");

  useEffect(() => {
    let alive = true;
    adminApi
      .listContent<Row>(resource)
      .then((res) => alive && setItems(res.data))
      .catch((err: Error) => alive && setError(err.message || "Gagal memuat data."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [resource]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((row) => {
      if (statusFilter === "active" && !row.active) return false;
      if (statusFilter === "hidden" && row.active) return false;
      if (!q) return true;
      const detail = detailKey ? String(row[detailKey] ?? "") : "";
      return row.name.toLowerCase().includes(q) || detail.toLowerCase().includes(q);
    });
  }, [items, search, statusFilter, detailKey]);

  const fail = (err: unknown, fallback: string) =>
    setToast({ type: "error", text: err instanceof Error ? err.message : fallback });

  function openForm(row?: Row) {
    const next: Draft = {};
    const nextCustom: Record<string, boolean> = {};
    for (const field of fields) {
      const value = row?.[field.key];
      if (field.type === "checkbox") {
        next[field.key] = row ? Boolean(value) : field.key === "active";
      } else if (field.type === "currency") {
        next[field.key] = formatThousands(String(value ?? ""));
      } else if (field.type === "select") {
        const strVal = String(value ?? "");
        const isCustomVal = Boolean(field.allowCustom && strVal !== "" && field.options && !field.options.includes(strVal));
        if (isCustomVal) {
          nextCustom[field.key] = true;
        }
        next[field.key] = strVal || field.options?.[0] || "";
      } else if (field.key === "sort_order") {
        next[field.key] = String(value ?? items.length + 1);
      } else if (field.key === "wa_url" && !row && autoTranslatePlan) {
        const firstPlan = String(next["name"] ?? fields.find((f) => f.key === "name")?.options?.[0] ?? "Basic");
        next[field.key] = defaultWaLink(firstPlan);
      } else {
        next[field.key] = String(value ?? "");
      }
    }
    setEditId(row?.id ?? null);
    setDraft(next);
    setCustomSelectKeys(nextCustom);
    setShowEnPreview(false);
  }

  function buildBasePayload(values: Record<string, unknown>) {
    const entries = fields.map((f) => {
      const raw = values[f.key];
      if (f.type === "number") return [f.key, Number(raw) || 0];
      if (f.type === "currency") return [f.key, toRupiahString(String(raw ?? ""))];
      return [f.key, raw];
    });
    return Object.fromEntries(entries);
  }

  async function buildTranslatedPlanFields(d: Draft): Promise<PlanEnglishOutput> {
    const input = {
      subtitle: String(d.subtitle ?? ""),
      period: String(d.period ?? ""),
      monthly_eq: String(d.monthly_eq ?? ""),
      bullets: String(d.bullets ?? ""),
      cta_label: String(d.cta_label ?? ""),
    };
    const fallback = translatePlanDeterministic(input);
    try {
      const res = await fetch("/admin/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) return fallback;
      const data = (await res.json()) as Partial<PlanEnglishOutput>;
      return {
        subtitle_en: data.subtitle_en ?? fallback.subtitle_en,
        period_en: data.period_en ?? fallback.period_en,
        monthly_eq_en: data.monthly_eq_en ?? fallback.monthly_eq_en,
        bullets_en: data.bullets_en ?? fallback.bullets_en,
        cta_label_en: data.cta_label_en ?? fallback.cta_label_en,
      };
    } catch {
      return fallback;
    }
  }

  async function store(id: number | null, payload: Record<string, unknown>) {
    const saved = await adminApi.saveContent<Row>(resource, id, payload);
    setItems((prev) => [...prev.filter((r) => r.id !== saved.id), saved].sort(byOrder));
    return saved;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    try {
      let payload = buildBasePayload(draft);
      if (autoTranslatePlan) {
        const enFields = await buildTranslatedPlanFields(draft);
        payload = { ...payload, ...enFields };
      }
      const saved = await store(editId, payload);
      setToast({ type: "success", text: `"${saved.name}" berhasil disimpan${autoTranslatePlan ? " (ID + otomatis EN)" : ""}.` });
      setDraft(null);
    } catch (err) {
      fail(err, "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(row: Row) {
    try {
      const existingPayload: Record<string, unknown> = {
        ...buildBasePayload(row),
        active: !row.active,
      };
      if (autoTranslatePlan) {
        existingPayload.subtitle_en = row.subtitle_en ?? "";
        existingPayload.period_en = row.period_en ?? "";
        existingPayload.monthly_eq_en = row.monthly_eq_en ?? "";
        existingPayload.bullets_en = row.bullets_en ?? "";
        existingPayload.cta_label_en = row.cta_label_en ?? "";
      }
      await store(row.id, existingPayload);
    } catch (err) {
      fail(err, "Gagal mengubah status.");
    }
  }

  async function handleDelete(row: Row) {
    if (!window.confirm(`Hapus ${noun} "${row.name}"?`)) return;
    try {
      await adminApi.deleteContent(resource, row.id);
      setItems((prev) => prev.filter((r) => r.id !== row.id));
      setToast({ type: "success", text: `"${row.name}" berhasil dihapus.` });
    } catch (err) {
      fail(err, "Gagal menghapus.");
    }
  }

  async function handleUpload(key: string, files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    try {
      const uploaded = await adminApi.uploadMedia(file);
      setDraft((prev) => (prev ? { ...prev, [key]: uploaded.url } : prev));
    } catch (err) {
      fail(err, "Gagal mengunggah gambar.");
    }
  }

  const set = (key: string, value: string | boolean) =>
    setDraft((prev) => {
      if (!prev) return prev;
      const next: Draft = { ...prev, [key]: value };
      if (
        autoTranslatePlan &&
        key === "name" &&
        typeof value === "string" &&
        (String(prev.wa_url ?? "") === "" || String(prev.wa_url ?? "").startsWith("https://wa.me/62811773036?text=Halo%20Piposmart"))
      ) {
        next.wa_url = defaultWaLink(value);
      }
      return next;
    });

  const liveEnPreview = useMemo(() => {
    if (!draft || !autoTranslatePlan) return null;
    return translatePlanDeterministic({
      subtitle: String(draft.subtitle ?? ""),
      period: String(draft.period ?? ""),
      monthly_eq: String(draft.monthly_eq ?? ""),
      bullets: String(draft.bullets ?? ""),
      cta_label: String(draft.cta_label ?? ""),
    });
  }, [draft, autoTranslatePlan]);

  const isPlans = resource === "plans";

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={title}
        description={description}
        badge={`${items.length} ${noun}`}
        actions={
          <>
            <ViewModeToggle value={viewMode} onChange={handleViewChange} />
            <button
              type="button"
              onClick={() => openForm()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark sm:text-sm"
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
              Tambah {noun}
            </button>
          </>
        }
      />

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Cari ${noun}...`}
            className="w-full rounded-xl border border-gray-200 bg-[#f8f9fb] py-2 pl-9 pr-3 text-xs text-gray-900 outline-none transition focus:border-brand focus:bg-white sm:text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "" | "active" | "hidden")}
          aria-label={`Filter status ${noun}`}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 outline-none focus:border-brand"
        >
          <option value="">Semua Status</option>
          <option value="active">Tampil di Situs</option>
          <option value="hidden">Disembunyikan</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-12 text-center text-sm text-gray-500 shadow-2xs">
          Memuat data {noun}...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-12 text-center text-sm text-gray-600 shadow-2xs">
          <p>{items.length === 0 ? `Belum ada ${noun}.` : `Tidak ada ${noun} yang cocok dengan filter.`}</p>
          {items.length === 0 && (
            <button
              type="button"
              onClick={() => openForm()}
              className="mt-3 inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-brand hover:underline"
            >
              <Plus className="h-4 w-4" />
              Tambah {noun} pertama
            </button>
          )}
        </div>
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-[#fafbfc] text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">{isPlans ? "Paket" : `Nama ${noun}`}</th>
                  <th className="px-4 py-3">{isPlans ? "Harga & Harga Normal" : detailKey ? "Keterangan" : "Identitas"}</th>
                  <th className="px-4 py-3">Urutan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredItems.map((row) => {
                  const strikePrice = String(row.strike_price ?? "");
                  const period = String(row.period ?? "");
                  return (
                    <tr key={row.id} className="transition hover:bg-[#fafbfc]">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {imageKey && (
                            <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50 p-1">
                              {row[imageKey] ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={String(row[imageKey])} alt={row.name} className="h-full w-full object-contain" />
                              ) : (
                                <span className="text-[10px] text-gray-400">No img</span>
                              )}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-gray-900">{row.name}</span>
                              {Boolean(row.featured) && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200/80">
                                  <Star className="h-2.5 w-2.5 fill-current" />
                                  Paling Populer
                                </span>
                              )}
                            </div>
                            {isPlans && Boolean(row.subtitle) && (
                              <div className="max-w-xs truncate text-xs text-gray-500">{String(row.subtitle)}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-600">
                        {isPlans ? (
                          <div className="tabular-nums">
                            <span className="font-bold text-brand">{String(row.price ?? "—")}</span>
                            {period && <span className="text-gray-500"> {period}</span>}
                            {strikePrice && (
                              <div className="text-[11px] text-gray-400">
                                Harga Normal: <span className="line-through">{strikePrice}</span>
                              </div>
                            )}
                          </div>
                        ) : detailKey && row[detailKey] ? (
                          <span>{String(row[detailKey])}</span>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-gray-500">#{row.sort_order}</td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => void handleToggle(row)}
                          className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                            row.active ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                          }`}
                        >
                          {row.active ? "Tampil" : "Disembunyikan"}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openForm(row)}
                            className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(row)}
                            className="cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((row) => {
            const tierVisual = isPlans ? getPlanTierVisual(row.name) : null;
            const bulletCount = isPlans
              ? String(row.bullets ?? "")
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean).length
              : 0;
            return (
              <article
                key={row.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xs transition hover:border-brand/30 hover:shadow-sm"
              >
                {imageKey ? (
                  <div className="relative flex aspect-[16/9] items-center justify-center bg-[#f8f9fb] p-4">
                    {row[imageKey] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={String(row[imageKey])} alt={row.name} className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="text-xs text-gray-400">Belum ada gambar</span>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleToggle(row)}
                      className={`absolute right-3 top-3 cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-2xs ${
                        row.active ? "bg-emerald-500 text-white" : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {row.active ? "Tampil" : "Tersembunyi"}
                    </button>
                  </div>
                ) : tierVisual ? (
                  <div className={`px-5 py-4 ${tierVisual.headerCls}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-lg font-bold">{row.name}</span>
                      {Boolean(row.featured) && (
                        <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-bold text-white">
                          Paling Populer
                        </span>
                      )}
                    </div>
                    <div className="mt-2 tabular-nums">
                      {Boolean(row.strike_price) && (
                        <span className="mr-2 text-xs text-white/80 line-through">{String(row.strike_price)}</span>
                      )}
                      <span className="font-heading text-2xl font-extrabold">{String(row.price ?? "—")}</span>
                      {Boolean(row.period) && <span className="ml-1 text-xs text-white/90">{String(row.period)}</span>}
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-1 flex-col p-4">
                  {!tierVisual && (
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-heading text-sm font-bold text-gray-900">{row.name}</h2>
                      <span className="text-[11px] font-semibold tabular-nums text-gray-400">#{row.sort_order}</span>
                    </div>
                  )}

                  {isPlans ? (
                    <div className="space-y-1.5 text-xs text-gray-600">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-gray-800">{String(row.subtitle || "—")}</span>
                        <button
                          type="button"
                          onClick={() => void handleToggle(row)}
                          className={`shrink-0 cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            row.active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {row.active ? "Tampil" : "Tersembunyi"}
                        </button>
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {bulletCount} poin fitur · Urutan #{row.sort_order}
                      </div>
                    </div>
                  ) : (
                    detailKey &&
                    Boolean(row[detailKey]) && (
                      <p className="mt-1 text-xs text-gray-500">{String(row[detailKey])}</p>
                    )
                  )}

                  <div className="mt-auto flex items-center gap-2 border-t border-gray-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openForm(row)}
                      className="flex-1 cursor-pointer rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(row)}
                      className="cursor-pointer rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {draft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/45 backdrop-blur-[1px]" onClick={() => !saving && setDraft(null)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl ${
              modalWidth === "wide" ? "max-w-3xl" : "max-w-lg"
            }`}
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <div>
                <h2 className="font-heading text-base font-bold text-gray-900 sm:text-lg">
                  {editId === null ? "Tambah" : "Edit"} {noun}
                </h2>
                {autoTranslatePlan && (
                  <p className="text-xs text-gray-500">
                    Isi dalam Bahasa Indonesia — versi Bahasa Inggris terkonversi otomatis saat disimpan.
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setDraft(null)}
                aria-label="Tutup modal"
                className="cursor-pointer rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto p-6">
              <div className={modalWidth === "wide" ? "grid gap-4 sm:grid-cols-2" : "space-y-4"}>
                {fields.map((f) => {
                  const id = `${resource}-${f.key}`;
                  const spanCls = modalWidth === "wide" && f.colSpan === 2 ? "sm:col-span-2" : "";

                  if (f.type === "checkbox") {
                    return (
                      <label
                        key={f.key}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border border-gray-200/80 bg-[#fafbfc] px-3.5 py-2.5 text-xs font-semibold text-gray-700 ${spanCls}`}
                      >
                        <input
                          id={id}
                          type="checkbox"
                          checked={Boolean(draft[f.key])}
                          onChange={(e) => set(f.key, e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-brand"
                        />
                        <span>
                          {f.label}
                          {f.hint && <span className="mt-0.5 block font-normal text-gray-500">{f.hint}</span>}
                        </span>
                      </label>
                    );
                  }

                  const value = String(draft[f.key] ?? "");
                  const isCustomSelect = Boolean(f.type === "select" && f.allowCustom && customSelectKeys[f.key]);
                  const selectOptions =
                    f.type === "select"
                      ? !f.allowCustom && value && f.options && !f.options.includes(value)
                        ? [value, ...f.options]
                        : [...(f.options ?? [])]
                      : [];

                  return (
                    <div key={f.key} className={spanCls}>
                      <label htmlFor={id} className="block text-xs font-semibold text-gray-700">
                        {f.label}
                        {f.required ? " *" : ""}
                      </label>
                      {f.hint && <p className="mt-0.5 text-[11px] text-gray-500">{f.hint}</p>}

                      {f.type === "textarea" ? (
                        <textarea
                          id={id}
                          rows={4}
                          value={value}
                          placeholder={f.placeholder}
                          onChange={(e) => set(f.key, e.target.value)}
                          className={inputClass}
                        />
                      ) : f.type === "select" ? (
                        <>
                          <select
                            id={isCustomSelect ? `${id}-preset` : id}
                            required={f.required && !isCustomSelect}
                            value={isCustomSelect ? CUSTOM_SELECT_SENTINEL : value}
                            onChange={(e) => {
                              const chosen = e.target.value;
                              if (f.allowCustom && chosen === CUSTOM_SELECT_SENTINEL) {
                                setCustomSelectKeys((prev) => ({ ...prev, [f.key]: true }));
                                if (f.options?.includes(value)) {
                                  set(f.key, "");
                                }
                              } else {
                                setCustomSelectKeys((prev) => ({ ...prev, [f.key]: false }));
                                set(f.key, chosen);
                              }
                            }}
                            className={inputClass}
                          >
                            {selectOptions.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                            {f.allowCustom && (
                              <option value={CUSTOM_SELECT_SENTINEL}>+ Tambah / Ketik Manual...</option>
                            )}
                          </select>
                          {isCustomSelect && (
                            <input
                              id={id}
                              type="text"
                              required={f.required}
                              value={value}
                              placeholder={f.customPlaceholder ?? f.placeholder ?? "Ketik nama atau nilai baru..."}
                              onChange={(e) => set(f.key, e.target.value)}
                              className={inputClass}
                            />
                          )}
                        </>
                      ) : f.type === "currency" ? (
                        <div className="mt-1.5 flex items-stretch overflow-hidden rounded-xl border border-gray-200 bg-white transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/10">
                          <span className="flex items-center border-r border-gray-200 bg-gray-50 px-3.5 text-sm font-bold text-gray-600">
                            Rp
                          </span>
                          <input
                            id={id}
                            type="text"
                            inputMode="numeric"
                            required={f.required}
                            value={value}
                            placeholder={f.placeholder}
                            onChange={(e) => set(f.key, formatThousands(e.target.value))}
                            className="block w-full px-3.5 py-2.5 text-sm tabular-nums text-gray-900 placeholder:text-gray-400 outline-none"
                          />
                        </div>
                      ) : f.type === "image" ? (
                        <>
                          {value && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={value}
                              alt="Pratinjau"
                              className="mt-1.5 h-32 w-full rounded-xl border border-gray-200 bg-[#fafbfc] object-contain p-2"
                            />
                          )}
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setPickerFor(f.key)}
                              className="cursor-pointer rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                            >
                              Pilih dari Galeri
                            </button>
                            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                              <Upload className="h-3.5 w-3.5" />
                              Upload Gambar
                              <input
                                id={id}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => void handleUpload(f.key, e.target.files)}
                              />
                            </label>
                          </div>
                        </>
                      ) : (
                        <input
                          id={id}
                          type={f.type}
                          required={f.required}
                          value={value}
                          placeholder={f.placeholder}
                          onChange={(e) => set(f.key, e.target.value)}
                          className={inputClass}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {autoTranslatePlan && liveEnPreview && (
                <div className="mt-5 rounded-2xl border border-dashed border-sky-200 bg-sky-50/50 p-3.5">
                  <button
                    type="button"
                    onClick={() => setShowEnPreview((v) => !v)}
                    className="flex w-full cursor-pointer items-center justify-between text-left text-xs font-semibold text-sky-900"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5 text-sky-600" />
                      Pratinjau Bahasa Inggris (Otomatis saat disimpan)
                    </span>
                    <ChevronDown className={`h-4 w-4 transition ${showEnPreview ? "rotate-180" : ""}`} />
                  </button>
                  {showEnPreview && (
                    <div className="mt-2.5 space-y-1.5 border-t border-sky-200/70 pt-2.5 text-xs text-slate-600">
                      <div>
                        <strong className="text-slate-800">Periode:</strong> {liveEnPreview.period_en || "—"} ·{" "}
                        <strong className="text-slate-800">Tombol:</strong> {liveEnPreview.cta_label_en || "—"}
                      </div>
                      <div>
                        <strong className="text-slate-800">Deskripsi:</strong> {liveEnPreview.subtitle_en || "—"}
                      </div>
                      <div>
                        <strong className="text-slate-800">Harga Bulanan:</strong> {liveEnPreview.monthly_eq_en || "—"}
                      </div>
                      {liveEnPreview.bullets_en && (
                        <div>
                          <strong className="text-slate-800">Fitur (EN):</strong>
                          <pre className="mt-1 whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-slate-600">
                            {liveEnPreview.bullets_en}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-6 flex justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDraft(null)}
                  className="cursor-pointer rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-brand px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal open={pickerFor !== ""} onClose={() => setPickerFor("")} onSelect={(url) => set(pickerFor, url)} />
      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
