"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";

import logoMark from "@/assets/images/logo/logo-mark.webp";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [retrySeconds, setRetrySeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (retrySeconds <= 0) return;
    const timer = setTimeout(() => setRetrySeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [retrySeconds]);

  function validateEmail(val: string) {
    const trimmed = val.trim();
    if (!trimmed) return "Alamat email wajib diisi.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return "Format email harus menyertakan @ dan domain (mis. admin@piposmart.com).";
    }
    return "";
  }

  function validatePassword(val: string) {
    if (!val) return "Kata sandi wajib diisi.";
    return "";
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (retrySeconds > 0 || submitting) return;

    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    setEmailError(eErr);
    setPasswordError(pErr);
    setFormError("");
    if (eErr || pErr) return;

    setSubmitting(true);
    try {
      const res = await fetch("/admin/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (res.ok) {
        router.replace("/admin");
        router.refresh();
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { error?: string; retry_after?: number };
      if (res.status === 429) {
        const secs = typeof data.retry_after === "number" && data.retry_after > 0 ? data.retry_after : 60;
        setRetrySeconds(secs);
        setFormError("Terlalu banyak percobaan masuk yang gagal. Demi keamanan akun, silakan tunggu sebentar sebelum mencoba lagi.");
      } else if (res.status === 401) {
        setFormError("Email atau kata sandi salah. Periksa kembali kredensial Anda lalu coba lagi.");
      } else {
        setFormError(data.error ?? "Gagal memproses permintaan masuk. Silakan coba lagi.");
      }
      setPassword("");
    } catch {
      setFormError("Koneksi ke server terputus. Periksa jaringan Anda lalu coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  const formatCountdown = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m > 0 ? `${m} menit ${rem} detik` : `${rem} detik`;
  };

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] px-4 py-10"
      style={{
        backgroundImage: "radial-gradient(#e2e8f0 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      <div className="w-full max-w-[420px]">
        {/* Kartu Login Minimalis & Modern (Minimalism & Swiss Style — WCAG 2.2 AA) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-[0_12px_40px_rgba(15,23,42,0.06)] sm:p-8">
          <div className="flex items-center gap-3">
            <Image
              src={logoMark}
              alt="Logo Piposmart"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 object-contain"
              priority
            />
            <div className="leading-tight">
              <div className="font-heading text-lg font-extrabold tracking-tight text-brand">Piposmart Pro</div>
              <div className="text-xs font-medium text-slate-500">CMS Website</div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-6">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-slate-900">Masuk ke Dashboard</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Gunakan akun admin Anda untuk mengelola artikel, perangkat, dan media.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="font-medium">{formError}</p>
                  {retrySeconds > 0 && (
                    <p className="mt-1 text-xs text-red-700">
                      Coba lagi dalam <strong className="tabular-nums">{formatCountdown(retrySeconds)}</strong>.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-slate-800">
                Email
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError("");
                }}
                onBlur={() => setEmailError(validateEmail(email))}
                placeholder="admin@piposmart.com"
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "admin-email-err" : undefined}
                className={`mt-1.5 block min-h-[44px] w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition duration-200 ${
                  emailError
                    ? "border-red-500 focus-visible:ring-2 focus-visible:ring-red-200"
                    : "border-slate-300 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20"
                }`}
              />
              {emailError && (
                <p id="admin-email-err" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {emailError}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-slate-800">
                Kata sandi
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError("");
                  }}
                  onBlur={() => setPasswordError(validatePassword(password))}
                  placeholder="Masukkan kata sandi"
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? "admin-password-err" : undefined}
                  className={`block min-h-[44px] w-full rounded-xl border bg-white py-2.5 pl-3.5 pr-12 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition duration-200 ${
                    passwordError
                      ? "border-red-500 focus-visible:ring-2 focus-visible:ring-red-200"
                      : "border-slate-300 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition duration-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {passwordError && (
                <p id="admin-password-err" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {passwordError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || retrySeconds > 0}
              className="mt-2 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition duration-200 hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting
                ? "Memverifikasi..."
                : retrySeconds > 0
                  ? `Tunggu ${formatCountdown(retrySeconds)}`
                  : "Masuk"}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>Sesi aman dengan cookie HttpOnly & proteksi brute-force</span>
          </div>
        </div>

        <div className="mt-5 text-center">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-slate-600 transition duration-200 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke situs utama
          </Link>
        </div>
      </div>
    </div>
  );
}
