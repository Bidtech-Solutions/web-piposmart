"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Plus, Star } from "lucide-react";

import articlesBanner3d from "@/assets/images/admin/articles-banner-3d.webp";
import promoBanner3d from "@/assets/images/admin/promo-banner-3d.webp";
import { adminApi, formatDateTime } from "@/lib/adminClient";
import type { Post } from "@/lib/api";
import AdminToast, { type ToastMessage } from "./AdminToast";
import ViewModeToggle, { type ViewMode } from "./ViewModeToggle";

const VIEW_KEY = "pipo_admin_articles_view";

type Props = {
  kind?: "article" | "promo";
  initialStatus?: string;
  initialQuery?: string;
  initialFeaturedOnly?: boolean;
  initialNotice?: string;
  initialNoticePublished?: boolean;
  initialNoticeSlug?: string;
};

function buildInitialNotice(notice: string, published: boolean, slug: string, label: string): ToastMessage {
  if (notice === "created") {
    return {
      type: "success",
      text: published ? `${label} baru berhasil ditambahkan dan dipublikasikan!` : `Draf ${label.toLowerCase()} baru berhasil disimpan!`,
      linkHref: published && slug ? `/artikel/${slug}` : undefined,
      linkLabel: published && slug ? "Lihat di situs publik" : undefined,
    };
  }
  if (notice === "deleted") {
    return { type: "success", text: `${label} berhasil dihapus.` };
  }
  return null;
}

