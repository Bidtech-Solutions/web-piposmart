"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Link2, MessageCircle, Share2 } from "lucide-react";

import { postsApi } from "@/lib/api";

type Props = {
  slug: string;
  locale: string;
  title: string;
  excerpt?: string;
  shareBody?: string;
  coverUrl?: string;
  trackView: boolean;
  labels: { share: string; copied: string };
};

async function fetchCoverAsImageFile(coverUrl: string, slug: string): Promise<File | null> {
  try {
    const res = await fetch(coverUrl, { credentials: "same-origin" });
    if (!res.ok) return null;
    const blob = await res.blob();

    // Konversi ke JPEG via canvas agar kompatibel 100% di WhatsApp Android & iOS.
    try {
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        const jpegBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), "image/jpeg", 0.92),
        );
        if (jpegBlob) {
          return new File([jpegBlob], `${slug || "piposmart-artikel"}.jpg`, { type: "image/jpeg" });
        }
      } else {
        bitmap.close();
      }
    } catch {
      // Fallback ke file asli jika canvas tidak tersedia.
    }

    const ext = blob.type.includes("png") ? "png" : blob.type.includes("webp") ? "webp" : "jpg";
    return new File([blob], `${slug || "piposmart-artikel"}.${ext}`, { type: blob.type || "image/jpeg" });
  } catch {
    return null;
  }
}

export default function ArticleMetaActions({
  slug,
  locale,
  title,
  excerpt,
  shareBody,
  coverUrl,
  trackView,
  labels,
}: Props) {
  const [open, setOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copiedMode, setCopiedMode] = useState<"text" | "link" | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!trackView) return;
    void postsApi.trackView(slug, locale);
  }, [slug, locale, trackView]);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function buildShareParts(maxBodyChars = 0) {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const cleanExcerpt = (excerpt ?? "").trim();
    const cleanBody = (shareBody ?? "").trim();
    const ctaLine = locale === "en" ? "Read more on Piposmart:" : "Baca selengkapnya di Piposmart:";

    // Gabungkan ringkasan + isi lengkap tanpa mengulang ringkasan jika isi sudah diawali ringkasan yang sama.
    let combinedBody = "";
    if (cleanBody && cleanExcerpt) {
      const bodyStartsWithExcerpt = cleanBody.toLowerCase().startsWith(cleanExcerpt.toLowerCase());
      combinedBody = bodyStartsWithExcerpt ? cleanBody : `${cleanExcerpt}\n\n${cleanBody}`;
    } else {
      combinedBody = cleanBody || cleanExcerpt;
    }

    if (maxBodyChars > 0 && combinedBody.length > maxBodyChars) {
      combinedBody = `${combinedBody.slice(0, maxBodyChars).trimEnd()}...`;
    }

    const header = `*${title}*`;
    const bodyText = combinedBody ? `${header}\n\n${combinedBody}` : header;
    const fullText = `${bodyText}\n\n${ctaLine}\n${url}`;
    return { url, bodyText, fullText };
  }

  async function copyContent(mode: "text" | "link") {
    const { url, fullText } = buildShareParts();
    try {
      await navigator.clipboard.writeText(mode === "text" ? fullText : url);
      setCopiedMode(mode);
      setTimeout(() => {
        setCopiedMode(null);
        setOpen(false);
      }, 1400);
    } catch {
      // clipboard denied
    }
  }

  async function shareWhatsApp() {
    const { fullText } = buildShareParts();
    setSharing(true);
    try {
      // Di HP modern (Android/iOS), kirim file gambar cover + teks artikel secara langsung.
      if (coverUrl && typeof navigator !== "undefined" && typeof navigator.share === "function") {
        const file = await fetchCoverAsImageFile(coverUrl, slug);
        if (file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title, text: fullText });
            setOpen(false);
            return;
          } catch (err) {
            if (err instanceof DOMException && err.name === "AbortError") {
              return;
            }
          }
        }
      }
      // Di Desktop / browser tanpa file share: buka WhatsApp dengan isi lengkap tulisan artikel + URL.
      const { fullText: waText } = buildShareParts(3000);
      const waUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      setOpen(false);
    } finally {
      setSharing(false);
    }
  }

  async function downloadPoster() {
    if (!coverUrl) return;
    const file = await fetchCoverAsImageFile(coverUrl, slug);
    if (!file) {
      window.open(coverUrl, "_blank", "noopener,noreferrer");
      setOpen(false);
      return;
    }
    const objUrl = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objUrl);
    setOpen(false);
  }

  async function shareNative() {
    const { url, bodyText, fullText } = buildShareParts();
    if (!navigator.share) return;
    setSharing(true);
    try {
      if (coverUrl) {
        const file = await fetchCoverAsImageFile(coverUrl, slug);
        if (file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title, text: fullText });
          setOpen(false);
          return;
        }
      }
      await navigator.share({ title, text: bodyText, url });
      setOpen(false);
    } catch {
      // cancelled
    } finally {
      setSharing(false);
    }
  }

  const isEn = locale === "en";

  return (
    <div ref={menuRef} className="relative flex items-center gap-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:border-brand hover:text-brand"
      >
        {copiedMode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
        {copiedMode ? labels.copied : labels.share}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-64 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl"
        >
          <div className="flex items-center gap-2.5 border-b border-gray-100 px-2.5 py-2">
            {coverUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-black/5" />
            )}
            <div className="min-w-0">
              <div className="line-clamp-1 text-xs font-bold text-gray-900">{title}</div>
              {excerpt && <p className="mt-0.5 line-clamp-1 text-[11px] text-gray-500">{excerpt}</p>}
            </div>
          </div>

          <div className="mt-1 space-y-0.5 text-xs">
            <button
              type="button"
              role="menuitem"
              disabled={sharing}
              onClick={() => void shareWhatsApp()}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-gray-700 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-60"
            >
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              <span>
                {sharing
                  ? isEn
                    ? "Preparing image..."
                    : "Menyiapkan gambar..."
                  : isEn
                    ? "Share to WhatsApp"
                    : "Bagikan ke WhatsApp"}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => void copyContent("text")}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-gray-700 transition hover:bg-gray-50 hover:text-brand"
            >
              {copiedMode === "text" ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4 text-gray-500" />
              )}
              <span>
                {copiedMode === "text"
                  ? labels.copied
                  : isEn
                    ? "Copy Text & Link"
                    : "Salin Teks & Link"}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => void copyContent("link")}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-gray-700 transition hover:bg-gray-50 hover:text-brand"
            >
              {copiedMode === "link" ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Link2 className="h-4 w-4 text-gray-500" />
              )}
              <span>
                {copiedMode === "link"
                  ? labels.copied
                  : isEn
                    ? "Copy Link Only"
                    : "Salin Link Saja"}
              </span>
            </button>

            {coverUrl && (
              <button
                type="button"
                role="menuitem"
                onClick={() => void downloadPoster()}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-gray-700 transition hover:bg-gray-50 hover:text-brand"
              >
                <Download className="h-4 w-4 text-gray-500" />
                <span>{isEn ? "Download Poster Image" : "Unduh Gambar Poster"}</span>
              </button>
            )}

            {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
              <button
                type="button"
                role="menuitem"
                disabled={sharing}
                onClick={() => void shareNative()}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-gray-700 transition hover:bg-gray-50 hover:text-brand disabled:opacity-60"
              >
                <Share2 className="h-4 w-4 text-gray-500" />
                <span>{isEn ? "More Apps..." : "Aplikasi Lainnya..."}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
