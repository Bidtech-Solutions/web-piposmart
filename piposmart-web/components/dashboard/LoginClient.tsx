"use client";

import { MotionConfig, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FlaskConical,
  Loader2,
} from "lucide-react";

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

type Bubble = {
  x: number;
  y: number;
  r: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
};

function RightStageBubbles({ containerRef }: { containerRef: React.RefObject<HTMLDivElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = containerRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    let bubbles: Bubble[] = [];
    let t = 0;
    let rafId = 0;
    let lastNow = 0;
    let visible = true;

    const spawn = (initial: boolean): Bubble => ({
      x: Math.random() * w,
      y: initial ? Math.random() * h : h + 18 + Math.random() * 16,
      r: 5 + Math.random() * 11,
      speed: 14 + Math.random() * 18,
      sway: 4 + Math.random() * 8,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.35,
    });

    const resize = () => {
      w = box.clientWidth;
      h = box.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (bubbles.length !== 14) {
        bubbles = Array.from({ length: 14 }, () => spawn(true));
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 1 / 60;
      lastNow = now;
      t += dt;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.y -= b.speed * dt;
        if (b.y < -20) {
          bubbles[i] = spawn(false);
          continue;
        }
        const bx = b.x + Math.sin(t * 0.9 + b.phase) * b.sway;
        ctx.beginPath();
        ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${0.1 * b.alpha})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${0.44 * b.alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (visible) rafId = requestAnimationFrame(tick);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    const onVisibility = () => {
      visible = document.visibilityState === "visible";
      if (visible && !rafId) {
        lastNow = 0;
        rafId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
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
  const rightStageRef = useRef<HTMLDivElement>(null);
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
      <div
        className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#f7f8fa] px-4 py-10 sm:px-8"
        style={{ fontFamily: "var(--font-jakarta), system-ui, sans-serif" }}
      >
        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[940px]"
        >
          {/* Satu Kartu Terpadu Split 50:50 — Kiri Login Putih, Kanan Panggung Mesin Cuci Merah */}
          <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-white shadow-[0_24px_64px_-22px_rgba(15,23,42,0.14)] ring-1 ring-slate-200/75 md:grid-cols-2">
            {/* SETENGAH KIRI: Form Login Putih Bersih */}
            <div className="flex flex-col justify-center bg-white px-7 py-9 sm:px-11 sm:py-11">
              {/* Brand Piposmart PRO (klik untuk kembali ke beranda piposmart.com) */}
              <Link
                href="/"
                aria-label="Piposmart, kembali ke beranda"
                className="mb-5 inline-flex w-fit items-center gap-2 transition hover:opacity-85"
              >
                <Image
                  src="/assets/img-2-red.png"
                  alt="Piposmart"
                  width={28}
                  height={28}
                  priority
                  unoptimized
                  className="h-7 w-7 object-contain"
                />
                <span
                  className="text-[18px] font-extrabold tracking-tight text-slate-900"
                  style={{ fontFamily: "var(--font-baloo), var(--font-jakarta), system-ui, sans-serif" }}
                >
                  Piposmart
                </span>
                <span className="rounded-full bg-brand px-1.5 py-0.5 text-[9.5px] font-extrabold tracking-wider text-white">
                  PRO
                </span>
              </Link>

              <div className="mb-6">
                <h1
                  className="text-[26px] font-extrabold leading-tight tracking-tight text-slate-900"
                  style={{ fontFamily: "var(--font-baloo), var(--font-jakarta), system-ui, sans-serif" }}
                >
                  Selamat Datang Kembali!
                </h1>
                <p className="mt-1 text-[13.5px] text-slate-500">
                  Masuk untuk mengelola bisnis laundry Anda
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
                <div>
                  <label htmlFor="dash-email" className="sr-only">
                    Email
                  </label>
                  <input
                    id="dash-email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="block min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
                  />
                </div>

                <div className="relative">
                  <label htmlFor="dash-password" className="sr-only">
                    Password
                  </label>
                  <input
                    id="dash-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="block min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-11 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pb-1 pt-0.5 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 accent-brand"
                    />
                    <span>Ingatkan saya</span>
                  </label>
                  <Link
                    href="/dashboard/forgot-password"
                    className="font-semibold text-brand transition hover:underline"
                  >
                    Lupa password?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={submitting || demoLoading !== null}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ef2327] to-[#d61116] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_18px_-6px_rgba(214,17,22,0.45)] transition hover:from-[#f63136] hover:to-[#df1419] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Memverifikasi..." : "Masuk"}
                </button>
              </form>

              {/* Pemisah */}
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200/80" />
                <span className="shrink-0 text-xs text-slate-400">Atau lanjutkan dengan</span>
                <div className="h-px flex-1 bg-slate-200/80" />
              </div>

              {/* Google & Apple */}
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

              <div className="mt-6 text-center text-xs text-slate-500">
                Belum punya akun?{" "}
                <Link
                  href="/dashboard/register"
                  className="font-bold text-brand transition hover:underline"
                >
                  Daftar di sini
                </Link>
              </div>
            </div>

            {/* SETENGAH KANAN: Panggung Merah Brand + Mesin Cuci Resmi Piposmart */}
            <div
              ref={rightStageRef}
              className="relative hidden flex-col items-center justify-center overflow-hidden px-9 py-12 text-center md:flex"
              style={{
                background:
                  "radial-gradient(65% 58% at 78% 18%, rgba(255, 138, 138, 0.55), rgba(255, 96, 96, 0) 68%), radial-gradient(50% 45% at 15% 88%, rgba(165, 0, 12, 0.42), rgba(165, 0, 12, 0) 70%), linear-gradient(155deg, #f3272c 0%, #e11419 52%, #c90a10 100%)",
              }}
            >
              <RightStageBubbles containerRef={rightStageRef} />

              <div className="relative z-10 flex flex-col items-center">
                {/* Rakitan Mesin Cuci + Keranjang + Handuk Melayang Lembut */}
                <div className="pipo-float-machine relative flex items-end justify-center">
                  <Image
                    src="/assets/img-3-basket.webp"
                    alt="Keranjang laundry"
                    width={172}
                    height={172}
                    unoptimized
                    className="relative z-20 -mr-6 mb-2 w-[84px] select-none drop-shadow-[0_14px_18px_rgba(110,0,12,0.26)]"
                  />

                  <div className="relative z-10 aspect-[847/900] w-[200px] shrink-0">
                    <div
                      className="absolute rounded-full bg-white"
                      style={{ left: "22%", top: "31.2%", width: "61%", aspectRatio: "1" }}
                      aria-hidden="true"
                    />
                    <Image
                      src="/assets/img-5-machine.webp"
                      alt=""
                      width={180}
                      height={180}
                      priority
                      unoptimized
                      aria-hidden="true"
                      className="pipo-load-spin absolute block select-none"
                      style={{ left: "22%", top: "31.2%", width: "61%" }}
                    />
                    <Image
                      src="/assets/img-6-machine-body.webp"
                      alt="Mesin cuci Piposmart"
                      width={300}
                      height={318}
                      priority
                      unoptimized
                      className="relative z-10 block h-full w-full select-none drop-shadow-[0_20px_28px_rgba(110,0,12,0.32)]"
                    />
                  </div>

                  <Image
                    src="/assets/img-4-folded.webp"
                    alt="Handuk terlipat"
                    width={164}
                    height={164}
                    unoptimized
                    className="relative z-20 -ml-5 mb-2.5 w-[80px] select-none drop-shadow-[0_14px_18px_rgba(110,0,12,0.26)]"
                  />
                </div>

                <p className="mt-7 max-w-[330px] text-[14.5px] font-semibold leading-relaxed text-white">
                  Kelola transaksi, pantau status cucian, dan lihat laporan bisnis laundry Anda dalam satu aplikasi.
                </p>

                {/* Bayangan Elips Lembut di Bawah */}
                <div className="relative mt-4 h-7 w-[220px]" aria-hidden="true">
                  <div
                    className="pipo-float-shadow absolute left-1/2 top-0 h-6 w-[200px] rounded-full blur-md"
                    style={{
                      background:
                        "radial-gradient(50% 50% at 50% 50%, rgba(85, 0, 8, 0.55), rgba(85, 0, 8, 0) 75%)",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Mode Demo di Bawah Kartu (hanya muncul bila demo aktif) */}
          {demoEnabled && (
            <div className="mt-5 flex justify-center text-xs">
              <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200/90 bg-white px-3.5 py-1.5 shadow-xs">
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
      </div>
    </MotionConfig>
  );
}
