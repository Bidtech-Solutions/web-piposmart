"use client";

import { MotionConfig, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FlaskConical,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";

import PlayfulAuthBackdrop from "@/components/dashboard/PlayfulAuthBackdrop";
import SocialAuthButtons from "@/components/dashboard/SocialAuthButtons";

const REMEMBER_EMAIL_KEY = "pipo_remember_email_v1";

function loadRememberedEmail(initialEmail: string): { email: string; remember: boolean } {
  if (initialEmail) return { email: initialEmail, remember: false };
  if (typeof window === "undefined") return { email: "", remember: false };
  try {
    const saved = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (saved) return { email: saved, remember: true };
  } catch {
    // noop
  }
  return { email: "", remember: false };
}

export default function LoginClient({
  nextPath,
  initialEmail = "",
  justRegistered,
  justReset = false,
  demoEnabled = false,
  googleClientId = "",
  appleClientId = "",
  appleRedirectUri = "",
}: {
  nextPath: string;
  initialEmail?: string;
  justRegistered: boolean;
  justReset?: boolean;
  demoEnabled?: boolean;
  googleClientId?: string;
  appleClientId?: string;
  appleRedirectUri?: string;
}) {
  const router = useRouter();
  const [init] = useState(() => loadRememberedEmail(initialEmail));
  const [email, setEmail] = useState(init.email);
  const [rememberMe, setRememberMe] = useState(init.remember);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<"owner" | "kasir" | null>(null);

  async function handleDemoLogin(preset: "owner" | "kasir") {
    if (submitting || demoLoading) return;
    setDemoLoading(preset);
    setError("");
    try {
      const res = await fetch("/dashboard/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (res.ok) {
        router.replace(nextPath || "/dashboard");
        router.refresh();
        return;
      }
      setError(data.message || "Gagal mengaktifkan mode akun demo.");
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setDemoLoading(null);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting || demoLoading) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    try {
      if (rememberMe) {
        window.localStorage.setItem(REMEMBER_EMAIL_KEY, cleanEmail);
      } else {
        window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
    } catch {
      // noop
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/dashboard/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };

      if (res.ok) {
        router.replace(nextPath || "/dashboard");
        router.refresh();
        return;
      }

      setError(data.message || "Email atau kata sandi salah. Periksa kembali kredensial Anda.");
      setPassword("");
    } catch {
      setError("Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <PlayfulAuthBackdrop showRightLaundry>
        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[416px]"
        >
          <div className="rounded-[28px] border border-white/95 bg-white px-6 pb-7 pt-8 shadow-[0_28px_70px_-16px_rgba(110,0,8,0.34)] sm:px-8">
            {/* Mini mesin cuci playful di atas card khusus layar mobile (< lg) */}
            <div className="mb-4 flex justify-center lg:hidden">
              <div className="relative h-14 w-[52px]">
                <div
                  className="absolute rounded-full bg-white"
                  style={{ left: "22%", top: "31.2%", width: "61%", aspectRatio: "1" }}
                  aria-hidden="true"
                />
                <Image
                  src="/assets/img-5-machine.webp"
                  alt=""
                  width={48}
                  height={48}
                  unoptimized
                  aria-hidden="true"
                  className="pipo-load-spin absolute block select-none"
                  style={{ left: "22%", top: "31.2%", width: "61%" }}
                />
                <Image
                  src="/assets/img-6-machine-body.webp"
                  alt="Mesin cuci Piposmart"
                  width={64}
                  height={68}
                  unoptimized
                  className="relative z-10 block h-full w-full select-none drop-shadow-sm"
                />
              </div>
            </div>

            {/* Header Judul & Subjudul */}
            <div className="mb-6 text-center">
              <h1
                className="text-[25px] font-extrabold leading-tight tracking-tight text-slate-900"
                style={{ fontFamily: "var(--font-baloo), var(--font-jakarta), system-ui, sans-serif" }}
              >
                Masuk ke Piposmart Pro
              </h1>
              <p className="mx-auto mt-1.5 max-w-[300px] text-[13px] leading-relaxed text-slate-500">
                Yuk, pantau kasir, omset, dan semua outlet laundry kamu dari satu tempat.
              </p>
            </div>

            {justRegistered && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Pendaftaran berhasil. Silakan masuk dengan email dan kata sandi Anda.</span>
              </div>
            )}

            {justReset && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-3.5">
              {/* Input Email */}
              <div className="relative">
                <label htmlFor="dash-email" className="sr-only">
                  Email
                </label>
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="dash-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="block min-h-[44px] w-full rounded-2xl border border-slate-200/75 bg-[#f8f5f6] py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand/45 focus:bg-white focus:ring-4 focus:ring-brand/10"
                />
              </div>

              {/* Input Kata Sandi */}
              <div className="relative">
                <label htmlFor="dash-password" className="sr-only">
                  Kata Sandi
                </label>
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="dash-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kata sandi"
                  className="block min-h-[44px] w-full rounded-2xl border border-slate-200/75 bg-[#f8f5f6] py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand/45 focus:bg-white focus:ring-4 focus:ring-brand/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Ingat Saya & Lupa Kata Sandi */}
              <div className="flex items-center justify-between gap-2 pb-1 pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-500">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-brand"
                  />
                  <span>Ingat email</span>
                </label>
                <Link
                  href="/dashboard/forgot-password"
                  className="text-xs font-semibold text-slate-600 transition hover:text-brand"
                >
                  Lupa kata sandi?
                </Link>
              </div>

              {/* Tombol Utama Kapsul Merah Khas piposmart.com */}
              <button
                type="submit"
                disabled={submitting || demoLoading !== null}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#f32026] to-[#d20c12] px-4 py-2.5 text-sm font-bold text-white shadow-[0_6px_14px_-4px_rgba(210,12,18,0.38),inset_0_1px_0_rgba(255,255,255,0.28)] transition hover:-translate-y-0.5 hover:from-[#fb3137] hover:to-[#dc1016] active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? "Memverifikasi..." : "Masuk Dashboard"}
              </button>
            </form>

            {/* Pemisah Titik-titik (tanpa kotak bg-white agar tidak memotong bayangan) */}
            <div className="my-5 flex items-center gap-3">
              <div
                className="h-2 flex-1"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, rgba(148, 163, 184, 0.55) 1px, transparent 1px)",
                  backgroundSize: "8px 2px",
                  backgroundRepeat: "repeat-x",
                  backgroundPosition: "center",
                }}
              />
              <span className="shrink-0 text-xs text-slate-400">
                Atau masuk dengan
              </span>
              <div
                className="h-2 flex-1"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, rgba(148, 163, 184, 0.55) 1px, transparent 1px)",
                  backgroundSize: "8px 2px",
                  backgroundRepeat: "repeat-x",
                  backgroundPosition: "center",
                }}
              />
            </div>

            {/* Google & Apple Berdampingan */}
            <SocialAuthButtons
              mode="login"
              layout="row"
              googleClientId={googleClientId}
              appleClientId={appleClientId}
              appleRedirectUri={appleRedirectUri}
              nextPath={nextPath}
              disabled={submitting || demoLoading !== null}
              onError={setError}
            />

            {/* Footer Daftar */}
            <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
              Belum punya akun?{" "}
              <Link
                href="/dashboard/register"
                className="font-bold text-brand transition hover:underline"
              >
                Daftar sekarang
              </Link>
            </div>
          </div>

          {/* Mode Demo di Bawah Card */}
          {demoEnabled && (
            <div className="mt-4 flex justify-center text-xs">
              <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-white/95 px-3.5 py-1.5 shadow-md">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                  <FlaskConical className="h-3.5 w-3.5 text-brand" />
                  Mode Demo:
                </span>
                <button
                  type="button"
                  disabled={submitting || demoLoading !== null}
                  onClick={() => void handleDemoLogin("owner")}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-brand transition hover:bg-brand hover:text-white active:scale-[0.98] disabled:opacity-60"
                >
                  {demoLoading === "owner" && <Loader2 className="h-3 w-3 animate-spin" />}
                  Owner Demo
                </button>
                <button
                  type="button"
                  disabled={submitting || demoLoading !== null}
                  onClick={() => void handleDemoLogin("kasir")}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 transition hover:border-brand/40 hover:text-brand active:scale-[0.98] disabled:opacity-60"
                >
                  {demoLoading === "kasir" && <Loader2 className="h-3 w-3 animate-spin" />}
                  Kasir Demo
                </button>
              </div>
            </div>
          )}
        </motion.main>
      </PlayfulAuthBackdrop>
    </MotionConfig>
  );
}
