"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";

import logoMark from "@/assets/images/logo/logo-mark.webp";
import SocialAuthButtons from "@/components/dashboard/SocialAuthButtons";
import { dashFetch } from "@/lib/dashboard/client";
import {
  clearSocialPrefill,
  readSocialPrefill,
  type SocialPrefill,
} from "@/lib/dashboard/social-storage";

type LocItem = { id: string; name: string };

const LEAD_SOURCES = [
  "Instagram",
  "Facebook",
  "TikTok",
  "Google Search",
  "Iklan Youtube",
  "Teman/Rekomendasi",
  "Sales / Agen Piposmart Pro",
] as const;

const BUSINESS_LOCATIONS = ["Ruko", "Rumah", "Kios", "Apartemen", "Industrial", "Pabrik"] as const;
const BUSINESS_CAPITALS = [
  "Rp20 juta - Rp50 juta",
  "Rp50 juta - Rp80 juta",
  "Rp100 juta - Rp200 juta",
  "Rp250 juta - Rp500 juta",
  "Di atas Rp500 juta",
] as const;
const EMPLOYEE_COUNTS = ["1 orang", "2 orang", "3 orang", "4 orang", "5 orang", "Lebih dari 5 orang"] as const;
const MACHINE_COUNTS = ["2 unit", "4 unit", "6 unit", "8 unit", "10 unit", "Lebih dari 10 unit"] as const;
const BULAN_OPTIONS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const inputCls =
  "mt-1.5 block min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-slate-100 disabled:text-slate-500";

function normalizeLocList(raw: unknown): LocItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const rec = item as Record<string, unknown>;
      return {
        id: String(rec.id ?? rec.code ?? ""),
        name: String(rec.name ?? rec.nama ?? ""),
      };
    })
    .filter((i) => i.id && i.name);
}

/**
 * 5 Step Registrasi persis RegisterMasterScreen aplikasi mobile:
 *  0 = Nomor WhatsApp Owner (StepPhone)
 *  1 = Verifikasi Email OTP 4 digit (StepEmailVerification; dilewati bila Google verified)
 *  2 = Data Akun Owner + Lead Source (StepAccount)
 *  3 = Data Outlet Lengkap (StepOutlet)
 *  4 = Buat Kata Sandi + S&K + Finalisasi (StepPassword)
 *  5 = Sukses (RegistrationSuccessScreen)
 */
type RegisterStep = 0 | 1 | 2 | 3 | 4 | 5;

