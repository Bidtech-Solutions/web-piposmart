import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  FileCheck2,
  FilePenLine,
  Image as ImageIcon,
  Mail,
  MessageSquare,
  MoreHorizontal,
  PenLine,
  Plus,
  Printer,
  Star,
  Upload,
} from "lucide-react";

import dashboardHero3d from "@/assets/images/admin/dashboard-hero-3d.webp";
import AdminCalendarWidget from "@/components/admin/AdminCalendarWidget";
import { adminBackendFetch, getAdminSession, hasPermission } from "@/lib/adminAuth";
import { ARTICLE_CATEGORIES, formatDateTime, type AdminMedia, type AdminStats } from "@/lib/adminClient";
import type { Paginated, Post } from "@/lib/api";

export default async function AdminOverviewPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const canArtikel = hasPermission(session.user, "artikel");
  const canPromo = hasPermission(session.user, "promo");
  const canMedia = hasPermission(session.user, "media");
  const canKomentar = hasPermission(session.user, "komentar");
  const canPerangkat = hasPermission(session.user, "perangkat");
  const canPesan = hasPermission(session.user, "pesan");

  const [stats, postsRes, mediaRes] = await Promise.all([
    adminBackendFetch<AdminStats>("/api/v1/admin/stats", session.token),
    canArtikel || canPromo
      ? adminBackendFetch<Paginated<Post>>(
          `/api/v1/admin/posts?page=1&limit=5${!canArtikel && canPromo ? "&type=promo" : canArtikel && !canPromo ? "&type=article" : ""}`,
          session.token,
        )
      : Promise.resolve(null),
    canMedia
      ? adminBackendFetch<Paginated<AdminMedia>>("/api/v1/admin/media?page=1&limit=4", session.token)
      : Promise.resolve(null),
  ]);

  const published = stats?.published_posts ?? 0;
  const draft = stats?.draft_posts ?? 0;
  const commentsCount = stats?.comments_count ?? 0;
  const hiddenComments = stats?.hidden_comments ?? 0;
  const mediaCount = stats?.media_count ?? 0;
  const inquiryCount = stats?.inquiry_count ?? 0;
  const devicesCount = stats?.devices_count ?? 0;

  const recentPosts = postsRes?.data ?? [];
  const recentMedia = (mediaRes?.data ?? []).filter((m) => m.content_type.startsWith("image/")).slice(0, 3);

  const activityTotal = published + draft + commentsCount + inquiryCount;
  const publishedPct = activityTotal > 0 ? Math.round((published / activityTotal) * 100) : 0;
  const donutRadius = 42;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutDash = (publishedPct / 100) * donutCircumference;

  const catMap = new Map<string, number>();
  for (const row of stats?.category_counts ?? []) {
    catMap.set(row.category, row.count);
  }
  const totalPostsCount = published + draft;
  const distributionRows = ARTICLE_CATEGORIES.slice(0, 4).map((cat) => {
    const count = catMap.get(cat) ?? 0;
    const pct = totalPostsCount > 0 ? Math.round((count / totalPostsCount) * 100) : 0;
    return { label: cat, count, pct };
  });

  const kpiCards = [
    canArtikel && {
      label: "Artikel Terbit",
      value: published,
      sub: "Artikel aktif",
      href: "/admin/artikel?status=published",
      iconBg: "bg-emerald-50 text-emerald-600",
      icon: <FileCheck2 className="h-4 w-4" strokeWidth={2} />,
    },
    canArtikel && {
      label: "Artikel Draft",
      value: draft,
      sub: "Belum diterbitkan",
      href: "/admin/artikel?status=draft",
      iconBg: "bg-amber-50 text-amber-600",
      icon: <FilePenLine className="h-4 w-4" strokeWidth={2} />,
    },
    canKomentar && {
      label: "Total Komentar",
      value: commentsCount,
      sub: "Komentar tampil",
      href: "/admin/komentar",
      iconBg: "bg-violet-50 text-violet-600",
      icon: <MessageSquare className="h-4 w-4" strokeWidth={2} />,
    },
    canMedia && {
      label: "Total Media",
      value: mediaCount,
      sub: "File tersimpan",
      href: "/admin/media",
      iconBg: "bg-blue-50 text-blue-600",
      icon: <ImageIcon className="h-4 w-4" strokeWidth={2} />,
    },
    canPesan && {
      label: "Pesan Kemitraan",
      value: inquiryCount,
      sub: "Pesan diterima",
      href: "/admin/pesan",
      iconBg: "bg-red-50 text-brand",
      icon: <Mail className="h-4 w-4" strokeWidth={2} />,
    },
  ].filter(Boolean) as {
    label: string;
    value: number;
    sub: string;
    href: string;
    iconBg: string;
    icon: ReactNode;
  }[];

  const todayIso = new Date().toISOString();

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_295px] xl:items-start">
      {/* Kolom Utama */}
      <div className="min-w-0 space-y-5">
        {/* Welcome Banner dengan Asset 3D Piposmart */}
        <section className="relative overflow-hidden rounded-2xl border border-red-100/80 bg-[linear-gradient(125deg,#fff5f6_0%,#ffe7ea_100%)] p-6">
          <div className="relative z-10 max-w-md md:pr-6">
            <h1 className="font-heading text-xl font-bold text-gray-900 sm:text-2xl">
              Selamat datang, {session.user.name || "Administrator"}
            </h1>
            <p className="mt-1 text-xs text-gray-600 sm:text-sm">
              Kelola konten artikel, promo beranda, media, dan aktivitas website Piposmart sesuai hak akses akun Anda.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {canArtikel && (
                <Link
                  href="/admin/artikel/baru"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                  Tulis Artikel Baru
                </Link>
              )}
              {!canArtikel && canPromo && (
                <Link
                  href="/admin/promo/baru"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                  Buat Promo Baru
                </Link>
              )}
              {canMedia && (
                <Link
                  href="/admin/media"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-2xs transition hover:bg-gray-50"
                >
                  <Upload className="h-3.5 w-3.5" strokeWidth={2} />
                  Upload Media
                </Link>
              )}
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2 right-3 hidden w-60 md:block lg:w-72"
          >
            <Image
              src={dashboardHero3d}
              alt=""
              priority
              sizes="288px"
              className="h-auto w-full object-contain drop-shadow-sm"
            />
          </div>
        </section>

        {/* 5 Kartu KPI */}
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
          {kpiCards.map((c) => (
            <Link
              key={c.label}
              href={c.href}
              className="group rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs transition hover:border-brand/30 hover:shadow-xs"
            >
              <div className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${c.iconBg}`}>
                {c.icon}
              </div>
              <div className="mt-3 text-xs font-medium text-gray-600">{c.label}</div>
              <div className="mt-1 font-heading text-2xl font-bold tabular-nums text-gray-900">{c.value}</div>
              <div className="mt-0.5 text-[11px] text-gray-400">{c.sub}</div>
            </Link>
          ))}
        </div>

        {/* 2 Kartu Analitik */}
        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
            <h2 className="font-heading text-sm font-bold text-gray-900">Ringkasan Aktivitas</h2>
            <div className="mt-4 flex flex-wrap items-center gap-5">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r={donutRadius} fill="none" stroke="#fdecec" strokeWidth="10" />
                  <circle
                    cx="50"
                    cy="50"
                    r={donutRadius}
                    fill="none"
                    stroke="#e51418"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${donutDash} ${donutCircumference}`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-heading text-lg font-bold text-gray-900">{publishedPct}%</span>
                  <span className="text-[10px] text-gray-400">Artikel Terbit</span>
                </div>
              </div>

              <ul className="min-w-[140px] flex-1 space-y-2 text-xs">
                <li className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-gray-600">
                    <span className="h-2 w-2 rounded-full bg-brand" />
                    Artikel Terbit
                  </span>
                  <span className="font-semibold tabular-nums text-gray-900">{published}</span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-gray-600">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    Artikel Draft
                  </span>
                  <span className="font-semibold tabular-nums text-gray-900">{draft}</span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-gray-600">
                    <span className="h-2 w-2 rounded-full bg-violet-500" />
                    Komentar Tampil
                  </span>
                  <span className="font-semibold tabular-nums text-gray-900">{commentsCount}</span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-gray-600">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Daftar Perangkat
                  </span>
                  <span className="font-semibold tabular-nums text-gray-900">{devicesCount}</span>
                </li>
              </ul>
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
            <h2 className="font-heading text-sm font-bold text-gray-900">Distribusi Konten</h2>
            <ul className="mt-4 space-y-3.5 text-xs">
              {distributionRows.map((row) => (
                <li key={row.label} className="grid grid-cols-[120px_minmax(0,1fr)_36px] items-center gap-3">
                  <span className="truncate font-medium text-gray-700" title={row.label}>
                    {row.label}
                  </span>
                  <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-brand transition-all"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="text-right font-semibold tabular-nums text-gray-500">{row.pct}%</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Artikel Terbaru */}
        {(canArtikel || canPromo) && (
        <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-sm font-bold text-gray-900">
              {!canArtikel && canPromo ? "Promo Terbaru" : "Artikel Terbaru"}
            </h2>
            <Link
              href={!canArtikel && canPromo ? "/admin/promo" : "/admin/artikel"}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              Kelola Semua
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </Link>
          </div>

          {recentPosts.length === 0 ? (
            <p className="mt-6 text-center text-xs text-gray-500">
              Belum ada artikel di database. Mulai tulis artikel pertama Anda.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {recentPosts.map((post) => (
                <li
                  key={post.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-[#fafbfc] p-3 transition hover:border-gray-200"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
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
                        href={`/admin/artikel/${post.id}`}
                        className="block truncate text-xs font-bold text-gray-900 hover:text-brand sm:text-sm"
                      >
                        {post.title}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500">
                        <span>{post.category || "Tanpa kategori"}</span>
                        <span>·</span>
                        <span className="uppercase">{post.locale}</span>
                        {post.featured_promo && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#fdecec] px-2 py-0.5 text-[10px] font-semibold text-brand">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            Promo Beranda
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        post.status === "published"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {post.status === "published" ? "Terbit" : "Draft"}
                    </span>
                    <span className="hidden items-center gap-1 text-xs text-gray-400 sm:inline-flex">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDateTime(post.published_at ?? post.updated_at)}
                    </span>
                    <Link
                      href={`/admin/artikel/${post.id}`}
                      aria-label={`Edit ${post.title}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-200/70 hover:text-gray-800"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        )}

        {/* Media Terbaru */}
        {canMedia && (
        <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-sm font-bold text-gray-900">Media Terbaru</h2>
            <Link
              href="/admin/media"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              Buka Galeri
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {recentMedia.map((m) => (
              <Link
                key={m.id}
                href="/admin/media"
                className="group aspect-[16/10] overflow-hidden rounded-xl border border-gray-200 bg-gray-100"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.url}
                  alt={m.file_name}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </Link>
            ))}
            <Link
              href="/admin/media"
              className="flex aspect-[16/10] flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-gray-200 bg-[#fafbfc] text-xs font-medium text-gray-500 transition hover:border-brand hover:text-brand"
            >
              <Plus className="h-5 w-5" />
              <span>Upload Media</span>
            </Link>
          </div>
        </section>
        )}
      </div>

      {/* Kolom Kanan */}
      <aside className="space-y-4">
        <AdminCalendarWidget initialIso={todayIso} />

        {(canArtikel || canKomentar || canPesan) && (
        <section className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
          <h2 className="border-l-[3px] border-brand pl-2.5 font-heading text-sm font-bold text-gray-900">
            Perlu Perhatian
          </h2>
          <div className="mt-3.5 space-y-2">
            {canArtikel && (
              <Link
                href="/admin/artikel?status=draft"
                className="flex items-center justify-between rounded-xl border border-gray-100 bg-[#fafbfc] px-3 py-2.5 text-xs transition hover:border-gray-200"
              >
                <span className="flex items-center gap-2.5 font-medium text-gray-700">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <FilePenLine className="h-3.5 w-3.5" />
                  </span>
                  Artikel Draft
                </span>
                <span className="inline-flex items-center gap-1 font-bold tabular-nums text-gray-900">
                  {draft}
                  <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                </span>
              </Link>
            )}

            {canKomentar && (
              <Link
                href="/admin/komentar"
                className="flex items-center justify-between rounded-xl border border-gray-100 bg-[#fafbfc] px-3 py-2.5 text-xs transition hover:border-gray-200"
              >
                <span className="flex items-center gap-2.5 font-medium text-gray-700">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                    <MessageSquare className="h-3.5 w-3.5" />
                  </span>
                  Komentar Disembunyikan
                </span>
                <span className="inline-flex items-center gap-1 font-bold tabular-nums text-gray-900">
                  {hiddenComments}
                  <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                </span>
              </Link>
            )}

            {canPesan && (
              <Link
                href="/admin/pesan"
                className="flex items-center justify-between rounded-xl border border-gray-100 bg-[#fafbfc] px-3 py-2.5 text-xs transition hover:border-gray-200"
              >
                <span className="flex items-center gap-2.5 font-medium text-gray-700">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-brand">
                    <Mail className="h-3.5 w-3.5" />
                  </span>
                  Pesan Kemitraan
                </span>
                <span className="inline-flex items-center gap-1 font-bold tabular-nums text-gray-900">
                  {inquiryCount}
                  <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                </span>
              </Link>
            )}
          </div>
        </section>
        )}

        <section className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
          <h2 className="border-l-[3px] border-brand pl-2.5 font-heading text-sm font-bold text-gray-900">
            Akses Cepat
          </h2>
          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            {canArtikel && (
              <Link
                href="/admin/artikel/baru"
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-gray-100 bg-[#fafbfc] p-3.5 text-center text-xs font-semibold text-gray-700 transition hover:border-brand/40 hover:bg-[#fff6f6] hover:text-brand"
              >
                <PenLine className="h-4 w-4 text-brand" />
                Tulis Artikel
              </Link>
            )}
            {canPromo && (
              <Link
                href="/admin/promo/baru"
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-gray-100 bg-[#fafbfc] p-3.5 text-center text-xs font-semibold text-gray-700 transition hover:border-brand/40 hover:bg-[#fff6f6] hover:text-brand"
              >
                <Star className="h-4 w-4 text-amber-500" />
                Buat Promo
              </Link>
            )}
            {canPerangkat && (
              <Link
                href="/admin/perangkat"
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-gray-100 bg-[#fafbfc] p-3.5 text-center text-xs font-semibold text-gray-700 transition hover:border-brand/40 hover:bg-[#fff6f6] hover:text-brand"
              >
                <Printer className="h-4 w-4 text-emerald-600" />
                Daftar Perangkat
              </Link>
            )}
            {canMedia && (
              <Link
                href="/admin/media"
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-gray-100 bg-[#fafbfc] p-3.5 text-center text-xs font-semibold text-gray-700 transition hover:border-brand/40 hover:bg-[#fff6f6] hover:text-brand"
              >
                <ImageIcon className="h-4 w-4 text-violet-600" />
                Upload Media
              </Link>
            )}
            {canKomentar && (
              <Link
                href="/admin/komentar"
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-gray-100 bg-[#fafbfc] p-3.5 text-center text-xs font-semibold text-gray-700 transition hover:border-brand/40 hover:bg-[#fff6f6] hover:text-brand"
              >
                <MessageSquare className="h-4 w-4 text-blue-600" />
                Kelola Komentar
              </Link>
            )}
          </div>
        </section>
      </aside>
    </div>
  );
}
