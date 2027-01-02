"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { markLoginSuccess } from "@/lib/dashboard/login-toast";
import { saveSocialPrefill, type SocialPrefill } from "@/lib/dashboard/social-storage";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: {
              type?: "standard" | "icon";
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              width?: number;
              locale?: string;
            },
          ) => void;
          prompt: () => void;
        };
      };
    };
    AppleID?: {
      auth?: {
        init: (cfg: {
          clientId: string;
          scope?: string;
          redirectURI: string;
          usePopup?: boolean;
        }) => void;
        signIn: () => Promise<{
          authorization?: { id_token?: string };
          user?: {
            email?: string;
            name?: { firstName?: string; lastName?: string };
          };
        }>;
      };
    };
  }
}

function loadExternalScript(id: string, src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.loaded === "1") {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error(`Gagal memuat ${src}`)), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = id;
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.loaded = "1";
      resolve();
    };
    script.onerror = () => reject(new Error(`Gagal memuat ${src}`));
    document.head.appendChild(script);
  });
}

function GoogleMark() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.57.38-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09C6.23 6.87 8.88 4.76 12 4.76Z"
      />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

export default function SocialAuthButtons({
  mode,
  layout = "row",
  googleClientId,
  appleClientId,
  appleRedirectUri,
  nextPath = "/dashboard",
  disabled = false,
  onError,
  onSocialRegister,
}: {
  mode: "login" | "register";
  layout?: "row" | "stack" | "circles";
  googleClientId: string;
  appleClientId: string;
  appleRedirectUri: string;
  nextPath?: string;
  disabled?: boolean;
  onError: (msg: string) => void;
  onSocialRegister?: (prefill: SocialPrefill) => void;
}) {
  const router = useRouter();
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const [googleReady, setGoogleReady] = useState(false);
  const [busyProvider, setBusyProvider] = useState<"google" | "apple" | null>(null);

  const verb = mode === "register" ? "Daftar" : "Masuk";
  const isRow = layout === "row";
  const isCircles = layout === "circles";

  async function exchangeGoogleToken(idToken: string) {
    setBusyProvider("google");
    onError("");
    try {
      const res = await fetch("/dashboard/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        data?: {
          is_registered?: boolean;
          email?: string;
          name?: string;
          google_id?: string;
          email_verified?: boolean;
          registration_token?: string;
        };
      };
      if (!res.ok) {
        onError(json.message || "Autentikasi Google gagal. Silakan coba lagi.");
        return;
      }

      if (json.data?.is_registered === false) {
        const prefill: SocialPrefill = {
          provider: "google",
          email: String(json.data.email ?? ""),
          name: String(json.data.name ?? ""),
          googleId: String(json.data.google_id ?? ""),
          emailVerified: json.data.email_verified === true,
          registrationToken: String(json.data.registration_token ?? ""),
        };
        saveSocialPrefill(prefill);
        if (onSocialRegister) {
          onSocialRegister(prefill);
        } else {
          router.push("/dashboard/register?social=google");
        }
        return;
      }

      markLoginSuccess();
      router.replace(nextPath || "/dashboard");
      router.refresh();
    } catch {
      onError("Tidak dapat terhubung ke server untuk login Google.");
    } finally {
      setBusyProvider(null);
    }
  }

  useEffect(() => {
    if (!googleClientId) return;
    let alive = true;
    loadExternalScript("pipo-google-gsi", "https://accounts.google.com/gsi/client")
      .then(() => {
        if (!alive || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: (resp) => {
            if (resp.credential) {
              void exchangeGoogleToken(resp.credential);
            } else {
              onError("Token Google tidak diterima. Coba ulangi.");
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        if (googleBtnRef.current) {
          googleBtnRef.current.innerHTML = "";
          if (isCircles) {
            window.google.accounts.id.renderButton(googleBtnRef.current, {
              type: "icon",
              theme: "outline",
              size: "medium",
              shape: "circle",
              locale: "id",
            });
          } else {
            const maxW = isRow ? 185 : 360;
            const fallbackW = isRow ? 165 : 340;
            window.google.accounts.id.renderButton(googleBtnRef.current, {
              type: "standard",
              theme: "outline",
              size: "large",
              text: isRow ? "signin" : mode === "register" ? "signup_with" : "signin_with",
              shape: "rectangular",
              width: Math.min(maxW, googleBtnRef.current.clientWidth || fallbackW),
              locale: "id",
            });
          }
        }
        setGoogleReady(true);
      })
      .catch(() => {
        // Fallback ke tombol kustom di bawah.
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleClientId, mode, isRow, isCircles]);

  function handleFallbackGoogleClick() {
    if (!googleClientId) {
      onError(
        "Login Google belum dikonfigurasi pada environment ini (set GOOGLE_CLIENT_ID di workflow GitHub Actions / .env.local).",
      );
      return;
    }
    window.google?.accounts?.id?.prompt();
  }

  async function handleAppleClick() {
    if (disabled || busyProvider) return;
    if (!appleClientId) {
      onError(
        "Sign in with Apple (App Store) belum dikonfigurasi pada environment ini (set APPLE_CLIENT_ID & APPLE_REDIRECT_URI di workflow GitHub Actions untuk domain HTTPS).",
      );
      return;
    }

    setBusyProvider("apple");
    onError("");
    try {
      await loadExternalScript(
        "pipo-apple-signin",
        "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js",
      );
      const appleAuth = window.AppleID?.auth;
      if (!appleAuth) {
        onError("SDK Sign in with Apple gagal dimuat. Periksa koneksi Anda.");
        return;
      }

      appleAuth.init({
        clientId: appleClientId,
        scope: "name email",
        redirectURI: appleRedirectUri || `${window.location.origin}/dashboard/login`,
        usePopup: true,
      });

      const response = await appleAuth.signIn();
      const idToken = response?.authorization?.id_token ?? "";
      if (!idToken) {
        onError("Token identitas Apple tidak diterima.");
        return;
      }
      const fullName = [response?.user?.name?.firstName, response?.user?.name?.lastName]
        .filter(Boolean)
        .join(" ")
        .trim();

      const res = await fetch("/dashboard/api/auth/apple", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          email: response?.user?.email ?? "",
          name: fullName,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        data?: {
          is_registered?: boolean;
          email?: string;
          name?: string;
          apple_id?: string;
          registration_token?: string;
        };
      };
      if (!res.ok) {
        onError(json.message || "Sign in with Apple gagal.");
        return;
      }

      if (json.data?.is_registered === false) {
        const prefill: SocialPrefill = {
          provider: "apple",
          email: String(json.data.email ?? ""),
          name: String(json.data.name ?? ""),
          appleId: String(json.data.apple_id ?? ""),
          registrationToken: String(json.data.registration_token ?? ""),
        };
        saveSocialPrefill(prefill);
        if (onSocialRegister) {
          onSocialRegister(prefill);
        } else {
          router.push("/dashboard/register?social=apple");
        }
        return;
      }

      markLoginSuccess();
      router.replace(nextPath || "/dashboard");
      router.refresh();
    } catch (err) {
      const code = (err as { error?: string })?.error;
      if (code === "popup_closed_by_user" || code === "user_cancelled_authorize") {
        return;
      }
      onError("Proses masuk dengan Apple dibatalkan atau gagal.");
    } finally {
      setBusyProvider(null);
    }
  }

  if (isCircles) {
    const circleCls =
      "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60";
    return (
      <div className="flex items-center gap-2.5">
        <span className="text-xs font-medium text-slate-500">{verb} dengan</span>
        <div className="flex items-center gap-2">
          {googleClientId ? (
            <div className="relative flex h-9 w-9 items-center justify-center">
              <div
                ref={googleBtnRef}
                className={`flex items-center justify-center ${busyProvider === "google" ? "pointer-events-none opacity-60" : ""}`}
              />
              {!googleReady && (
                <button
                  type="button"
                  disabled={disabled || busyProvider !== null}
                  onClick={handleFallbackGoogleClick}
                  title={`${verb} dengan Google`}
                  aria-label={`${verb} dengan Google`}
                  className={circleCls}
                >
                  <GoogleMark />
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={disabled || busyProvider !== null}
              onClick={handleFallbackGoogleClick}
              title={`${verb} dengan Google`}
              aria-label={`${verb} dengan Google`}
              className={circleCls}
            >
              {busyProvider === "google" ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleMark />}
            </button>
          )}

          <button
            type="button"
            disabled={disabled || busyProvider !== null}
            onClick={() => void handleAppleClick()}
            title={`${verb} dengan Apple`}
            aria-label={`${verb} dengan Apple`}
            className={circleCls}
          >
            {busyProvider === "apple" ? <Loader2 className="h-4 w-4 animate-spin" /> : <AppleMark />}
          </button>
        </div>
      </div>
    );
  }

  const googleLabel = isRow ? `${verb} Google` : `${verb} dengan Google`;
  const appleLabel = isRow ? `${verb} Apple` : `${verb} dengan Apple`;
  const btnCls = isRow
    ? "inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
    : "inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className={isRow ? "grid grid-cols-2 gap-2.5" : "space-y-2.5"}>
      {/* Google Sign-In: resmi GIS bila client ID tersedia, fallback tombol kustom */}
      {googleClientId ? (
        <div className="relative flex min-h-[42px] w-full items-center justify-center overflow-hidden">
          <div
            ref={googleBtnRef}
            className={`flex w-full justify-center ${busyProvider === "google" ? "pointer-events-none opacity-60" : ""}`}
          />
          {!googleReady && (
            <button
              type="button"
              disabled={disabled || busyProvider !== null}
              onClick={handleFallbackGoogleClick}
              className={btnCls}
            >
              <GoogleMark />
              <span className="truncate">{googleLabel}</span>
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || busyProvider !== null}
          onClick={handleFallbackGoogleClick}
          className={btnCls}
        >
          {busyProvider === "google" ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleMark />}
          <span className="truncate">{googleLabel}</span>
        </button>
      )}

      {/* Apple Sign-In (App Store / Sign in with Apple JS) */}
      <button
        type="button"
        disabled={disabled || busyProvider !== null}
        onClick={() => void handleAppleClick()}
        className={
          isRow
            ? btnCls
            : "inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        }
      >
        {busyProvider === "apple" ? <Loader2 className="h-4 w-4 animate-spin" /> : <AppleMark />}
        <span className="truncate">{appleLabel}</span>
      </button>
    </div>
  );
}
