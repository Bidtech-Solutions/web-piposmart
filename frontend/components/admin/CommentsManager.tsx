"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Eye, EyeOff } from "lucide-react";

import inbox3d from "@/assets/images/admin/inbox-3d.webp";
import { adminApi, formatDateTime, type AdminComment } from "@/lib/adminClient";
import AdminToast, { type ToastMessage } from "./AdminToast";

export default function CommentsManager() {
  const [items, setItems] = useState<AdminComment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<ToastMessage>(null);

  const limit = 20;
  const requestKey = `${page}|${statusFilter}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    adminApi
      .listComments(page, limit, statusFilter)
      .then((res) => {
        if (!active) return;
        setItems(res.data);
        setTotal(res.total);
        setError("");
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Gagal memuat komentar.");
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [page, statusFilter, requestKey]);

  async function toggleVisibility(c: AdminComment) {
    const isVisible = c.status === "approved";
    const nextStatus: "approved" | "hidden" = isVisible ? "hidden" : "approved";
    setBusyId(c.id);
    setError("");
    try {
      await adminApi.updateCommentStatus(c.id, nextStatus);
      setItems((prev) =>
        statusFilter && statusFilter !== nextStatus
          ? prev.filter((it) => it.id !== c.id)
          : prev.map((it) => (it.id === c.id ? { ...it, status: nextStatus } : it)),
      );
      setToast({
        type: "success",
        text: isVisible
          ? `Komentar dari "${c.author_name}" berhasil disembunyikan.`
          : `Komentar dari "${c.author_name}" ditampilkan kembali di situs publik.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui visibilitas komentar.";
      setError(msg);
      setToast({ type: "error", text: msg });
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="border-l-[3px] border-brand pl-3 font-heading text-xl font-bold text-gray-900 sm:text-2xl">
            Komentar Artikel
          </h1>
          <p className="mt-1 pl-3.5 text-xs text-gray-500 sm:text-sm">
            Komentar pembaca otomatis tampil di artikel. Admin dapat menyembunyikan atau menampilkan kembali komentar.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter visibilitas komentar"
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 outline-none focus:border-brand"
        >
          <option value="">Semua Komentar</option>
          <option value="approved">Tampil</option>
          <option value="hidden">Disembunyikan</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">Memuat komentar...</div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <Image src={inbox3d} alt="" width={132} height={132} className="mb-3 h-28 w-auto object-contain" />
            <p className="text-sm font-medium text-gray-500">Belum ada komentar yang masuk.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((c) => {
              const isVisible = c.status === "approved";
              return (
                <li
                  key={c.id}
                  className={`flex flex-col gap-3 p-5 transition sm:flex-row sm:items-start sm:justify-between ${
                    isVisible ? "" : "bg-gray-50/70"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">{c.author_name}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isVisible
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-gray-200/80 text-gray-600"
                        }`}
                      >
                        {isVisible ? "Tampil" : "Disembunyikan"}
                      </span>
                      <span className="text-xs text-gray-400">· {formatDateTime(c.created_at)}</span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                      <span>{c.author_email}</span>
                      {c.author_website && (
                        <a
                          href={c.author_website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-brand hover:underline"
                        >
                          {c.author_website}
                        </a>
                      )}
                      <Link
                        href={`/artikel/${c.post_slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-gray-700 hover:text-brand hover:underline"
                      >
                        /artikel/{c.post_slug}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                    <p
                      className={`mt-2 whitespace-pre-wrap text-sm leading-relaxed ${
                        isVisible ? "text-gray-700" : "text-gray-400 line-through decoration-gray-300"
                      }`}
                    >
                      {c.content}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => void toggleVisibility(c)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                        isVisible
                          ? "border border-gray-200 bg-white text-gray-700 hover:border-red-200 hover:bg-red-50 hover:text-brand"
                          : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {isVisible ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Sembunyikan
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Tampilkan
                        </>
                      )}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>
            Halaman {page} dari {totalPages} ({total} komentar)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="cursor-pointer rounded-xl border border-gray-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="cursor-pointer rounded-xl border border-gray-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
