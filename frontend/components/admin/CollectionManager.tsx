"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Upload, X } from "lucide-react";

import { adminApi } from "@/lib/adminClient";
import AdminToast, { type ToastMessage } from "./AdminToast";
import MediaPickerModal from "./MediaPickerModal";

export type Field = {
  key: string;
  label: string;
  type: "text" | "textarea" | "image" | "number" | "checkbox";
  required?: boolean;
  hint?: string;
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
};

type Row = Record<string, unknown> & { id: number; name: string; active: boolean; sort_order: number };
type Draft = Record<string, string | boolean>;

const byOrder = (a: Row, b: Row) => a.sort_order - b.sort_order || a.id - b.id;
const inputClass =
  "mt-1.5 block w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm text-gray-900 outline-none focus:border-brand";

export default function CollectionManager({ config }: { config: CollectionConfig }) {
  const { resource, title, description, noun, fields, detailKey, imageKey } = config;
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<ToastMessage>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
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

  const fail = (err: unknown, fallback: string) =>
    setToast({ type: "error", text: err instanceof Error ? err.message : fallback });

  function openForm(row?: Row) {
    const next: Draft = {};
    for (const field of fields) {
      const value = row?.[field.key];
      if (field.type === "checkbox") next[field.key] = row ? Boolean(value) : field.key === "active";
      else if (field.key === "sort_order") next[field.key] = String(value ?? items.length + 1);
      else next[field.key] = String(value ?? "");
    }
    setEditId(row?.id ?? null);
    setDraft(next);
  }

  const payloadOf = (values: Record<string, unknown>) =>
    Object.fromEntries(
      fields.map((f) => [f.key, f.type === "number" ? Number(values[f.key]) || 0 : values[f.key]]),
    );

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
      const saved = await store(editId, payloadOf(draft));
      setToast({ type: "success", text: `"${saved.name}" berhasil disimpan.` });
      setDraft(null);
    } catch (err) {
      fail(err, "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(row: Row) {
    try {
      await store(row.id, { ...payloadOf(row), active: !row.active });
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

  const set = (key: string, value: string | boolean) => setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="border-l-[3px] border-brand pl-3 font-heading text-xl font-bold text-gray-900 sm:text-2xl">{title}</h1>
          <p className="mt-1 pl-3.5 text-xs text-gray-500 sm:text-sm">{description}</p>
        </div>
        <button
          type="button"
          onClick={() => openForm()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark sm:text-sm"
        >
          <Plus className="h-4 w-4" strokeWidth={2.4} />
          Tambah {noun}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-12 text-center text-sm text-gray-500">Memuat...</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-12 text-center text-sm text-gray-600">
          Belum ada {noun}.
        </div>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200/80 bg-white">
          {items.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              {imageKey && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={String(row[imageKey] ?? "")} alt="" className="h-12 w-16 shrink-0 rounded-lg bg-gray-50 object-contain" />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-gray-900">{row.name}</div>
                <div className="truncate text-xs text-gray-500">
                  #{row.sort_order}
                  {detailKey && row[detailKey] ? ` · ${String(row[detailKey])}` : ""}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleToggle(row)}
                className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  row.active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                }`}
              >
                {row.active ? "Tampil" : "Disembunyikan"}
              </button>
              <button
                type="button"
                onClick={() => openForm(row)}
                className="cursor-pointer rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(row)}
                className="cursor-pointer rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
      )}

      {draft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/45" onClick={() => setDraft(null)} aria-hidden="true" />
          <div role="dialog" aria-modal="true" aria-label={title} className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h2 className="font-heading text-base font-bold text-gray-900">
                {editId === null ? "Tambah" : "Edit"} {noun}
              </h2>
              <button type="button" onClick={() => setDraft(null)} aria-label="Tutup" className="cursor-pointer rounded-lg p-2 text-gray-400 hover:bg-gray-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-5">
              {fields.map((f) => {
                const id = `${resource}-${f.key}`;
                if (f.type === "checkbox") {
                  return (
                    <label key={f.key} className="flex cursor-pointer items-start gap-2 text-xs font-semibold text-gray-700">
                      <input type="checkbox" checked={Boolean(draft[f.key])} onChange={(e) => set(f.key, e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand" />
                      <span>
                        {f.label}
                        {f.hint && <span className="block font-normal text-gray-500">{f.hint}</span>}
                      </span>
                    </label>
                  );
                }
                const value = String(draft[f.key] ?? "");
                return (
                  <div key={f.key}>
                    <label htmlFor={id} className="block text-xs font-semibold text-gray-700">
                      {f.label}
                      {f.required ? " *" : ""}
                    </label>
                    {f.hint && <p className="text-[11px] text-gray-500">{f.hint}</p>}
                    {f.type === "textarea" ? (
                      <textarea id={id} rows={4} value={value} onChange={(e) => set(f.key, e.target.value)} className={inputClass} />
                    ) : f.type === "image" ? (
                      <>
                        {value && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={value} alt="Pratinjau" className="mt-1.5 h-32 w-full rounded-xl border border-gray-200 bg-[#fafbfc] object-contain p-2" />
                        )}
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <button type="button" onClick={() => setPickerFor(f.key)} className="cursor-pointer rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                            Pilih dari Galeri
                          </button>
                          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                            <Upload className="h-3.5 w-3.5" />
                            Upload Gambar
                            <input id={id} type="file" accept="image/*" className="hidden" onChange={(e) => void handleUpload(f.key, e.target.files)} />
                          </label>
                        </div>
                      </>
                    ) : (
                      <input id={id} type={f.type} required={f.required} value={value} onChange={(e) => set(f.key, e.target.value)} className={inputClass} />
                    )}
                  </div>
                );
              })}
              <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
                <button type="button" onClick={() => setDraft(null)} className="cursor-pointer rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="cursor-pointer rounded-xl bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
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
