"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Upload, X } from "lucide-react";

import { DEVICE_CATEGORIES, adminApi } from "@/lib/adminClient";
import type { Device } from "@/lib/api";
import { formatRupiah } from "@/lib/pricing";
import AdminToast, { type ToastMessage } from "./AdminToast";
import MediaPickerModal from "./MediaPickerModal";
import ViewModeToggle, { type ViewMode } from "./ViewModeToggle";

const VIEW_KEY = "pipo_admin_devices_view";

type FormState = {
  id: number | null;
  name: string;
  category: string;
  price: string;
  description: string;
  image_url: string;
  sort_order: string;
  active: boolean;
};

const EMPTY_FORM: FormState = {
  id: null,
  name: "",
  category: "POS",
  price: "",
  description: "",
  image_url: "",
  sort_order: "0",
  active: true,
};

export default function DevicesManager() {
  const [items, setItems] = useState<Device[]>([]);
  const [q, setQ] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastMessage>(null);

  // Modal Tambah/Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const requestKey = `${q.trim()}|${activeFilter}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_KEY);
      if (saved === "grid" || saved === "list") {
        queueMicrotask(() => setViewMode(saved));
      }
    } catch {
      // ignore
    }
  }, []);

  function handleViewChange(mode: ViewMode) {
    setViewMode(mode);
    try {
      window.localStorage.setItem(VIEW_KEY, mode);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      adminApi
        .listDevices(q.trim(), activeFilter)
        .then((res) => {
          if (!active) return;
          setItems(res.data);
          setError("");
        })
        .catch((err: Error) => {
          if (active) setError(err.message || "Gagal memuat daftar perangkat.");
        })
        .finally(() => {
          if (active) setLoadedKey(requestKey);
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q, activeFilter, requestKey]);

  function openCreate() {
    setForm({ ...EMPTY_FORM, sort_order: String(items.length + 1) });
    setModalOpen(true);
  }

  function openEdit(dev: Device) {
    setForm({
      id: dev.id,
      name: dev.name,
      category: dev.category || "POS",
      price: String(dev.price),
      description: dev.description || "",
      image_url: dev.image_url || "",
      sort_order: String(dev.sort_order),
      active: dev.active,
    });
    setModalOpen(true);
  }

  async function handleUploadImage(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const uploaded = await adminApi.uploadMedia(file);
      setForm((prev) => ({ ...prev, image_url: uploaded.url }));
      setToast({ type: "success", text: "Gambar perangkat berhasil diunggah." });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Gagal mengunggah gambar." });
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanName = form.name.trim();
    const numPrice = Number(form.price.replace(/[^\d]/g, ""));
    const numOrder = Number(form.sort_order) || 0;
    if (!cleanName) {
      setToast({ type: "error", text: "Nama perangkat wajib diisi." });
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice < 0) {
      setToast({ type: "error", text: "Harga perangkat harus berupa angka valid." });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: cleanName,
        category: form.category.trim(),
        price: numPrice,
        description: form.description.trim(),
        image_url: form.image_url.trim(),
        sort_order: numOrder,
        active: form.active,
      };
      if (form.id !== null) {
        const updated = await adminApi.updateDevice(form.id, payload);
        setItems((prev) =>
          prev
            .map((d) => (d.id === updated.id ? updated : d))
            .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
        );
        setToast({ type: "success", text: `Perangkat "${updated.name}" berhasil diperbarui!` });
      } else {
        const created = await adminApi.createDevice(payload);
        setItems((prev) => [...prev, created].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id));
        setToast({
          type: "success",
          text: `Perangkat "${created.name}" berhasil ditambahkan!`,
          linkHref: "/harga",
          linkLabel: "Lihat di halaman Harga",
        });
      }
      setModalOpen(false);
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Gagal menyimpan perangkat." });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(dev: Device) {
    setBusyId(dev.id);
    try {
      const updated = await adminApi.updateDevice(dev.id, {
        name: dev.name,
        category: dev.category,
        price: dev.price,
        description: dev.description,
        image_url: dev.image_url,
        sort_order: dev.sort_order,
        active: !dev.active,
      });
      setItems((prev) => prev.map((d) => (d.id === dev.id ? updated : d)));
      setToast({
        type: "success",
        text: updated.active
          ? `"${dev.name}" sekarang ditampilkan di halaman Harga.`
          : `"${dev.name}" disembunyikan dari halaman Harga.`,
      });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Gagal mengubah status perangkat." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(dev: Device) {
    if (!window.confirm(`Hapus perangkat "${dev.name}" dari daftar?`)) return;
    setBusyId(dev.id);
    try {
      await adminApi.deleteDevice(dev.id);
      setItems((prev) => prev.filter((d) => d.id !== dev.id));
      setToast({ type: "success", text: `Perangkat "${dev.name}" berhasil dihapus.` });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Gagal menghapus perangkat." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="border-l-[3px] border-brand pl-3 font-heading text-xl font-bold text-gray-900 sm:text-2xl">
            Daftar Perangkat
          </h1>
          <p className="mt-1 pl-3.5 text-xs text-gray-500 sm:text-sm">
            Kelola perangkat kasir POS, printer thermal, dan kertas struk yang tampil di halaman Harga ({items.length} perangkat).
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <ViewModeToggle value={viewMode} onChange={handleViewChange} />
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark sm:text-sm"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            Tambah Perangkat
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari nama atau kategori perangkat..."
          className="min-w-[200px] flex-1 rounded-xl border border-gray-200 bg-[#f8f9fb] px-3.5 py-2 text-xs text-gray-900 outline-none focus:border-brand focus:bg-white sm:text-sm"
        />
        <select
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
          aria-label="Filter status perangkat"
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 outline-none focus:border-brand"
        >
          <option value="">Semua Status</option>
          <option value="true">Aktif (Tampil)</option>
          <option value="false">Disembunyikan</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* List vs Grid */}
      {loading ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-12 text-center text-sm text-gray-500 shadow-2xs">
          Memuat daftar perangkat...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-12 text-center shadow-2xs">
          <p className="text-sm text-gray-600">Belum ada perangkat yang cocok dengan filter ini.</p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-3 cursor-pointer text-sm font-semibold text-brand hover:underline"
          >
            + Tambah perangkat baru
          </button>
        </div>
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-[#fafbfc] text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Perangkat</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Harga</th>
                  <th className="px-4 py-3">Urutan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((dev) => (
                  <tr key={dev.id} className="transition hover:bg-[#fafbfc]">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50 p-1">
                          {dev.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={dev.image_url} alt={dev.name} className="h-full w-full object-contain" />
                          ) : (
                            <span className="text-[10px] text-gray-400">No img</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-900">{dev.name}</div>
                          {dev.description && (
                            <div className="max-w-xs truncate text-xs text-gray-500">{dev.description}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-600">{dev.category || "—"}</td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-brand">
                      {formatRupiah(dev.price)},00
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-gray-500">#{dev.sort_order}</td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={busyId === dev.id}
                        onClick={() => void handleToggleActive(dev)}
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition disabled:opacity-50 ${
                          dev.active
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                      >
                        {dev.active ? "Aktif" : "Nonaktif"}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(dev)}
                          className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busyId === dev.id}
                          onClick={() => void handleDelete(dev)}
                          className="cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Mode Grid (Kartu Katalog 3-4 kolom) */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((dev) => (
            <div
              key={dev.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs transition hover:border-brand/30 hover:shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                  {dev.category || "Perangkat"}
                </span>
                <button
                  type="button"
                  disabled={busyId === dev.id}
                  onClick={() => void handleToggleActive(dev)}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition disabled:opacity-50 ${
                    dev.active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {dev.active ? "Aktif" : "Nonaktif"}
                </button>
              </div>

              <div className="mt-3 flex h-40 items-center justify-center rounded-xl bg-[#fafbfc] p-3">
                {dev.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={dev.image_url}
                    alt={dev.name}
                    className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="text-xs text-gray-400">Belum ada gambar</span>
                )}
              </div>

              <div className="mt-3 flex-1">
                <h3 className="line-clamp-2 font-heading text-sm font-bold text-gray-900">{dev.name}</h3>
                <div className="mt-1 text-base font-bold tabular-nums text-brand">
                  {formatRupiah(dev.price)},00
                </div>
                {dev.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-gray-500">{dev.description}</p>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(dev)}
                  className="flex-1 cursor-pointer rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busyId === dev.id}
                  onClick={() => void handleDelete(dev)}
                  className="cursor-pointer rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tambah / Edit Perangkat */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/45" onClick={() => setModalOpen(false)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={form.id !== null ? "Edit Perangkat" : "Tambah Perangkat Baru"}
            className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h2 className="font-heading text-base font-bold text-gray-900">
                {form.id !== null ? "Edit Perangkat" : "Tambah Perangkat Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-5">
              <div>
                <label htmlFor="dev-name" className="block text-xs font-semibold text-gray-700">
                  Nama Perangkat *
                </label>
                <input
                  id="dev-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Contoh: POS Android / Printer Bluetooth Thermal"
                  className="mt-1.5 block w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm text-gray-900 outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dev-category" className="block text-xs font-semibold text-gray-700">
                    Kategori
                  </label>
                  <select
                    id="dev-category"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand"
                  >
                    {DEVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dev-price" className="block text-xs font-semibold text-gray-700">
                    Harga (Rupiah) *
                  </label>
                  <input
                    id="dev-price"
                    type="number"
                    min={0}
                    required
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    placeholder="399000"
                    className="mt-1.5 block w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm text-gray-900 outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="dev-desc" className="block text-xs font-semibold text-gray-700">
                  Deskripsi Singkat (opsional)
                </label>
                <textarea
                  id="dev-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Catatan spesifikasi atau kelengkapan perangkat..."
                  className="mt-1.5 block w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm text-gray-900 outline-none focus:border-brand"
                />
              </div>

              <div>
                <div className="text-xs font-semibold text-gray-700">Gambar Perangkat</div>
                {form.image_url && (
                  <div className="relative mt-2 flex h-36 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-[#fafbfc] p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={form.image_url} alt="Preview perangkat" className="h-full w-full object-contain" />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, image_url: "" }))}
                      aria-label="Hapus gambar"
                      className="absolute right-2 top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-black/60 text-white hover:bg-black/80"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="cursor-pointer rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Pilih dari Galeri
                  </button>
                  <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImg ? "Mengunggah..." : "Upload Gambar"}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingImg}
                      onChange={(e) => void handleUploadImage(e.target.files)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-100 bg-[#fafbfc] p-3.5">
                <div className="flex items-center gap-2">
                  <label htmlFor="dev-order" className="text-xs font-semibold text-gray-700">
                    Urutan Tampil
                  </label>
                  <input
                    id="dev-order"
                    type="number"
                    min={0}
                    max={999}
                    value={form.sort_order}
                    onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
                    className="w-20 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs text-gray-900 outline-none focus:border-brand"
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                    className="h-4 w-4 accent-brand"
                  />
                  Tampilkan di halaman Harga
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-brand px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : form.id !== null ? "Simpan Perubahan" : "Tambah Perangkat"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(url) => setForm((f) => ({ ...f, image_url: url }))}
      />

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
