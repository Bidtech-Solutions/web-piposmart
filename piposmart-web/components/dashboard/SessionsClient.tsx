"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Globe, Info, LogOut, MonitorSmartphone, RefreshCw, ShieldCheck, Smartphone, Trash2 } from "lucide-react";

import { DashboardApiError, dashFetch, formatDateTimeID } from "@/lib/dashboard/client";
import type { SessionDevice } from "@/lib/dashboard/permissions";

export default function SessionsClient() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [unsupported, setUnsupported] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    dashFetch<SessionDevice[]>("auth/sessions")
      .then((data) => {
        if (!alive) return;
        setSessions(Array.isArray(data) ? data : []);
        setUnsupported(false);
        setError("");
      })
      .catch((err) => {
        if (!alive) return;
        if (err instanceof DashboardApiError && err.status === 404) {
          setUnsupported(true);
          setSessions([]);
          setError("");
        } else {
          setUnsupported(false);
          setError(err instanceof Error ? err.message : "Gagal memuat daftar sesi aktif.");
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [nonce]);

  function refresh() {
    setLoading(true);
    setNonce((n) => n + 1);
  }

  async function revokeOne(s: SessionDevice) {
    if (s.is_current) {
      if (!window.confirm("Mencabut sesi saat ini akan mengeluarkan Anda dari dashboard web. Lanjutkan?")) return;
    } else if (!window.confirm(`Cabut sesi "${s.device_name || s.platform}"? Perangkat tersebut akan harus login ulang.`)) {
      return;
    }
    setBusyId(s.id);
    setError("");
    setNotice("");
    try {
      await dashFetch(`auth/sessions/${encodeURIComponent(s.id)}`, { method: "DELETE" });
      if (s.is_current) {
        await fetch("/dashboard/api/auth/logout", { method: "POST" });
        router.replace("/dashboard/login");
        router.refresh();
        return;
      }
      setSessions((prev) => prev.filter((item) => item.id !== s.id));
      setNotice(`Sesi "${s.device_name || s.platform}" berhasil dicabut.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mencabut sesi.");
    } finally {
      setBusyId(null);
    }
  }

  async function revokeAllOthers() {
    if (!window.confirm("Keluarkan semua perangkat lain (APK & browser lain) kecuali perangkat ini?")) return;
    setRevokingAll(true);
    setError("");
    setNotice("");
    try {
      await dashFetch("auth/sessions/revoke-all", {
        method: "POST",
        body: JSON.stringify({ except_current: true }),
      });
      refresh();
      setNotice("Semua sesi di perangkat lain berhasil dikeluarkan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengeluarkan semua perangkat lain.");
    } finally {
      setRevokingAll(false);
    }
  }

  const otherCount = sessions.filter((s) => !s.is_current).length;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="border-l-[3.5px] border-brand pl-3 font-heading text-xl font-bold text-slate-900">
              Perangkat &amp; Sesi Aktif
            </h1>
            <span className="rounded-full bg-[#fdecec] px-2.5 py-0.5 text-[11px] font-bold text-brand">
              {sessions.length} perangkat
            </span>
          </div>
          <p className="mt-1 pl-4 text-xs text-slate-500">
            Satu akun bisa aktif bersamaan di APK Android/iOS dan Dashboard Web. Cabut sesi perangkat yang tidak dikenali kapan saja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Segarkan
          </button>
          {otherCount > 0 && (
            <button
              type="button"
              disabled={revokingAll}
              onClick={() => void revokeAllOthers()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              {revokingAll ? "Memproses..." : `Keluarkan ${otherCount} Perangkat Lain`}
            </button>
          )}
        </div>
      </header>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center text-sm text-slate-500">
          Memuat daftar perangkat...
        </div>
      ) : unsupported ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-5 text-amber-950">
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Info className="h-5 w-5" />
              </span>
              <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">
                  Daftar Perangkat Aktif Belum Aktif di Server API
                </h2>
                <p className="text-xs leading-relaxed text-amber-900/85">
                  Akun Anda tetap aman dan sedang aktif di browser ini. Namun server API yang terhubung belum mengaktifkan fitur manajemen sesi per-perangkat (<code className="rounded bg-amber-100/80 px-1 py-0.5 text-[11px]">/api/v1/auth/sessions</code>), sehingga daftar perangkat lain belum dapat ditampilkan.
                </p>
                <p className="pt-1 text-[11px] text-amber-800/80">
                  Fitur ini akan otomatis aktif segera setelah pembaruan backend API Piposmart dirilis.
                </p>
              </div>
            </div>
          </div>

          <article className="flex items-center justify-between gap-4 rounded-2xl border border-brand/35 bg-[#fff8f8] p-5 shadow-2xs">
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Globe className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-sm font-bold text-slate-900">Browser Web Saat Ini</h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <ShieldCheck className="h-3 w-3" />
                    Sedang Aktif
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Anda dapat keluar dari perangkat ini kapan saja melalui tombol Keluar di sidebar.
                </p>
              </div>
            </div>
          </article>
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center text-sm text-slate-500">
          Belum ada data sesi aktif.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {sessions.map((s) => {
            const isMobile = s.platform === "android" || s.platform === "ios";
            return (
              <article
                key={s.id}
                className={`flex items-start justify-between gap-4 rounded-2xl border p-5 shadow-2xs ${
                  s.is_current ? "border-brand/50 bg-[#fff8f8]" : "border-slate-200/80 bg-white"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isMobile ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"
                    }`}
                  >
                    {isMobile ? (
                      <Smartphone className="h-5 w-5" />
                    ) : s.platform === "web" ? (
                      <Globe className="h-5 w-5" />
                    ) : (
                      <MonitorSmartphone className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-sm font-bold text-slate-900">
                        {s.device_name || (isMobile ? "Aplikasi Mobile" : "Browser Web")}
                      </h2>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                        {s.platform}
                      </span>
                      {s.is_current && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <ShieldCheck className="h-3 w-3" />
                          Perangkat Ini
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 space-y-0.5 text-xs text-slate-500">
                      <div>Login: {formatDateTimeID(s.created_at)}</div>
                      <div>Terakhir aktif: {formatDateTimeID(s.last_seen_at)}</div>
                      <div>Berlaku hingga: {formatDateTimeID(s.expires_at)}</div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busyId === s.id}
                  onClick={() => void revokeOne(s)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {busyId === s.id ? "..." : "Cabut"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
