"use client";

import { MotionConfig, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FlaskConical,
  Loader2,
} from "lucide-react";

import BrandWordmark from "@/components/dashboard/BrandWordmark";
import SocialAuthButtons from "@/components/dashboard/SocialAuthButtons";
import { markLoginSuccess } from "@/lib/dashboard/login-toast";

const REMEMBER_EMAIL_KEY = "pipo_remember_email_v1";

const noopSubscribe = () => () => {};

function readRememberedEmail(): string {
  try {
    return window.localStorage.getItem(REMEMBER_EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}

const PANEL_ICONS = [
  { src: "/assets/dashboard/login/ikon-penjualan.webp", pos: "left-0 top-[6%]", delay: "0s" },
  { src: "/assets/dashboard/login/ikon-mesin.webp", pos: "right-0 top-[18%]", delay: "-1.4s" },
  { src: "/assets/dashboard/login/ikon-loyalitas.webp", pos: "left-[2%] bottom-[14%]", delay: "-2.8s" },
];

type Bubble = {
  x: number;
  y: number;
  r: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
};

function StageBubbles({ containerRef }: { containerRef: React.RefObject<HTMLDivElement | null> }) {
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
  idleExpired = false,
  demoEnabled = false,
  googleClientId = "",
  appleClientId = "",
  appleRedirectUri = "",
}: {
  nextPath: string;
  initialEmail?: string;
  justRegistered: boolean;
  justReset?: boolean;
  idleExpired?: boolean;
  demoEnabled?: boolean;
  googleClientId?: string;
  appleClientId?: string;
  appleRedirectUri?: string;
}) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  // Email tersimpan hanya ada di browser; server selalu merender kolom kosong.
  const savedEmail = useSyncExternalStore(noopSubscribe, readRememberedEmail, () => "");
  const [typedEmail, setEmail] = useState<string | null>(initialEmail || null);
  const [rememberChoice, setRememberMe] = useState<boolean | null>(initialEmail ? false : null);
  const email = typedEmail ?? savedEmail;
  const rememberMe = rememberChoice ?? savedEmail !== "";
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
        markLoginSuccess();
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
        markLoginSuccess();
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
        className="dash-auth flex min-h-[100dvh] flex-col items-center justify-center bg-gradient-to-b from-[#f6f7f9] to-[#e6e8ee] px-4 py-6 sm:px-8 dark:from-[#0b1120] dark:to-[#0b1120]"
        style={{ fontFamily: "var(--font-jakarta), system-ui, sans-serif" }}
      >
        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[1000px] xl:max-w-[1180px]"
        >
          <div className="grid grid-cols-1 rounded-[32px] bg-white shadow-[0_40px_80px_-32px_rgba(15,23,42,0.28)] md:grid-cols-[1.1fr_1fr] md:gap-4 md:p-5 lg:gap-8 lg:p-6">
            {/* Panel merah: pesan utama dan maskot Pipo (ikon 3D yang sama dengan aplikasi mobile) */}
            <div
              ref={stageRef}
              className="relative hidden min-h-[clamp(560px,calc(100dvh-170px),740px)] flex-col overflow-hidden rounded-[28px] px-8 pt-10 text-center text-white md:flex lg:px-10"
              style={{
                background:
                  "radial-gradient(70% 45% at 85% 100%, rgba(255, 196, 184, 0.75), rgba(255, 150, 140, 0) 75%), linear-gradient(168deg, #a50d1d 0%, #d91218 42%, #f0413f 78%, #ff8379 100%)",
              }}
            >
              <StageBubbles containerRef={stageRef} />

              <div className="relative z-10">
                <p
                  className="mx-auto max-w-[460px] text-balance text-[32px] font-bold leading-[1.14] tracking-tight lg:text-[40px]"
                  style={{ fontFamily: "var(--font-baloo), var(--font-jakarta), system-ui, sans-serif" }}
                >
                  Kelola laundry lebih mudah dalam satu dashboard.
                </p>
                <p className="mx-auto mt-3 max-w-[340px] text-sm font-medium leading-relaxed text-white">
                  Pantau transaksi, status cucian, dan laporan bisnis laundry Anda kapan saja.
                </p>
              </div>

              {/* Maskot di tengah, dikelilingi ikon laporan dari aplikasi mobile */}
              <div className="relative z-10 mx-auto mt-6 w-full max-w-[420px] flex-1 xl:max-w-[480px]" aria-hidden="true">
                <div className="absolute bottom-[-18%] left-1/2 aspect-square h-[105%] -translate-x-1/2 rounded-full bg-white/10" />
                <div className="absolute bottom-[-18%] left-1/2 aspect-square h-[82%] -translate-x-1/2 rounded-full bg-white/10" />
                <Image
                  src="/assets/dashboard/login/pipo-hero.webp"
                  alt=""
                  width={452}
                  height={691}
                  priority
                  unoptimized
                  className="absolute bottom-[-13%] left-1/2 h-[112%] max-h-[410px] w-auto max-w-none lg:max-h-[560px] -translate-x-1/2 select-none drop-shadow-[0_18px_24px_rgba(110,0,12,0.35)]"
                />
                {PANEL_ICONS.map((icon) => (
                  <span
                    key={icon.src}
                    className={`pipo-float-machine absolute flex h-[68px] w-[68px] items-center justify-center rounded-[22px] bg-[#fff] shadow-[0_16px_28px_-10px_rgba(110,0,12,0.5)] lg:h-20 lg:w-20 ${icon.pos}`}
                    style={{ animationDelay: icon.delay }}
                  >
                    <Image
                      src={icon.src}
                      alt=""
                      width={56}
                      height={56}
                      unoptimized
                      className="h-12 w-12 select-none object-contain lg:h-14 lg:w-14"
                    />
                  </span>
                ))}
              </div>
            </div>

            {/* Form login */}
            <div className="flex flex-col justify-center px-6 py-9 sm:px-10 md:px-3 md:py-2 lg:px-10">
              <Link
                href="/"
                aria-label="Piposmart Pro, kembali ke beranda"
                className="mx-auto mb-5 inline-flex w-fit transition hover:opacity-85"
              >
                <BrandWordmark width={225} />
              </Link>

              <div className="mb-6 text-center">
                <h1
                  className="text-[26px] font-bold leading-tight lg:text-[30px] tracking-tight text-slate-900"
                  style={{ fontFamily: "var(--font-baloo), var(--font-jakarta), system-ui, sans-serif" }}
                >
                  Selamat Datang Kembali
                </h1>
                <p className="mt-0.5 text-[13.5px] text-slate-500">Masuk untuk mengelola bisnis laundry Anda</p>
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

              {idleExpired && (
                <div
                  role="status"
                  className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800"
                >
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>Sesi berakhir karena lama tidak aktif. Silakan masuk kembali.</span>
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
                    placeholder="Alamat email"
                    className="block min-h-[52px] w-full rounded-2xl border border-transparent bg-slate-100 px-5 py-3 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-brand/50 focus:bg-white focus:ring-4 focus:ring-brand/10"
                  />
                </div>

                <div className="relative">
                  <label htmlFor="dash-password" className="sr-only">
                    Kata sandi
                  </label>
                  <input
                    id="dash-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Kata sandi"
                    className="block min-h-[52px] w-full rounded-2xl border border-transparent bg-slate-100 py-3 pl-5 pr-12 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-brand/50 focus:bg-white focus:ring-4 focus:ring-brand/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:text-slate-700"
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
                    Lupa kata sandi?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={submitting || demoLoading !== null}
                  className="inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#ef2327] to-[#d61116] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_18px_-6px_rgba(214,17,22,0.45)] transition hover:from-[#f63136] hover:to-[#df1419] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Memverifikasi..." : "Masuk"}
                </button>
              </form>

              {/* Pemisah */}
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200/80" />
                <span className="shrink-0 text-xs text-slate-500">Atau masuk dengan</span>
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
