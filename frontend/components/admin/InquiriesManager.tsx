"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import inbox3d from "@/assets/images/admin/inbox-3d.webp";
import { adminApi, formatDateTime, type AdminInquiry } from "@/lib/adminClient";

export default function InquiriesManager({ canDelete }: { canDelete: boolean }) {
  const [items, setItems] = useState<AdminInquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [source, setSource] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");

  const limit = 20;
  const requestKey = `${page}|${source}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    adminApi
      .listInquiries(page, limit, source)
      .then((res) => {
        if (!active) return;
        setItems(res.data);
        setTotal(res.total);
        setError("");
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Gagal memuat pesan masuk.");
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [page, source, requestKey]);

  async function handleDelete(inq: AdminInquiry) {
    if (!window.confirm(`Hapus pesan dari "${inq.name || inq.email}"?`)) return;
    try {
      await adminApi.deleteInquiry(inq.id);
      setItems((prev) => prev.filter((i) => i.id !== inq.id));
      setTotal((t) => Math.max(0, t - 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus pesan.");
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="border-l-[3px] border-brand pl-3 font-heading text-xl font-bold text-gray-900 sm:text-2xl">
            Pesan Kemitraan
          </h1>
          <p className="mt-1 pl-3.5 text-xs text-gray-500 sm:text-sm">
            Daftar pesan yang dikirim melalui formulir kontak & kemitraan.
          </p>
        </div>
        <select
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
          aria-label="Filter sumber"
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-brand"
        >
          <option value="">Semua Sumber</option>
          <option value="partnership">Kemitraan</option>
          <option value="contact">Kontak</option>
          <option value="trial">Coba Gratis</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">Memuat pesan masuk...</div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <Image src={inbox3d} alt="" width={132} height={132} className="mb-3 h-28 w-auto object-contain" />
            <p className="text-sm font-medium text-gray-500">Belum ada pesan yang masuk.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((inq) => (
              <li key={inq.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-gray-900">{inq.name || "Tanpa Nama"}</span>
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium uppercase text-gray-600">
                      {inq.source}
                    </span>
                    <span className="text-xs text-gray-400">· {formatDateTime(inq.created_at)}</span>
                  </div>
                  <a href={`mailto:${inq.email}`} className="mt-0.5 inline-block text-xs font-medium text-brand hover:underline">
                    {inq.email}
                  </a>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                    {inq.message || <span className="italic text-gray-400">(Tidak ada isi pesan)</span>}
                  </p>
                </div>

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(inq)}
                    className="shrink-0 cursor-pointer self-start rounded-md border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    Hapus
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>
            Halaman {page} dari {totalPages} ({total} pesan)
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
