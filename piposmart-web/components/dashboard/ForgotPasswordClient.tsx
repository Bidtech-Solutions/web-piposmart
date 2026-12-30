"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Mail, MessageCircle } from "lucide-react";

import logoMark from "@/assets/images/logo/logo-mark.webp";
import { dashFetch } from "@/lib/dashboard/client";

export default function ForgotPasswordClient() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [identifier, setIdentifier] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleLookupAndSend(e: FormEvent) {
    e.preventDefault();
    const val = identifier.trim();
    if (!val) {
      setError("Masukkan email atau nomor WhatsApp akun Anda.");
      return;
    }
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const lookup = await dashFetch<{ email?: string; phone?: string; usr_nohp?: string; usr_email?: string }>(
        "auth/forgot-password/lookup-account",
        {
          method: "POST",
          body: JSON.stringify({ identifier: val, email: val.includes("@") ? val : undefined, usr_nohp: !val.includes("@") ? val : undefined }),
        },
      );
      const foundPhone = String(lookup?.phone ?? lookup?.usr_nohp ?? (!val.includes("@") ? val : ""));
      const foundEmail = String(lookup?.email ?? lookup?.usr_email ?? (val.includes("@") ? val : ""));
      setPhone(foundPhone);
      setEmail(foundEmail);

      await dashFetch("auth/forgot-password/send-otp", {
        method: "POST",
        body: JSON.stringify({
          usr_nohp: foundPhone || undefined,
          email: foundEmail || undefined,
          channel,
        }),
      });
      setInfo(
        channel === "whatsapp"
          ? "Kode OTP 4 digit telah dikirim ke WhatsApp Anda."
          : "Kode OTP 4 digit telah dikirim ke email Anda.",
      );
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Akun tidak ditemukan atau gagal mengirim OTP.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    if (otp.trim().length < 4) {
      setError("Masukkan 4 digit kode OTP.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await dashFetch("auth/forgot-password/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          usr_nohp: phone || undefined,
          email: email || undefined,
          otp_code: otp.trim(),
        }),
      });
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kode OTP tidak valid atau kedaluwarsa.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6 || !/(?=.*[a-zA-Z])(?=.*\d)/.test(newPassword)) {
      setError("Kata sandi minimal 6 karakter dan mengandung huruf serta angka.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await dashFetch("auth/forgot-password/reset", {
        method: "POST",
        body: JSON.stringify({
          usr_nohp: phone || undefined,
          email: email || undefined,
          otp_code: otp.trim(),
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const qs = email ? `?reset=1&email=${encodeURIComponent(email)}` : "?reset=1";
      router.replace(`/dashboard/login${qs}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui kata sandi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#f6f7fb] px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
          <div className="flex items-center gap-3">
            <Image src={logoMark} alt="Logo Piposmart" width={36} height={36} className="h-9 w-9 object-contain" priority />
            <div>
              <div className="font-heading text-base font-extrabold text-brand">Piposmart Pro</div>
              <div className="text-xs text-slate-500">Pemulihan Kata Sandi</div>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-5">
            <h1 className="font-heading text-xl font-bold text-slate-900">Lupa Kata Sandi</h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {step === 1 && "Masukkan email atau nomor WhatsApp terdaftar untuk menerima kode OTP."}
              {step === 2 && "Masukkan 4 digit kode OTP yang telah kami kirimkan."}
              {step === 3 && "Buat kata sandi baru yang kuat untuk akun Piposmart Pro Anda."}
            </p>
          </div>

          {error && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span>{error}</span>
            </div>
          )}
          {info && !error && (
            <div role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{info}</span>
            </div>
          )}

          {step === 1 && (
            <form onSubmit={(e) => void handleLookupAndSend(e)} className="mt-5 space-y-4">
              <div>
                <label htmlFor="fp-id" className="block text-xs font-semibold text-slate-700">
                  Email atau Nomor WhatsApp
                </label>
                <input
                  id="fp-id"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="nama@laundry.com atau 081234567890"
                  className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">Kirim OTP melalui</span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setChannel("email")}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      channel === "email"
                        ? "border-brand bg-[#fdecec]/60 text-brand"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannel("whatsapp")}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      channel === "whatsapp"
                        ? "border-brand bg-[#fdecec]/60 text-brand"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Kirim Kode OTP
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={(e) => void handleVerifyOtp(e)} className="mt-5 space-y-4">
              <div>
                <label htmlFor="fp-otp" className="block text-xs font-semibold text-slate-700">
                  Kode OTP (4 Digit)
                </label>
                <input
                  id="fp-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="••••"
                  className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-center font-mono text-xl font-bold tracking-[0.5em] text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Verifikasi OTP
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={(e) => void handleReset(e)} className="mt-5 space-y-4">
              <div>
                <label htmlFor="fp-pwd" className="block text-xs font-semibold text-slate-700">
                  Kata Sandi Baru
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="fp-pwd"
                    type={showPwd ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter (huruf & angka)"
                    className="block min-h-[44px] w-full rounded-xl border border-slate-300 py-2.5 pl-3.5 pr-11 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center text-slate-500"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="fp-pwd2" className="block text-xs font-semibold text-slate-700">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  id="fp-pwd2"
                  type={showPwd ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Kata Sandi Baru
              </button>
            </form>
          )}
        </div>

        <div className="mt-4 text-center">
          <Link href="/dashboard/login" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-brand">
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke halaman masuk
          </Link>
        </div>
      </div>
    </div>
  );
}
