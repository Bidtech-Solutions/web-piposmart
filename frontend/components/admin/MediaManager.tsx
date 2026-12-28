"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import sidebarCta3d from "@/assets/images/admin/sidebar-cta-3d.webp";
import { adminApi, formatBytes, formatDateTime, type AdminMedia } from "@/lib/adminClient";
import AdminPageHeader from "./AdminPageHeader";
import ViewModeToggle, { useAdminViewMode } from "./ViewModeToggle";

const MEDIA_PREFIXES = [
  { label: "Semua", value: "" },
  { label: "Artikel", value: "artikel-" },
  { label: "Promo", value: "promo-" },
  { label: "Hero", value: "hero-" },
  { label: "Fitur", value: "fitur-" },
  { label: "Solusi", value: "solusi-" },
  { label: "Partner", value: "partner-" },
  { label: "Lainnya", value: "misc-" },
];

export default function MediaManager({ canDelete }: { canDelete: boolean }) {
  const [items, setItems] = useState<AdminMedia[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [viewMode, handleViewChange] = useAdminViewMode("pipo_admin_media_view", "grid");
  const [loadedKey, setLoadedKey] = useState("");
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const limit = 24;
  const requestKey = `${page}:${query}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    adminApi
      .listMedia(page, limit, query)
      .then((res) => {
        if (!active) return;
        setItems(res.data);
        setTotal(res.total);
        setError("");
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Gagal memuat galeri media.");
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [page, query, requestKey]);

  function applyFilter(nextQuery: string) {
    setQueryInput(nextQuery);
    setQuery(nextQuery);
    setPage(1);
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError("");
    try {
      const uploaded: AdminMedia[] = [];
      for (const file of Array.from(files)) {
        const res = await adminApi.uploadMedia(file);
        uploaded.push(res);
      }
      setItems((prev) => [...uploaded, ...prev]);
      setTotal((t) => t + uploaded.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah file.");
    } finally {
      setUploading(false);
    }
  }

  async function handleCopy(m: AdminMedia) {
    try {
      await navigator.clipboard.writeText(m.url);
      setCopiedId(m.id);
      setTimeout(() => setCopiedId((cur) => (cur === m.id ? null : cur)), 1800);
    } catch {
      setError("Gagal menyalin URL ke clipboard.");
    }
  }

  async function handleDelete(m: AdminMedia) {
    if (!window.confirm(`Hapus file "${m.file_name}" dari storage RustFS?`)) return;
    try {
      await adminApi.deleteMedia(m.id);
      setItems((prev) => prev.filter((item) => item.id !== m.id));
      setTotal((t) => Math.max(0, t - 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus media.");
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Galeri Media"
        description="Upload dan kelola gambar/PDF di storage RustFS."
        badge={`${total} file`}
        actions={<ViewModeToggle value={viewMode} onChange={handleViewChange} />}
      />

      {/* Filter cepat & pencarian */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap gap-1.5">
          {MEDIA_PREFIXES.map((p) => {
            const active = query === p.value;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => applyFilter(p.value)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-brand text-white"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-brand hover:text-brand"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(queryInput.trim());
            setPage(1);
          }}
          className="flex w-full max-w-xs items-center gap-2"
        >
          <input
            type="search"
            value={queryInput}
            onChange={(e) => {
              setQueryInput(e.target.value);
              if (e.target.value === "") {
                setQuery("");
                setPage(1);
              }
            }}
            placeholder="Cari nama file (mis. poster, promo)..."
            className="w-full rounded-xl border border-gray-200 bg-[#f8f9fb] px-3.5 py-2 text-xs text-gray-900 outline-none focus:border-brand focus:bg-white"
          />
          <button
            type="submit"
            className="shrink-0 cursor-pointer rounded-xl bg-gray-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-gray-800"
          >
            Cari
          </button>
        </form>
      </div>

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFiles(e.dataTransfer.files);
        }}
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-white px-6 py-7 text-center transition hover:border-brand"
      >
        <Image src={sidebarCta3d} alt="" width={84} height={102} className="mb-2 h-16 w-auto object-contain" />
        <span className="text-sm font-semibold text-gray-800">
          {uploading ? "Mengonversi ke WebP & mengunggah ke RustFS..." : "Tarik & lepas file di sini, atau klik untuk memilih"}
        </span>
        <span className="mt-1 text-xs text-gray-500">
          JPG, PNG otomatis dikonversi & dikompresi ke WebP · GIF, SVG, PDF didukung · Maks. 10 MB
        </span>
        <input
          type="file"
          multiple
          accept="image/*,.pdf"
          disabled={uploading}
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
      </label>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          Memuat galeri media...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          {query ? `Tidak ada file yang cocok dengan "${query}".` : "Belum ada file media yang diunggah."}
        </div>
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-[#fafbfc] text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">File Media</th>
                  <th className="px-4 py-3">Tipe</th>
                  <th className="px-4 py-3">Ukuran</th>
                  <th className="px-4 py-3">Tanggal Upload</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((m) => (
                  <tr key={m.id} className="transition hover:bg-[#fafbfc]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-100">
                          {m.content_type.startsWith("image/") ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={m.url} alt={m.file_name} loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] font-bold uppercase text-gray-500">
                              PDF
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="max-w-xs truncate font-semibold text-gray-900" title={m.file_name}>
                            {m.file_name}
                          </div>
                          <div className="max-w-xs truncate text-[11px] text-gray-400">{m.url}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{m.content_type}</td>
                    <td className="px-4 py-3 text-xs tabular-nums text-gray-600">{formatBytes(m.size)}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDateTime(m.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(m)}
                          className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          {copiedId === m.id ? "Tersalin!" : "Salin URL"}
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(m)}
                            className="cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {items.map((m) => (
            <div key={m.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xs">
              <div className="aspect-[4/3] overflow-hidden bg-gray-100">
                {m.content_type.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.url} alt={m.file_name} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-bold uppercase text-gray-500">
                    PDF
                  </div>
                )}
              </div>
              <div className="p-3">
                <div className="truncate text-xs font-semibold text-gray-900" title={m.file_name}>
                  {m.file_name}
                </div>
                <div className="mt-0.5 text-[11px] text-gray-500">
                  {formatBytes(m.size)} · {formatDateTime(m.created_at)}
                </div>
                <div className="mt-2.5 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(m)}
                    className="flex-1 cursor-pointer rounded-md border border-gray-300 px-2 py-1 text-[11px] font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    {copiedId === m.id ? "Tersalin!" : "Salin URL"}
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(m)}
                      className="cursor-pointer rounded-md border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>
            Halaman {page} dari {totalPages} ({total} file)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
