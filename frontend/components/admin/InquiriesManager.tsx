"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import inbox3d from "@/assets/images/admin/inbox-3d.webp";
import { adminApi, formatDateTime, type AdminInquiry } from "@/lib/adminClient";
import AdminPageHeader from "./AdminPageHeader";
import ViewModeToggle, { useAdminViewMode } from "./ViewModeToggle";

export default function InquiriesManager({ canDelete }: { canDelete: boolean }) {
  const [items, setItems] = useState<AdminInquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [source, setSource] = useState("");
  const [viewMode, handleViewChange] = useAdminViewMode("pipo_admin_inquiries_view", "list");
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
    <div className="space-y-5">
      <AdminPageHeader
        title="Pesan Kemitraan"
        description="Daftar pesan yang dikirim melalui formulir kontak, kemitraan, dan permintaan demo."
        badge={`${total} pesan`}
        actions={<ViewModeToggle value={viewMode} onChange={handleViewChange} />}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <span className="text-xs font-medium text-gray-500">Filter berdasarkan sumber formulir</span>
        <select
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
          aria-label="Filter sumber"
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 outline-none focus:border-brand"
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

      {loading ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-10 text-center text-sm text-gray-500 shadow-2xs">
          Memuat pesan masuk...
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-gray-200/80 bg-white p-12 text-center shadow-2xs">
          <Image src={inbox3d} alt="" width={132} height={132} className="mb-3 h-28 w-auto object-contain" />
          <p className="text-sm font-medium text-gray-500">Belum ada pesan yang masuk.</p>
        </div>
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-[#fafbfc] text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Pengirim</th>
                  <th className="px-4 py-3">Sumber</th>
                  <th className="px-4 py-3">Isi Pesan</th>
                  <th className="px-4 py-3">Tanggal</th>
                  {canDelete && <th className="px-4 py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((inq) => (
                  <tr key={inq.id} className="transition hover:bg-[#fafbfc]">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-gray-900">{inq.name || "Tanpa Nama"}</div>
                      <a href={`mailto:${inq.email}`} className="text-xs font-medium text-brand hover:underline">
                        {inq.email}
                      </a>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-gray-600">
                        {inq.source}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="max-w-md whitespace-pre-wrap text-xs leading-relaxed text-gray-700">
                        {inq.message || <span className="italic text-gray-400">(Tidak ada isi pesan)</span>}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs text-gray-500">{formatDateTime(inq.created_at)}</td>
                    {canDelete && (
                      <td className="px-4 py-3.5 align-top text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(inq)}
                          className="cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Hapus
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((inq) => (
            <article key={inq.id} className="flex flex-col rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-gray-900">{inq.name || "Tanpa Nama"}</span>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-gray-600">
                  {inq.source}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                <a href={`mailto:${inq.email}`} className="font-medium text-brand hover:underline">
                  {inq.email}
                </a>
                <span>·</span>
                <span>{formatDateTime(inq.created_at)}</span>
              </div>
              <p className="mt-3 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                {inq.message || <span className="italic text-gray-400">(Tidak ada isi pesan)</span>}
              </p>
              {canDelete && (
                <div className="mt-4 border-t border-gray-100 pt-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(inq)}
                    className="cursor-pointer rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    Hapus
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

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
