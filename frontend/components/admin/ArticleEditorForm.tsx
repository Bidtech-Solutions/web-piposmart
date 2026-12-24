"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, Pencil, Plus, Upload, X } from "lucide-react";

import promoBanner3d from "@/assets/images/admin/promo-banner-3d.webp";
import { ARTICLE_CATEGORIES, adminApi, formatDateTime, slugify } from "@/lib/adminClient";
import type { Post } from "@/lib/api";
import AdminToast, { type ToastMessage } from "./AdminToast";
import MediaPickerModal from "./MediaPickerModal";
import RichTextEditor from "./RichTextEditor";

type Props = {
  initial?: Post;
  kind?: "article" | "promo";
};

export default function ArticleEditorForm({ initial, kind = "article" }: Props) {
  // Tulisan lama membawa jenisnya sendiri.
  const type = initial?.type ?? kind;
  const isPromo = type === "promo";
  const base = isPromo ? "/admin/promo" : "/admin/artikel";
  const router = useRouter();
  const isEdit = Boolean(initial);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [locale, setLocale] = useState<"id" | "en">((initial?.locale as "id" | "en") ?? "id");
  const [category, setCategory] = useState(initial?.category ?? (isPromo ? "Promo" : ""));
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [content, setContent] = useState(initial?.content ?? "<p></p>");
  const [coverUrl, setCoverUrl] = useState(initial?.cover_url ?? "");
  const [status, setStatus] = useState<"draft" | "published">(initial?.status ?? "draft");
  const [featuredPromo, setFeaturedPromo] = useState(Boolean(initial?.featured_promo));
  const [promoOrder, setPromoOrder] = useState(initial?.promo_order ?? 0);

  const [previewMode, setPreviewMode] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [toast, setToast] = useState<ToastMessage>(null);

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (!slugTouched) setSlug(slugify(nextTitle));
  }

  async function handleDirectCoverUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setError("");
    try {
      const uploaded = await adminApi.uploadMedia(file);
      setCoverUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah cover.");
    } finally {
      setUploadingCover(false);
    }
  }

  async function submitWithStatus(targetStatus: "draft" | "published") {
    const cleanTitle = title.trim();
    const cleanSlug = slugify(slug || title);
    if (!cleanTitle) {
      const msg = "Judul artikel wajib diisi.";
      setError(msg);
      setToast({ type: "error", text: msg });
      return;
    }
    if (!cleanSlug) {
      const msg = "Slug URL wajib diisi (gunakan huruf kecil, angka, dan tanda hubung).";
      setError(msg);
      setToast({ type: "error", text: msg });
      return;
    }

    setSaving(true);
    setError("");
    setSavedMsg("");
    setStatus(targetStatus);
    try {
      const payload = {
        title: cleanTitle,
        type,
        slug: cleanSlug,
        locale,
        category: category.trim(),
        excerpt: excerpt.trim(),
        content,
        cover_url: coverUrl.trim(),
        status: targetStatus,
        featured_promo: featuredPromo,
        promo_order: Number.isFinite(promoOrder) ? promoOrder : 0,
      };
      if (isEdit && initial) {
        await adminApi.updatePost(initial.id, payload);
        const msg =
          targetStatus === "published"
            ? "Artikel berhasil diperbarui & dipublikasikan!"
            : "Draft artikel berhasil disimpan!";
        setSavedMsg(msg);
        setToast({
          type: "success",
          text: msg,
          linkHref: targetStatus === "published" ? `/artikel/${cleanSlug}` : undefined,
          linkLabel: targetStatus === "published" ? "Lihat di situs publik" : undefined,
        });
        router.refresh();
      } else {
        const created = await adminApi.createPost(payload);
        const sp = new URLSearchParams({
          notice: "created",
          published: targetStatus === "published" ? "1" : "0",
          slug: created.slug,
        });
        router.replace(`${base}?${sp.toString()}`);
        router.refresh();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan artikel.";
      setError(msg);
      setToast({ type: "error", text: msg });
    } finally {
      setSaving(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitWithStatus(status);
  }

  async function handleDelete() {
    if (!initial) return;
    if (!window.confirm(`Hapus artikel "${initial.title}" secara permanen?`)) return;
    setDeleting(true);
    setError("");
    try {
      await adminApi.deletePost(initial.id);
      router.replace(`${base}?notice=deleted`);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menghapus artikel.";
      setError(msg);
      setToast({ type: "error", text: msg });
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleFormSubmit} className="flex flex-1 flex-col">
      {/* Topbar Aksi Editor (sesuai Gambar 1) */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200/80 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 text-sm">
          <Link
            href={base}
            aria-label="Kembali ke daftar artikel"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link href={base} className="text-gray-500 hover:text-gray-900">
            {isPromo ? "Promo" : "Artikel"}
          </Link>
          <span className="text-gray-300">/</span>
          <span className="font-semibold text-gray-900">{isEdit ? (isPromo ? "Edit promo" : "Edit artikel") : isPromo ? "Promo baru" : "Artikel baru"}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              status === "published"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-gray-200 bg-gray-50 text-gray-600"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${status === "published" ? "bg-emerald-500" : "bg-gray-400"}`} />
            {status === "published" ? "Terbit" : "Draft"}
          </span>

          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              previewMode
                ? "border-brand bg-[#fdecec] text-brand"
                : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {previewMode ? "Kembali Edit" : "Pratinjau"}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => submitWithStatus("draft")}
            className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
          >
            {saving && status === "draft" ? "Menyimpan..." : "Simpan Draft"}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => submitWithStatus("published")}
            className="cursor-pointer rounded-lg bg-brand px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark disabled:opacity-60"
          >
            {saving && status === "published"
              ? "Memproses..."
              : isEdit && initial?.status === "published"
                ? "Perbarui"
                : "Publikasikan"}
          </button>
        </div>
      </header>

      {/* Body Editor: Kanvas Kiri + Pengaturan Kanan */}
      <div className="mx-auto w-full max-w-[1260px] flex-1 space-y-4 p-4 sm:p-6">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {error}
          </div>
        )}
        {savedMsg && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <span>{savedMsg}</span>
            {status === "published" && (slug || initial?.slug) && (
              <Link href={`/artikel/${slug || initial?.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                Lihat di situs publik
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_310px] xl:items-start">
          {/* Kanvas Utama */}
          {previewMode ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-2xs sm:p-8">
              {category && (
                <span className="inline-flex rounded-full border border-red-100 bg-red-50 px-3 py-0.5 text-xs font-semibold text-brand">
                  {category}
                </span>
              )}
              <h1 className="mt-3 font-heading text-3xl font-bold text-gray-950">{title || "Judul Artikel"}</h1>
              {excerpt && <p className="mt-2 text-base text-gray-600">{excerpt}</p>}
              {coverUrl && (
                <div className="mt-5 overflow-hidden rounded-2xl border border-gray-100 bg-gray-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverUrl} alt="" className="h-auto max-h-[380px] w-full object-cover" />
                </div>
              )}
              <div
                className="tiptap-content mt-6 text-base leading-relaxed text-gray-800"
                dangerouslySetInnerHTML={{ __html: content }}
              />
            </div>
          ) : (
            <RichTextEditor
              value={content}
              onChange={setContent}
              headerSlot={
                <div className="space-y-4">
                  {/* Banner Cover inline dengan tombol overlay "Ganti cover" */}
                  <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-100">
                    {coverUrl ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={coverUrl} alt="Cover artikel" className="max-h-[300px] w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setCoverPickerOpen(true)}
                          className="absolute left-3.5 top-3.5 cursor-pointer rounded-lg bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs transition hover:bg-black/80"
                        >
                          Ganti cover
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCoverPickerOpen(true)}
                        className="flex h-48 w-full cursor-pointer flex-col items-center justify-center gap-2 bg-[linear-gradient(135deg,#fff6f7_0%,#fff0f2_100%)] text-center text-gray-600 transition hover:bg-[#ffe8eb] hover:text-gray-900"
                      >
                        <Image src={promoBanner3d} alt="" width={160} height={114} className="h-24 w-auto rounded-xl object-contain shadow-2xs" />
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                          <Plus className="h-4 w-4 text-brand" />
                          Tambahkan Cover Artikel
                        </span>
                        <span className="text-xs text-gray-500">Pilih dari Galeri Media atau upload gambar (otomatis ke WebP)</span>
                      </button>
                    )}
                  </div>

                  {/* Input Judul inline + ikon pensil */}
                  <div className="relative rounded-xl border border-brand/30 bg-white px-4 py-2.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
                    <input
                      id="post-title"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Tulis judul artikel di sini..."
                      className="w-full pr-8 font-heading text-2xl font-bold text-gray-900 placeholder:text-gray-400 outline-none"
                    />
                    <Pencil
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand"
                    />
                  </div>

                  {/* Metadata bar live */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    <span className="rounded-md bg-gray-100 px-2.5 py-0.5 font-medium text-gray-700">
                      {category || "Tanpa kategori"}
                    </span>
                    <span>{formatDateTime(initial?.published_at ?? initial?.updated_at) || "Belum terbit"}</span>
                    <span>· {initial?.views ?? 0} kali dibaca</span>
                    <span className="uppercase">· {locale}</span>
                  </div>
                </div>
              }
            />
          )}

          {/* Panel Kanan: Pengaturan artikel (sesuai Gambar 1) */}
          <aside className="space-y-5 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
            <h2 className="font-heading text-base font-bold text-gray-900">Pengaturan artikel</h2>

            {/* Bahasa: Radio button */}
            <div>
              <div className="text-xs font-semibold text-gray-700">Bahasa</div>
              <div className="mt-2 flex items-center gap-5 text-xs text-gray-700">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name="post-locale"
                    value="id"
                    checked={locale === "id"}
                    onChange={() => setLocale("id")}
                    className="accent-brand"
                  />
                  Indonesia (ID)
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name="post-locale"
                    value="en"
                    checked={locale === "en"}
                    onChange={() => setLocale("en")}
                    className="accent-brand"
                  />
                  English (EN)
                </label>
              </div>
            </div>

            {/* Kategori */}
            <div>
              <label htmlFor="post-category" className="block text-xs font-semibold text-gray-700">
                Kategori
              </label>
              <select
                id="post-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 outline-none focus:border-brand"
              >
                <option value="">Tanpa kategori</option>
                {ARTICLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Slug URL */}
            <div>
              <label htmlFor="post-slug" className="block text-xs font-semibold text-gray-700">
                Slug URL
              </label>
              <input
                id="post-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                onBlur={() => setSlug(slugify(slug))}
                placeholder="judul-artikel-anda"
                className="mt-1.5 block w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-900 outline-none focus:border-brand"
              />
              <p className="mt-1 text-[11px] text-gray-400">Gunakan huruf kecil, angka, dan tanda hubung (-).</p>
            </div>

            {/* Ringkasan / Excerpt */}
            <div>
              <label htmlFor="post-excerpt" className="block text-xs font-semibold text-gray-700">
                Ringkasan (Excerpt)
              </label>
              <textarea
                id="post-excerpt"
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Subjudul singkat di bawah judul & kartu daftar artikel."
                className="mt-1.5 block w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-900 outline-none focus:border-brand"
              />
            </div>

            {/* Cover Artikel */}
            <div>
              <div className="text-xs font-semibold text-gray-700">Cover Artikel</div>
              {coverUrl && (
                <div className="relative mt-2 overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverUrl} alt="Preview cover" className="aspect-[16/10] w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setCoverUrl("")}
                    aria-label="Hapus cover"
                    className="absolute right-2 top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-black/60 text-white hover:bg-black/80"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCoverPickerOpen(true)}
                  className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  Pilih dari galeri
                </button>
                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingCover ? "Mengunggah..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingCover}
                    onChange={(e) => void handleDirectCoverUpload(e.target.files)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Promo Menarik Beranda */}
            {isPromo && (
              <div className="rounded-xl border border-red-100 bg-[#fff7f7] p-3.5">
                <label className="flex cursor-pointer items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-gray-900">Promo Menarik Beranda</div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-gray-500">
                      Tampilkan artikel ini pada slider Promo Menarik di Beranda & halaman Harga.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={featuredPromo}
                    onChange={(e) => setFeaturedPromo(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                  />
                </label>
                {featuredPromo && (
                  <div className="mt-3 border-t border-red-100 pt-2.5">
                    <label htmlFor="post-promo-order" className="block text-[11px] font-semibold text-gray-700">
                      Urutan Tampil (angka kecil tampil duluan)
                    </label>
                    <input
                      id="post-promo-order"
                      type="number"
                      min={0}
                      max={999}
                      value={promoOrder}
                      onChange={(e) => setPromoOrder(Number(e.target.value) || 0)}
                      className="mt-1 block w-24 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-900 outline-none focus:border-brand"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Status */}
            <div>
              <label htmlFor="post-status" className="block text-xs font-semibold text-gray-700">
                Status
              </label>
              <select
                id="post-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as "draft" | "published")}
                className="mt-1.5 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 outline-none focus:border-brand"
              >
                <option value="draft">• Draft</option>
                <option value="published">• Terbit (Published)</option>
              </select>
              <p className="mt-1.5 text-[11px] leading-relaxed text-gray-400">
                Draft: hanya terlihat di dashboard. Publikasikan untuk menampilkan di situs publik.
              </p>
            </div>

            {isEdit && (
              <div className="border-t border-gray-100 pt-4">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="w-full cursor-pointer rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                >
                  {deleting ? "Menghapus..." : "Hapus Artikel"}
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>

      <MediaPickerModal
        open={coverPickerOpen}
        onClose={() => setCoverPickerOpen(false)}
        onSelect={(url) => setCoverUrl(url)}
      />

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </form>
  );
}
