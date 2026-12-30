import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { X } from "lucide-react";

import { cmsApi, formatBytes } from "@/lib/api";

type Props = {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string, alt?: string) => void;
};

export default function MediaPickerModal({ open, onClose, onSelect }: Props) {
  const queryClient = useQueryClient();
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["cms", "media-picker", query],
    queryFn: () => cmsApi.listMedia(1, 60, query),
    enabled: open,
  });

  if (!open) return null;

  const items = (data?.data ?? []).filter((m) => m.content_type.startsWith("image/"));
  const errMsg = uploadError || (error instanceof Error ? error.message : "");

  async function handleUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      const uploaded = await cmsApi.uploadMedia(file);
      await queryClient.invalidateQueries({ queryKey: ["cms", "media"] });
      await queryClient.invalidateQueries({ queryKey: ["cms", "media-picker"] });
      onSelect(uploaded.url, uploaded.file_name);
      onClose();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pilih atau Upload Gambar"
        className="relative z-10 flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="font-heading text-base font-bold text-gray-900">Pilih atau Upload Gambar</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 border-b border-gray-100 bg-gray-50 px-5 py-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-white px-4 py-4 text-center transition hover:border-brand">
            <span className="text-sm font-semibold text-gray-800">
              {uploading
                ? "Mengonversi ke WebP & mengunggah..."
                : "Klik untuk upload gambar baru (JPG/PNG otomatis ke WebP — maks. 10 MB)"}
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={(e) => void handleUpload(e.target.files)}
              className="hidden"
            />
          </label>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(queryInput.trim());
            }}
            className="flex gap-2"
          >
            <input
              type="search"
              value={queryInput}
              onChange={(e) => {
                setQueryInput(e.target.value);
                if (e.target.value === "") setQuery("");
              }}
              placeholder="Cari nama gambar (mis. poster, promo, hero, fitur)..."
              className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-900 outline-none focus:border-brand"
            />
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-gray-800"
            >
              Cari
            </button>
          </form>
          {errMsg && <p className="text-xs font-medium text-red-600">{errMsg}</p>}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {isLoading ? (
            <p className="py-10 text-center text-sm text-gray-500">Memuat galeri media...</p>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">
              {query
                ? `Tidak ada gambar yang cocok dengan "${query}".`
                : "Belum ada gambar di galeri. Silakan upload gambar baru di atas."}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSelect(m.url, m.file_name);
                    onClose();
                  }}
                  className="group cursor-pointer overflow-hidden rounded-xl border border-gray-200 bg-white text-left transition hover:border-brand hover:shadow-sm"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-gray-100">
                    <img
                      src={m.url}
                      alt={m.file_name}
                      loading="lazy"
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2">
                    <div className="truncate text-xs font-medium text-gray-800" title={m.file_name}>
                      {m.file_name}
                    </div>
                    <div className="text-[11px] text-gray-500">{formatBytes(m.size)}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