export default function RegisterClient({
  initialSocial,
  googleClientId = "",
  appleClientId = "",
  appleRedirectUri = "",
}: {
  initialSocial?: "google" | "apple";
  googleClientId?: string;
  appleClientId?: string;
  appleRedirectUri?: string;
}) {
  const router = useRouter();
  const [socialState, setSocialState] = useState<SocialPrefill | null>(() => {
    if (typeof window === "undefined" || !initialSocial) return null;
    const saved = readSocialPrefill();
    return saved && saved.provider === initialSocial ? saved : null;
  });

  const [step, setStep] = useState<RegisterStep>(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // Step 0: Nomor WhatsApp
  const [phone, setPhone] = useState("");
  const [phoneToken, setPhoneToken] = useState("");

  // Step 1: Verifikasi Email OTP
  const [email, setEmail] = useState(() => socialState?.email ?? "");
  const [otpSentTo, setOtpSentTo] = useState("");
  const [otpSentVia, setOtpSentVia] = useState<"email" | "whatsapp">("email");
  const [otpCode, setOtpCode] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  // Step 2: Data Akun Owner
  const [username, setUsername] = useState(() => socialState?.name ?? "");
  const [leadSource, setLeadSource] = useState<string>("");

  // Step 3: Data Outlet
  const [namaOutlet, setNamaOutlet] = useState("");
  const [outletPhone, setOutletPhone] = useState("");
  const [alamat, setAlamat] = useState("");
  const [provinsiId, setProvinsiId] = useState("");
  const [provinsiName, setProvinsiName] = useState("");
  const [kotaId, setKotaId] = useState("");
  const [kotaName, setKotaName] = useState("");
  const [kecamatanName, setKecamatanName] = useState("");
  const [tipeLokasi, setTipeLokasi] = useState<string>(BUSINESS_LOCATIONS[0]);
  const [modalUsaha, setModalUsaha] = useState<string>(BUSINESS_CAPITALS[0]);
  const [jumlahKaryawan, setJumlahKaryawan] = useState<string>(EMPLOYEE_COUNTS[0]);
  const [jumlahMesin, setJumlahMesin] = useState<string>(MACHINE_COUNTS[0]);
  const [startMonth, setStartMonth] = useState<string>("");
  const [startYear, setStartYear] = useState<string>("");
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [tiktok, setTiktok] = useState("");

  // Step 4: Kata Sandi & S&K
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const [provinces, setProvinces] = useState<LocItem[]>([]);
  const [cities, setCities] = useState<LocItem[]>([]);
  const [districts, setDistricts] = useState<LocItem[]>([]);

  const hasVerifiedGoogleEmail =
    socialState?.provider === "google" &&
    socialState.emailVerified &&
    Boolean(socialState.registrationToken);

  const isSocialLogin = socialState !== null;

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (step !== 3 || provinces.length > 0) return;
    dashFetch<unknown>("location/provinces")
      .then((d) => setProvinces(normalizeLocList(d)))
      .catch(() => {});
  }, [step, provinces.length]);

  useEffect(() => {
    if (!provinsiId) return;
    let alive = true;
    dashFetch<unknown>(`location/cities?province_id=${encodeURIComponent(provinsiId)}`)
      .then((d) => alive && setCities(normalizeLocList(d)))
      .catch(() => alive && setCities([]));
    return () => {
      alive = false;
    };
  }, [provinsiId]);

  useEffect(() => {
    if (!kotaId) return;
    let alive = true;
    dashFetch<unknown>(`location/districts?city_id=${encodeURIComponent(kotaId)}`)
      .then((d) => alive && setDistricts(normalizeLocList(d)))
      .catch(() => alive && setDistricts([]));
    return () => {
      alive = false;
    };
  }, [kotaId]);

  function handleSocialPrefillSelected(prefill: SocialPrefill) {
    setSocialState(prefill);
    if (prefill.email) setEmail(prefill.email);
    if (prefill.name) setUsername(prefill.name);
    setError("");
    setInfo(
      prefill.provider === "google"
        ? `Terhubung dengan Google (${prefill.email}). Masukkan nomor WhatsApp aktif Anda untuk melanjutkan.`
        : "Terhubung dengan Apple ID. Masukkan nomor WhatsApp aktif Anda untuk melanjutkan.",
    );
  }

  // --- STEP 0: Validasi Nomor WhatsApp Owner ---
  async function handleStepPhone(e: FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (!digits) {
      setError("Nomor WhatsApp wajib diisi.");
      return;
    }
    if (digits.length < 9 || digits.length > 15) {
      setError("Nomor WhatsApp tidak valid (minimal 9 digit).");
      return;
    }
    if (!digits.startsWith("08") && !digits.startsWith("62") && !digits.startsWith("8")) {
      setError("Gunakan format nomor Indonesia yang benar (contoh: 0812...).");
      return;
    }

    setBusy(true);
    setError("");
    setInfo("");
    try {
      const otpRes = await dashFetch<{ verification_token?: string; normalized_phone?: string }>(
        "auth/register/send-otp",
        {
          method: "POST",
          body: JSON.stringify({ usr_nohp: digits }),
        },
      );
      const token = otpRes?.verification_token ?? "";
      const normPhone = otpRes?.normalized_phone ?? digits;
      if (!token) {
        setError("Hasil pengecekan WhatsApp belum tersedia. Coba beberapa saat lagi.");
        return;
      }
      setPhone(normPhone);
      if (!outletPhone) setOutletPhone(normPhone);
      setPhoneToken(token);
      setOtpToken("");
      // Persis RegisterMasterScreen: Google dengan email terverifikasi melompati Step 1!
      setStep(hasVerifiedGoogleEmail ? 2 : 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nomor WhatsApp tidak dapat divalidasi.");
    } finally {
      setBusy(false);
    }
  }

  // --- STEP 1: Kirim & Verifikasi Email OTP (4 digit, dukung fallback WA) ---
  async function sendEmailOtp(channel: "email" | "whatsapp") {
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Masukkan alamat email yang valid terlebih dahulu.");
      return;
    }
    if (channel === "whatsapp" && !phoneToken) {
      setError("Nomor WhatsApp belum diverifikasi.");
      return;
    }
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await dashFetch("auth/register/send-email-otp", {
        method: "POST",
        body: JSON.stringify({
          email: cleanEmail,
          channel,
          ...(channel === "whatsapp" ? { phone_verification_token: phoneToken } : {}),
        }),
      });
      setOtpSentTo(cleanEmail);
      setOtpSentVia(channel);
      setResendCooldown(60);
      setInfo(
        channel === "whatsapp"
          ? `Kode verifikasi 4 digit telah dikirim ke WhatsApp ${phone}.`
          : `Kode verifikasi 4 digit telah dikirim ke ${cleanEmail}. Periksa kotak masuk atau folder spam.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim kode verifikasi.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyEmailOtp(e: FormEvent) {
    e.preventDefault();
    const targetEmail = (otpSentTo || email).trim();
    if (!otpSentTo) {
      await sendEmailOtp("email");
      return;
    }
    if (otpCode.trim().length !== 4) {
      setError("Masukkan 4 digit kode verifikasi.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/dashboard/api/auth/register/verify-email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, otp_code: otpCode.trim() }),
      });
      const raw = (await res.json().catch(() => ({}))) as {
        message?: string;
        verification_token?: string;
        data?: { verification_token?: string };
      };
      if (!res.ok) {
        setError(raw.message || "Kode verifikasi tidak valid atau kedaluwarsa.");
        return;
      }
      const token = raw.verification_token ?? raw.data?.verification_token ?? "";
      if (!token) {
        setError("Sesi verifikasi belum tersedia. Coba kirim ulang kode.");
        return;
      }
      setEmail(targetEmail);
      setOtpToken(token);
      setInfo("");
      setStep(2);
    } catch {
      setError("Gagal menghubungi server untuk memverifikasi kode.");
    } finally {
      setBusy(false);
    }
  }

  // --- STEP 2: Data Akun Owner + Lead Source ---
  async function handleStepAccount(e: FormEvent) {
    e.preventDefault();
    if (username.trim().length < 3) {
      setError("Nama lengkap minimal 3 karakter.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    if (!leadSource) {
      setError("Pilih sumber informasi tahu Piposmart Pro dari mana.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await dashFetch("auth/register/validate-account", {
        method: "POST",
        body: JSON.stringify({
          username: username.trim(),
          email: email.trim(),
          nomor_hp: phone.trim(),
          lead_source: leadSource,
        }),
      });
      if (!outletPhone) setOutletPhone(phone.trim());
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Data akun tidak valid atau sudah terdaftar.");
    } finally {
      setBusy(false);
    }
  }

  // --- STEP 3: Data Outlet Lengkap ---
  async function handleStepOutlet(e: FormEvent) {
    e.preventDefault();
    if (!namaOutlet.trim() || !alamat.trim() || !provinsiName || !kotaName) {
      setError("Nama outlet, provinsi, kota/kabupaten, dan alamat lengkap wajib diisi.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await dashFetch("auth/register/validate-outlet", {
        method: "POST",
        body: JSON.stringify({
          nama_outlet: namaOutlet.trim(),
          nomor_hp: (outletPhone || phone).trim(),
          provinsi: provinsiName,
          kota: kotaName,
          kecamatan: kecamatanName || "-",
          alamat: alamat.trim(),
        }),
      });
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Data outlet belum valid.");
    } finally {
      setBusy(false);
    }
  }

  // --- STEP 4: Buat Kata Sandi & Final Register ---
  const hasMinLen = password.length >= 6;
  const hasAlphaNum = /(?=.*[a-zA-Z])(?=.*\d)/.test(password);

  async function handleFinalSubmit(e: FormEvent) {
    e.preventDefault();
    if (!agreed) {
      setError("Anda harus menyetujui Syarat & Ketentuan serta Kebijakan Privasi.");
      return;
    }
    if (!hasMinLen || !hasAlphaNum) {
      setError("Kata sandi minimal 6 karakter dan harus mengandung huruf serta angka.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    const tanggalBerjalan =
      startYear && startMonth ? `${startYear}-${String(startMonth).padStart(2, "0")}-01` : null;

    setBusy(true);
    setError("");
    try {
      await dashFetch("auth/register/final", {
        method: "POST",
        body: JSON.stringify({
          username: username.trim(),
          email: email.trim(),
          nomor_hp: phone.trim(),
          password,
          confirmPassword,
          google_id: socialState?.provider === "google" ? socialState.googleId : null,
          google_registration_token:
            socialState?.provider === "google" ? socialState.registrationToken : null,
          apple_id: socialState?.provider === "apple" ? socialState.appleId : null,
          apple_registration_token:
            socialState?.provider === "apple" ? socialState.registrationToken : null,
          otp_verification_token: otpToken || null,
          phone_verification_token: phoneToken || null,
          lead_source: leadSource || null,
          outlet: {
            nama_outlet: namaOutlet.trim(),
            nomor_hp: (outletPhone || phone).trim(),
            provinsi: provinsiName,
            kota: kotaName,
            kecamatan: kecamatanName || "-",
            alamat: alamat.trim(),
            tipe_lokasi_usaha: tipeLokasi,
            modal_usaha: modalUsaha,
            jumlah_karyawan: jumlahKaryawan,
            jumlah_mesin: jumlahMesin,
            instagram: instagram.trim(),
            facebook: facebook.trim(),
            tiktok: tiktok.trim(),
            tanggal_berjalan: tanggalBerjalan,
          },
        }),
      });
      clearSocialPrefill();
      setStep(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pendaftaran gagal diproses. Periksa kembali isian Anda.");
    } finally {
      setBusy(false);
    }
  }

  // Status 3-pill stepper (persis RegisterMasterScreen mobile)
  const pillIndex = step <= 1 ? 1 : step <= 3 ? 2 : 3;
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 25 }, (_, i) => String(currentYear - i));

  return (
    <div
      className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#f6f7fb] px-4 py-8"
      style={{
        backgroundImage: "radial-gradient(#e2e8f0 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      <div className="w-full max-w-[540px]">
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_14px_40px_rgba(15,23,42,0.07)]">
          {/* Header merah brand persis mobile RegisterMasterScreen */}
          <div className="bg-[linear-gradient(135deg,#c71c20_0%,#e12529_100%)] px-6 py-5 text-white sm:px-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1.5 shadow-xs">
                  <Image src={logoMark} alt="Logo Piposmart" width={28} height={28} className="h-full w-full object-contain" priority />
                </div>
                <div className="leading-tight">
                  <div className="font-heading text-base font-extrabold tracking-tight">Piposmart Pro</div>
                  <div className="text-[11px] text-white/80">Pendaftaran Owner Baru</div>
                </div>
              </div>
              {step < 5 && (
                <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">
                  Tahap {pillIndex} / 3
                </span>
              )}
            </div>

            {step < 5 && (
              <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-full bg-white/15 p-1">
                {[
                  { n: 1, label: "Verifikasi" },
                  { n: 2, label: "Data Anda" },
                  { n: 3, label: "Keamanan" },
                ].map((item) => {
                  const active = pillIndex === item.n;
                  const done = pillIndex > item.n;
                  return (
                    <div
                      key={item.n}
                      className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition ${
                        active
                          ? "bg-white text-slate-900 shadow-2xs"
                          : done
                            ? "text-white"
                            : "text-white/75"
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-extrabold ${
                          active
                            ? "bg-brand text-white"
                            : done
                              ? "bg-emerald-400 text-slate-900"
                              : "bg-white/25 text-white"
                        }`}
                      >
                        {done ? <Check className="h-2.5 w-2.5" /> : item.n}
                      </span>
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Body Form */}
          <div className="p-6 sm:p-8">
            {socialState && step < 5 && (
              <div className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900">
                <span>
                  Mendaftar dengan <strong>{socialState.provider === "google" ? "Google" : "Apple"}</strong>
                  {socialState.email ? ` (${socialState.email})` : ""}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearSocialPrefill();
                    setSocialState(null);
                  }}
                  className="cursor-pointer font-semibold text-blue-700 hover:underline"
                >
                  Ganti
                </button>
              </div>
            )}

            {error && (
              <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>{error}</span>
              </div>
            )}

            {info && !error && step < 5 && (
              <div role="status" className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{info}</span>
              </div>
            )}

            {/* STEP 0: Nomor WhatsApp Owner */}
            {step === 0 && (
              <form onSubmit={(e) => void handleStepPhone(e)} className="space-y-4">
                <div>
                  <h1 className="font-heading text-lg font-bold text-slate-900">Nomor WhatsApp Owner</h1>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Kami memeriksa apakah nomor WhatsApp Anda aktif sebelum melanjutkan ke{" "}
                    {hasVerifiedGoogleEmail ? "pengisian data akun" : "verifikasi email"}.
                  </p>
                </div>

                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-800">
                    Nomor WhatsApp Aktif *
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={15}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                    placeholder="Contoh: 081234567890"
                    className={inputCls}
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Nomor ini digunakan sebagai identitas utama akun owner Anda.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-dark active:scale-[0.98] disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {busy ? "Memeriksa WhatsApp..." : "Lanjutkan"}
                </button>

                {!isSocialLogin && (
                  <>
                    <div className="my-4 flex items-center gap-3">
                      <div className="h-px flex-1 bg-slate-200" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        atau daftar lebih cepat
                      </span>
                      <div className="h-px flex-1 bg-slate-200" />
                    </div>
                    <SocialAuthButtons
                      mode="register"
                      googleClientId={googleClientId}
                      appleClientId={appleClientId}
                      appleRedirectUri={appleRedirectUri}
                      disabled={busy}
                      onError={setError}
                      onSocialRegister={handleSocialPrefillSelected}
                    />
                  </>
                )}
              </form>
            )}

            {/* STEP 1: Verifikasi Email OTP (4 Digit) */}
            {step === 1 && (
              <form onSubmit={(e) => void handleVerifyEmailOtp(e)} className="space-y-4">
                <div>
                  <h1 className="font-heading text-lg font-bold text-slate-900">Verifikasi Alamat Email</h1>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Masukkan email aktif Anda, lalu masukkan 4 digit kode verifikasi yang kami kirim.
                  </p>
                </div>

                <div>
                  <label htmlFor="reg-email-verify" className="block text-xs font-semibold text-slate-800">
                    Alamat Email *
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="reg-email-verify"
                      type="email"
                      required
                      disabled={Boolean(otpSentTo)}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@laundryanda.com"
                      className="block min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-slate-100"
                    />
                    {otpSentTo ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSentTo("");
                          setOtpCode("");
                          setInfo("");
                        }}
                        className="cursor-pointer rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Ubah
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void sendEmailOtp("email")}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Kirim Kode
                      </button>
                    )}
                  </div>
                </div>

                {otpSentTo && (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <div>
                      <label htmlFor="reg-otp-code" className="block text-xs font-semibold text-slate-800">
                        Kode Verifikasi 4 Digit (dikirim via {otpSentVia === "whatsapp" ? "WhatsApp" : "Email"})
                      </label>
                      <input
                        id="reg-otp-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                        placeholder="••••"
                        className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-center font-mono text-2xl font-bold tracking-[0.6em] text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        disabled={busy || resendCooldown > 0}
                        onClick={() => void sendEmailOtp("email")}
                        className="cursor-pointer font-semibold text-brand hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
                      >
                        {resendCooldown > 0 ? `Kirim ulang dalam ${resendCooldown}d` : "Kirim ulang via Email"}
                      </button>
                      <button
                        type="button"
                        disabled={busy || resendCooldown > 0}
                        onClick={() => void sendEmailOtp("whatsapp")}
                        className="inline-flex cursor-pointer items-center gap-1 font-semibold text-emerald-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Kirim kode lewat WhatsApp
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setStep(0);
                    }}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    {otpSentTo ? "Verifikasi & Lanjutkan" : "Kirim Kode Verifikasi"}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: Data Akun Owner */}
            {step === 2 && (
              <form onSubmit={(e) => void handleStepAccount(e)} className="space-y-4">
                <div>
                  <h1 className="font-heading text-lg font-bold text-slate-900">Lengkapi Data Diri</h1>
                  <p className="mt-1 text-xs text-slate-500">
                    Gunakan data asli untuk memudahkan koordinasi akun dan dukungan teknis.
                  </p>
                </div>

                <div>
                  <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-800">
                    Nama Lengkap Owner *
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className={inputCls}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-email-acc" className="block text-xs font-semibold text-slate-800">
                      Email Terverifikasi *
                    </label>
                    <input
                      id="reg-email-acc"
                      type="email"
                      required
                      disabled={Boolean(otpToken) || hasVerifiedGoogleEmail}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@laundry.com"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-phone-acc" className="block text-xs font-semibold text-slate-800">
                      Nomor WhatsApp *
                    </label>
                    <input
                      id="reg-phone-acc"
                      type="tel"
                      disabled
                      value={phone}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-lead" className="block text-xs font-semibold text-slate-800">
                    Tahu Piposmart Pro dari mana? *
                  </label>
                  <select
                    id="reg-lead"
                    required
                    value={leadSource}
                    onChange={(e) => setLeadSource(e.target.value)}
                    className={inputCls}
                  >
                    <option value="">-- Pilih Sumber Informasi --</option>
                    {LEAD_SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setStep(hasVerifiedGoogleEmail ? 0 : 1);
                    }}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Lanjut ke Data Outlet
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Data Outlet Lengkap */}
            {step === 3 && (
              <form onSubmit={(e) => void handleStepOutlet(e)} className="space-y-3.5">
                <div>
                  <h1 className="font-heading text-lg font-bold text-slate-900">Data Outlet Laundry Anda</h1>
                  <p className="mt-1 text-xs text-slate-500">
                    Outlet pertama Anda langsung aktif di APK mobile dan Dashboard Web setelah selesai.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-outlet" className="block text-xs font-semibold text-slate-800">
                      Nama Outlet *
                    </label>
                    <input
                      id="reg-outlet"
                      type="text"
                      required
                      value={namaOutlet}
                      onChange={(e) => setNamaOutlet(e.target.value)}
                      placeholder="Contoh: Bersih Kilat Laundry"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-outlet-hp" className="block text-xs font-semibold text-slate-800">
                      No. HP / WA Outlet *
                    </label>
                    <input
                      id="reg-outlet-hp"
                      type="tel"
                      required
                      value={outletPhone}
                      onChange={(e) => setOutletPhone(e.target.value.replace(/\D/g, ""))}
                      placeholder="081234567890"
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="reg-prov" className="block text-xs font-semibold text-slate-800">
                      Provinsi *
                    </label>
                    <select
                      id="reg-prov"
                      required
                      value={provinsiId}
                      onChange={(e) => {
                        const val = e.target.value;
                        const found = provinces.find((p) => p.id === val);
                        setProvinsiId(val);
                        setProvinsiName(found?.name ?? "");
                        setKotaId("");
                        setKotaName("");
                        setKecamatanName("");
                        setCities([]);
                        setDistricts([]);
                      }}
                      className={inputCls}
                    >
                      <option value="">-- Provinsi --</option>
                      {provinces.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="reg-city" className="block text-xs font-semibold text-slate-800">
                      Kota / Kab *
                    </label>
                    <select
                      id="reg-city"
                      required
                      disabled={!provinsiId}
                      value={kotaId}
                      onChange={(e) => {
                        const val = e.target.value;
                        const found = cities.find((c) => c.id === val);
                        setKotaId(val);
                        setKotaName(found?.name ?? "");
                        setKecamatanName("");
                        setDistricts([]);
                      }}
                      className={inputCls}
                    >
                      <option value="">-- Kota --</option>
                      {cities.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="reg-dist" className="block text-xs font-semibold text-slate-800">
                      Kecamatan
                    </label>
                    <select
                      id="reg-dist"
                      disabled={!kotaId}
                      value={kecamatanName}
                      onChange={(e) => setKecamatanName(e.target.value)}
                      className={inputCls}
                    >
                      <option value="">-- Kecamatan --</option>
                      {districts.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-addr" className="block text-xs font-semibold text-slate-800">
                    Alamat Lengkap Outlet *
                  </label>
                  <textarea
                    id="reg-addr"
                    rows={2}
                    required
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    placeholder="Nama jalan, nomor ruko, patokan..."
                    className={`${inputCls} min-h-[68px]`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-loc-type" className="block text-xs font-semibold text-slate-800">
                      Tipe Lokasi
                    </label>
                    <select id="reg-loc-type" value={tipeLokasi} onChange={(e) => setTipeLokasi(e.target.value)} className={inputCls}>
                      {BUSINESS_LOCATIONS.map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reg-capital" className="block text-xs font-semibold text-slate-800">
                      Estimasi Modal Usaha
                    </label>
                    <select id="reg-capital" value={modalUsaha} onChange={(e) => setModalUsaha(e.target.value)} className={inputCls}>
                      {BUSINESS_CAPITALS.map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reg-emp" className="block text-xs font-semibold text-slate-800">
                      Jumlah Karyawan
                    </label>
                    <select id="reg-emp" value={jumlahKaryawan} onChange={(e) => setJumlahKaryawan(e.target.value)} className={inputCls}>
                      {EMPLOYEE_COUNTS.map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reg-mach" className="block text-xs font-semibold text-slate-800">
                      Jumlah Mesin
                    </label>
                    <select id="reg-mach" value={jumlahMesin} onChange={(e) => setJumlahMesin(e.target.value)} className={inputCls}>
                      {MACHINE_COUNTS.map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-start-month" className="block text-xs font-semibold text-slate-800">
                      Mulai Usaha (Bulan)
                    </label>
                    <select id="reg-start-month" value={startMonth} onChange={(e) => setStartMonth(e.target.value)} className={inputCls}>
                      <option value="">-- Opsional --</option>
                      {BULAN_OPTIONS.map((b, idx) => (
                        <option key={b} value={String(idx + 1)}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reg-start-year" className="block text-xs font-semibold text-slate-800">
                      Mulai Usaha (Tahun)
                    </label>
                    <select id="reg-start-year" value={startYear} onChange={(e) => setStartYear(e.target.value)} className={inputCls}>
                      <option value="">-- Opsional --</option>
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <details className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                  <summary className="cursor-pointer font-semibold text-slate-700">
                    Media Sosial Outlet (Opsional)
                  </summary>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <input
                      type="text"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder="@instagram"
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={facebook}
                      onChange={(e) => setFacebook(e.target.value)}
                      placeholder="Facebook"
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={tiktok}
                      onChange={(e) => setTiktok(e.target.value)}
                      placeholder="@tiktok"
                      className={inputCls}
                    />
                  </div>
                </details>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setStep(2);
                    }}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Lanjut ke Keamanan
                  </button>
                </div>
              </form>
            )}

            {/* STEP 4: Buat Kata Sandi & Finalisasi */}
            {step === 4 && (
              <form onSubmit={(e) => void handleFinalSubmit(e)} className="space-y-4">
                <div>
                  <h1 className="font-heading text-lg font-bold text-slate-900">Buat Kata Sandi</h1>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {isSocialLogin
                      ? "Demi keamanan tambahan, buat kata sandi untuk akun Piposmart Pro Anda."
                      : "Buat kata sandi yang kuat agar akun dan data keuangan outlet Anda selalu aman."}
                  </p>
                </div>

                <div>
                  <label htmlFor="reg-pwd" className="block text-xs font-semibold text-slate-800">
                    Kata Sandi *
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="reg-pwd"
                      type={showPwd ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter (huruf & angka)"
                      className="block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-11 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                      className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center text-slate-500"
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs">
                  <div className={`flex items-center gap-1.5 ${hasMinLen ? "font-semibold text-emerald-700" : "text-slate-500"}`}>
                    <CheckCircle2 className={`h-3.5 w-3.5 ${hasMinLen ? "text-emerald-600" : "text-slate-300"}`} />
                    Minimal 6 karakter
                  </div>
                  <div className={`flex items-center gap-1.5 ${hasAlphaNum ? "font-semibold text-emerald-700" : "text-slate-500"}`}>
                    <CheckCircle2 className={`h-3.5 w-3.5 ${hasAlphaNum ? "text-emerald-600" : "text-slate-300"}`} />
                    Huruf &amp; angka
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-pwd2" className="block text-xs font-semibold text-slate-800">
                    Konfirmasi Kata Sandi *
                  </label>
                  <input
                    id="reg-pwd2"
                    type={showPwd ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className={inputCls}
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-600">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-brand"
                  />
                  <span>
                    Saya menyetujui{" "}
                    <Link href="/syarat-ketentuan" target="_blank" className="font-semibold text-brand hover:underline">
                      Syarat &amp; Ketentuan
                    </Link>{" "}
                    serta{" "}
                    <Link href="/kebijakan-privasi" target="_blank" className="font-semibold text-brand hover:underline">
                      Kebijakan Privasi
                    </Link>{" "}
                    Piposmart Pro.
                  </span>
                </label>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setStep(3);
                    }}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    {busy ? "Mendaftarkan Akun..." : "Selesaikan Pendaftaran"}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 5: Layar Sukses Registrasi (persis RegistrationSuccessScreen mobile) */}
            {step === 5 && (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-8 w-8" />
                </div>
                <h1 className="mt-4 font-heading text-xl font-bold text-slate-900">
                  Pendaftaran Akun Berhasil
                </h1>
                <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-slate-600">
                  Akun owner dan outlet <strong>{namaOutlet}</strong> Anda sudah aktif. Anda dapat langsung masuk ke Dashboard Web maupun aplikasi mobile Piposmart Pro.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    router.replace(`/dashboard/login?registered=1&email=${encodeURIComponent(email.trim())}`)
                  }
                  className="mt-6 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-dark"
                >
                  Masuk ke Dashboard Sekarang
                </button>
              </div>
            )}

            {step < 5 && (
              <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
                Sudah punya akun?{" "}
                <Link href="/dashboard/login" className="font-semibold text-brand hover:underline">
                  Masuk di sini
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 text-center">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-brand">
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke piposmart.com
          </Link>
        </div>
      </div>
    </div>
  );
}