export default function ArticlesManager({
  kind = "article",
  initialStatus = "",
  initialQuery = "",
  initialFeaturedOnly = false,
  initialNotice = "",
  initialNoticePublished = false,
  initialNoticeSlug = "",
}: Props) {
  const isPromo = kind === "promo";
  const label = isPromo ? "Promo" : "Artikel";
  const noun = label.toLowerCase();
  const base = isPromo ? "/admin/promo" : "/admin/artikel";
  const [items, setItems] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const [locale, setLocale] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(initialFeaturedOnly);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastMessage>(() =>
    buildInitialNotice(initialNotice, initialNoticePublished, initialNoticeSlug, label),
  );

  const limit = 12;
  const requestKey = `${page}|${q.trim()}|${status}|${locale}|${featuredOnly ? "1" : "0"}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_KEY);
      if (saved === "grid" || saved === "list") {
        queueMicrotask(() => setViewMode(saved));
      }
    } catch {
      // ignore storage errors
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
        .listPosts({ page, limit, q: q.trim(), status, locale, featuredPromo: featuredOnly, type: kind })
        .then((res) => {
          if (!active) return;
          setItems(res.data);
          setTotal(res.total);
          setError("");
        })
        .catch((err: Error) => {
          if (active) setError(err.message || "Gagal memuat daftar artikel.");
        })
        .finally(() => {
          if (active) setLoadedKey(requestKey);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, q, status, locale, featuredOnly, kind, requestKey]);

  async function handleTogglePromo(post: Post) {
    const nextFeatured = !post.featured_promo;
    setBusyId(post.id);
    try {
      const updated = await adminApi.updatePost(post.id, {
        type: kind,
        slug: post.slug,
        locale: post.locale,
        title: post.title,
        category: post.category ?? "",
        excerpt: post.excerpt ?? "",
        content: post.content ?? "",
        cover_url: post.cover_url ?? "",
        status: post.status,
        featured_promo: nextFeatured,
        promo_order: post.promo_order ?? 0,
      });
      setItems((prev) =>
        featuredOnly && !nextFeatured
          ? prev.filter((p) => p.id !== post.id)
          : prev.map((p) => (p.id === post.id ? { ...p, featured_promo: updated.featured_promo } : p)),
      );
      setToast({
        type: "success",
        text: nextFeatured
          ? `"${post.title}" ditampilkan di Promo Menarik Beranda.`
          : `"${post.title}" dilepas dari Promo Menarik Beranda.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui status promo beranda.";
      setError(msg);
      setToast({ type: "error", text: msg });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(post: Post) {
    if (!window.confirm(`Hapus ${noun} "${post.title}" secara permanen?`)) return;
    setBusyId(post.id);
    try {
      await adminApi.deletePost(post.id);
      setItems((prev) => prev.filter((p) => p.id !== post.id));
      setTotal((t) => Math.max(0, t - 1));
      setToast({ type: "success", text: `${label} "${post.title}" berhasil dihapus.` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menghapus artikel.";
      setError(msg);
      setToast({ type: "error", text: msg });
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-5">
      {/* Header halaman konsisten dengan desain Dashboard */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="border-l-[3px] border-brand pl-3 font-heading text-xl font-bold text-gray-900 sm:text-2xl">
            {label}
          </h1>
          <p className="mt-1 pl-3.5 text-xs text-gray-500 sm:text-sm">
            {isPromo
              ? "Kelola promo dan tandai yang tampil di Promo Menarik Beranda"
              : "Kelola artikel seputar usaha laundry"}{" "}
            ({total} {noun}).
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <ViewModeToggle value={viewMode} onChange={handleViewChange} />
          <Link
            href={`${base}/baru`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark sm:text-sm"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            {isPromo ? "Buat Promo Baru" : "Tulis Artikel Baru"}
          </Link>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Cari judul atau slug..."
          className="min-w-[200px] flex-1 rounded-xl border border-gray-200 bg-[#f8f9fb] px-3.5 py-2 text-xs text-gray-900 outline-none transition focus:border-brand focus:bg-white sm:text-sm"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter status"
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 outline-none focus:border-brand"
        >
          <option value="">Semua Status</option>
          <option value="published">Terbit (Published)</option>
          <option value="draft">Draft</option>
        </select>
        <select
          value={locale}
          onChange={(e) => {
            setLocale(e.target.value);
            setPage(1);
          }}
          aria-label="Filter bahasa"
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 outline-none focus:border-brand"
        >
          <option value="">Semua Bahasa</option>
          <option value="id">Indonesia (ID)</option>
          <option value="en">English (EN)</option>
        </select>
        {isPromo && (
          <button
            type="button"
            onClick={() => {
              setFeaturedOnly((v) => !v);
              setPage(1);
            }}
            aria-pressed={featuredOnly}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              featuredOnly
                ? "border-brand bg-[#fdecec] text-brand"
                : "border-gray-200 bg-white text-gray-600 hover:border-brand/40 hover:text-brand"
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${featuredOnly ? "fill-current" : ""}`} />
            Promo Beranda
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Konten List / Grid */}
      {loading ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-12 text-center text-sm text-gray-500 shadow-2xs">
          Memuat artikel...
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-gray-200/80 bg-white p-12 text-center shadow-2xs">
          <Image src={articlesBanner3d} alt="" width={180} height={136} className="mb-4 h-28 w-auto object-contain" />
          <p className="text-sm font-medium text-gray-600">Tidak ada artikel yang cocok dengan filter ini.</p>
          <Link href={`${base}/baru`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            <Plus className="h-4 w-4" />
            Buat {noun} baru
          </Link>
        </div>
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-[#fafbfc] text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Artikel</th>
                  <th className="px-4 py-3">Kategori</th>
                  {isPromo && <th className="px-4 py-3">Promo Beranda</th>}
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Dibaca</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((post) => (
                  <tr key={post.id} className="transition hover:bg-[#fafbfc]">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                          {post.cover_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={post.cover_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-gray-400">
                              No cover
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`${base}/${post.id}`}
                            className="block max-w-xs truncate font-semibold text-gray-900 hover:text-brand"
                          >
                            {post.title}
                          </Link>
                          <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
                            <span className="truncate">/artikel/{post.slug}</span>
                            <span>·</span>
                            <span className="uppercase">{post.locale}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-600">{post.category || "—"}</td>
                    {isPromo && (
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          disabled={busyId === post.id}
                          onClick={() => void handleTogglePromo(post)}
                          title={post.featured_promo ? "Lepas dari Promo Beranda" : "Tampilkan di Promo Beranda"}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-50 ${
                            post.featured_promo
                              ? "bg-[#fdecec] text-brand ring-1 ring-red-200"
                              : "bg-gray-100 text-gray-500 hover:bg-red-50 hover:text-brand"
                          }`}
                        >
                          <Star className={`h-3 w-3 ${post.featured_promo ? "fill-current" : ""}`} />
                          {post.featured_promo ? "Aktif" : "Pin"}
                        </button>
                      </td>
                    )}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          post.status === "published"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {post.status === "published" ? "Terbit" : "Draft"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-gray-500">{post.views ?? 0}×</td>
                    <td className="px-4 py-3.5 text-xs text-gray-500">
                      {formatDateTime(post.published_at ?? post.updated_at)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`${base}/${post.id}`}
                          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          Edit
                        </Link>
                        {post.status === "published" && (
                          <Link
                            href={`/artikel/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50"
                          >
                            Lihat
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        )}
                        <button
                          type="button"
                          disabled={busyId === post.id}
                          onClick={() => handleDelete(post)}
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
        /* Mode Grid (Kartu visual 3 kolom) */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((post) => (
            <article
              key={post.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xs transition hover:border-brand/30 hover:shadow-sm"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-gray-100">
                {post.cover_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.cover_url}
                    alt=""
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <Image
                    src={promoBanner3d}
                    alt=""
                    className="h-full w-full object-cover opacity-80 transition duration-300 group-hover:scale-105"
                  />
                )}
                <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-2xs ${
                      post.status === "published"
                        ? "bg-emerald-500 text-white"
                        : "bg-amber-400 text-gray-900"
                    }`}
                  >
                    {post.status === "published" ? "Terbit" : "Draft"}
                  </span>
                  {post.category && (
                    <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-brand shadow-2xs">
                      {post.category}
                    </span>
                  )}
                </div>
                {isPromo && (
                  <button
                    type="button"
                    disabled={busyId === post.id}
                    onClick={() => void handleTogglePromo(post)}
                    title={post.featured_promo ? "Lepas dari Promo Beranda" : "Tampilkan di Promo Beranda"}
                    className={`absolute right-3 top-3 inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-xs transition disabled:opacity-50 ${
                      post.featured_promo
                        ? "bg-brand text-white"
                        : "bg-white/90 text-gray-700 hover:bg-brand hover:text-white"
                    }`}
                  >
                    <Star className={`h-3 w-3 ${post.featured_promo ? "fill-current" : ""}`} />
                    {post.featured_promo ? "Promo Beranda" : "Pin Beranda"}
                  </button>
                )}
              </div>

              <div className="flex flex-1 flex-col p-4">
                <Link
                  href={`${base}/${post.id}`}
                  className="line-clamp-2 font-heading text-sm font-bold text-gray-900 group-hover:text-brand"
                >
                  {post.title}
                </Link>
                {post.excerpt && (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-gray-500">{post.excerpt}</p>
                )}
                <div className="mt-3 flex items-center justify-between text-[11px] text-gray-400">
                  <span>{formatDateTime(post.published_at ?? post.updated_at)}</span>
                  <span>
                    {post.views ?? 0}× dibaca · <span className="uppercase">{post.locale}</span>
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-3">
                  <Link
                    href={`${base}/${post.id}`}
                    className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-center text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Edit
                  </Link>
                  {post.status === "published" && (
                    <Link
                      href={`/artikel/${post.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                    >
                      Lihat
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  )}
                  <button
                    type="button"
                    disabled={busyId === post.id}
                    onClick={() => handleDelete(post)}
                    className="cursor-pointer rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>
            Menampilkan halaman {page} dari {totalPages} ({total} artikel)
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
