import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowUpRight, Eye, EyeOff, Trash2 } from "lucide-react";

import inbox3d from "@/assets/inbox-3d.webp";
import PageHeader from "@/components/PageHeader";
import Toast, { type ToastMessage } from "@/components/Toast";
import ViewModeToggle, { useViewMode } from "@/components/ViewModeToggle";
import { cmsApi, formatDateTime, publicSiteLink, type AdminComment } from "@/lib/api";

export default function CommentsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [viewMode, handleViewChange] = useViewMode("pipo_admin_comments_view", "list");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastMessage>(null);

  const limit = 20;
  const { data, isLoading, error } = useQuery({
    queryKey: ["cms", "comments", page, statusFilter],
    queryFn: () => cmsApi.listComments(page, limit, statusFilter),
  });

  const items = data?.data ?? [];
  const total = data?.total ?? 0;

  async function toggleVisibility(c: AdminComment) {
    const isVisible = c.status === "approved";
    const nextStatus: "approved" | "hidden" = isVisible ? "hidden" : "approved";
    setBusyId(c.id);
    try {
      await cmsApi.updateCommentStatus(c.id, nextStatus);
      await queryClient.invalidateQueries({ queryKey: ["cms", "comments"] });
      setToast({
        type: "success",
        text: isVisible
          ? `Komentar dari "${c.author_name}" berhasil disembunyikan.`
          : `Komentar dari "${c.author_name}" ditampilkan kembali di situs publik.`,
      });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Gagal memperbarui visibilitas komentar." });
    } finally {
      setBusyId(null);
    }
  }

  async function removeComment(c: AdminComment) {
    if (!window.confirm(`Hapus permanen komentar dari "${c.author_name}"?`)) return;
    setBusyId(c.id);
    try {
      await cmsApi.deleteComment(c.id);
      await queryClient.invalidateQueries({ queryKey: ["cms", "comments"] });
      setToast({ type: "success", text: `Komentar dari "${c.author_name}" berhasil dihapus.` });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Gagal menghapus komentar." });
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Komentar Artikel"
        description="Komentar pembaca otomatis tampil di artikel. Admin dapat menyembunyikan, menampilkan kembali, atau menghapus komentar."
        badge={`${total} komentar`}
        actions={<ViewModeToggle value={viewMode} onChange={handleViewChange} />}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <span className="text-xs font-medium text-gray-500">Filter visibilitas komentar di halaman artikel</span>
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
          {error instanceof Error ? error.message : "Gagal memuat komentar."}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-10 text-center text-sm text-gray-500 shadow-2xs">
          Memuat komentar...
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-gray-200/80 bg-white p-12 text-center shadow-2xs">
          <img src={inbox3d} alt="" width={132} height={132} className="mb-3 h-28 w-auto object-contain" />
          <p className="text-sm font-medium text-gray-500">Belum ada komentar yang masuk.</p>
        </div>
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-[#fafbfc] text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Pengirim</th>
                  <th className="px-4 py-3">Komentar &amp; Artikel</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((c) => {
                  const isVisible = c.status === "approved";
                  return (
                    <tr key={c.id} className={`transition ${isVisible ? "hover:bg-[#fafbfc]" : "bg-gray-50/70"}`}>
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-semibold text-gray-900">{c.author_name}</div>
                        <div className="text-xs text-gray-500">{c.author_email}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <a
                          href={publicSiteLink(`/artikel/${c.post_slug}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                        >
                          /artikel/{c.post_slug}
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                        <p
                          className={`mt-1 max-w-md whitespace-pre-wrap text-xs leading-relaxed ${
                            isVisible ? "text-gray-700" : "text-gray-400 line-through decoration-gray-300"
                          }`}
                        >
                          {c.content}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isVisible ? "bg-emerald-50 text-emerald-700" : "bg-gray-200/80 text-gray-600"
                          }`}
                        >
                          {isVisible ? "Tampil" : "Disembunyikan"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-gray-500">{formatDateTime(c.created_at)}</td>
                      <td className="px-4 py-3.5 align-top text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() => void toggleVisibility(c)}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                              isVisible
                                ? "border border-gray-200 bg-white text-gray-700 hover:border-red-200 hover:bg-red-50 hover:text-brand"
                                : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {isVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {isVisible ? "Sembunyikan" : "Tampilkan"}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() => void removeComment(c)}
                            aria-label={`Hapus komentar ${c.author_name}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((c) => {
            const isVisible = c.status === "approved";
            return (
              <article
                key={c.id}
                className={`flex flex-col rounded-2xl border p-5 shadow-2xs transition ${
                  isVisible ? "border-gray-200/80 bg-white" : "border-gray-200 bg-gray-50/70"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-bold text-gray-900">{c.author_name}</span>
                    <div className="text-xs text-gray-500">{c.author_email}</div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isVisible ? "bg-emerald-50 text-emerald-700" : "bg-gray-200/80 text-gray-600"
                    }`}
                  >
                    {isVisible ? "Tampil" : "Disembunyikan"}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                  <a
                    href={publicSiteLink(`/artikel/${c.post_slug}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                  >
                    /artikel/{c.post_slug}
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                  <span>·</span>
                  <span>{formatDateTime(c.created_at)}</span>
                </div>
                <p
                  className={`mt-3 flex-1 whitespace-pre-wrap text-sm leading-relaxed ${
                    isVisible ? "text-gray-700" : "text-gray-400 line-through decoration-gray-300"
                  }`}
                >
                  {c.content}
                </p>
                <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-3">
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() => void toggleVisibility(c)}
                    className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                      isVisible
                        ? "border border-gray-200 bg-white text-gray-700 hover:border-red-200 hover:bg-red-50 hover:text-brand"
                        : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    {isVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {isVisible ? "Sembunyikan" : "Tampilkan"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() => void removeComment(c)}
                    aria-label={`Hapus komentar ${c.author_name}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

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

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
