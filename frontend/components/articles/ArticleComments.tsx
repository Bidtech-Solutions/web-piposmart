"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ChevronDown, ChevronUp, Reply, X } from "lucide-react";

import type { Dictionary } from "@/i18n";
import { ApiError, commentsApi, type ArticleComment } from "@/lib/api";

type Copy = Dictionary["articles"]["comments"];

const INITIAL_VISIBLE = 3;

type Props = {
  slug: string;
  locale: string;
  initialComments: ArticleComment[];
  copy: Copy;
};

function formatDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function ArticleComments({ slug, locale, initialComments, copy }: Props) {
  const [comments, setComments] = useState<ArticleComment[]>(initialComments);
  const [showAll, setShowAll] = useState(false);
  const [replyTo, setReplyTo] = useState<ArticleComment | null>(null);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (status !== "success" || !feedback) return;
    const timer = setTimeout(() => {
      setFeedback("");
      setStatus("idle");
    }, 4000);
    return () => clearTimeout(timer);
  }, [status, feedback]);

  const topLevel = comments
    .filter((c) => !c.parent_id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const repliesByParent = new Map<number, ArticleComment[]>();
  for (const c of comments) {
    if (!c.parent_id) continue;
    const list = repliesByParent.get(c.parent_id) ?? [];
    list.push(c);
    repliesByParent.set(c.parent_id, list);
  }
  for (const list of repliesByParent.values()) {
    list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }

  const visibleTopLevel = showAll ? topLevel : topLevel.slice(0, INITIAL_VISIBLE);
  const hiddenCount = Math.max(0, topLevel.length - INITIAL_VISIBLE);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanMsg = message.trim();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanMsg) {
      setStatus("error");
      setFeedback(copy.errorMessage);
      return;
    }
    if (!cleanName) {
      setStatus("error");
      setFeedback(copy.errorName);
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStatus("error");
      setFeedback(copy.errorEmail);
      return;
    }

    setStatus("submitting");
    setFeedback("");
    try {
      const created = await commentsApi.create(slug, {
        parent_id: replyTo?.id ?? null,
        author_name: cleanName,
        author_email: cleanEmail,
        author_website: website.trim(),
        content: cleanMsg,
      });
      setComments((prev) => [created, ...prev]);
      setStatus("success");
      setFeedback(copy.successPending);
      setMessage("");
      setName("");
      setEmail("");
      setWebsite("");
      setReplyTo(null);
    } catch (err) {
      setStatus("error");
      setFeedback(err instanceof ApiError && err.message ? err.message : copy.errorGeneral);
    }
  }

  const inputBase =
    "mt-1.5 block w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15";

  return (
    <section aria-labelledby="leave-reply-heading" className="mt-14 space-y-8 border-t border-gray-200 pt-10">
      {/* Daftar komentar: maksimal 3 tampil awal, selebihnya lewat "Lihat selengkapnya" */}
      {topLevel.length > 0 && (
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-heading text-xl font-bold text-gray-900">{copy.heading}</h2>
            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
              {comments.length}
            </span>
          </div>

          <ul className="mt-5 space-y-4">
            {visibleTopLevel.map((comment) => {
              const replies = repliesByParent.get(comment.id) ?? [];
              return (
                <li key={comment.id} className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
                  <div className="flex items-start gap-3.5">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--brand)_0%,var(--brand-purple)_100%)] text-xs font-bold text-white"
                    >
                      {initials(comment.author_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="text-sm font-bold text-gray-900">
                          {comment.author_website ? (
                            <a
                              href={comment.author_website}
                              target="_blank"
                              rel="noopener noreferrer ugc"
                              className="hover:text-brand hover:underline"
                            >
                              {comment.author_name}
                            </a>
                          ) : (
                            comment.author_name
                          )}
                        </div>
                        <time className="text-xs text-gray-400">{formatDate(comment.created_at, locale)}</time>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">{comment.content}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTo(comment);
                          document.getElementById("comment-message")?.focus();
                        }}
                        className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 transition hover:bg-brand/10 hover:text-brand"
                      >
                        <Reply className="h-3.5 w-3.5" />
                        {copy.replyAction}
                      </button>

                      {replies.length > 0 && (
                        <ul className="mt-4 space-y-3 border-l-2 border-brand/25 pl-4">
                          {replies.map((rep) => (
                            <li key={rep.id} className="rounded-xl bg-gray-50 p-3.5">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-xs font-bold text-gray-900">{rep.author_name}</span>
                                <time className="text-[11px] text-gray-400">{formatDate(rep.created_at, locale)}</time>
                              </div>
                              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                                {rep.content}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {hiddenCount > 0 && (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-2xs transition hover:border-brand hover:text-brand"
              >
                {showAll ? (
                  <>
                    <ChevronUp className="h-4 w-4" />
                    {copy.showLess}
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" />
                    {copy.showMore.replace("{count}", String(hiddenCount))}
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Kartu Form Tinggalkan Komentar */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs sm:p-8">
        <h2 id="leave-reply-heading" className="text-gradient-brand w-fit font-heading text-xl font-bold sm:text-2xl">
          {copy.replyTitle}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-gray-500 sm:text-sm">{copy.replySubtitle}</p>

        {replyTo && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/20 bg-brand/5 px-4 py-2.5 text-xs">
            <span className="font-medium text-gray-800">{copy.replyingTo.replace("{name}", replyTo.author_name)}</span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="cursor-pointer font-semibold text-brand hover:underline"
            >
              {copy.cancelReply}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="comment-message" className="block text-xs font-semibold text-gray-700">
              {copy.messageLabel} <span className="text-brand">*</span>
            </label>
            <textarea
              id="comment-message"
              name="comment"
              rows={5}
              required
              maxLength={3000}
              placeholder={copy.messagePlaceholder}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className={`${inputBase} resize-y`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="comment-name" className="block text-xs font-semibold text-gray-700">
                {copy.nameLabel} <span className="text-brand">*</span>
              </label>
              <input
                id="comment-name"
                name="author"
                type="text"
                required
                maxLength={120}
                autoComplete="name"
                placeholder={copy.namePlaceholder}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputBase}
              />
            </div>

            <div>
              <label htmlFor="comment-email" className="block text-xs font-semibold text-gray-700">
                {copy.emailLabel} <span className="text-brand">*</span>
              </label>
              <input
                id="comment-email"
                name="email"
                type="email"
                required
                maxLength={191}
                autoComplete="email"
                placeholder={copy.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputBase}
              />
            </div>
          </div>

          <div>
            <label htmlFor="comment-website" className="block text-xs font-semibold text-gray-700">
              {copy.websiteLabel}
            </label>
            <input
              id="comment-website"
              name="url"
              type="url"
              maxLength={300}
              autoComplete="url"
              placeholder={copy.websitePlaceholder}
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className={inputBase}
            />
          </div>

          {feedback && (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium ${
                status === "success"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border border-red-200 bg-red-50 text-red-700"
              }`}
            >
              <span>{feedback}</span>
              <button
                type="button"
                onClick={() => {
                  setFeedback("");
                  setStatus("idle");
                }}
                aria-label="Tutup notifikasi"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-70 transition hover:bg-black/5 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={status === "submitting"}
              className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--brand)_0%,var(--brand-purple)_100%)] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === "submitting" ? copy.submitting : copy.submit}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
