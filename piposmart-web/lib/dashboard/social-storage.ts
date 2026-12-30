"use client";

export type SocialPrefill =
  | {
      provider: "google";
      email: string;
      name: string;
      googleId: string;
      emailVerified: boolean;
      registrationToken: string;
    }
  | {
      provider: "apple";
      email: string;
      name: string;
      appleId: string;
      registrationToken: string;
    };

const STORAGE_KEY = "pipo_social_reg_prefill_v1";

export function saveSocialPrefill(data: SocialPrefill) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Abaikan bila sessionStorage tidak tersedia.
  }
}

export function readSocialPrefill(): SocialPrefill | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SocialPrefill>;
    if (parsed?.provider === "google" && parsed.registrationToken) {
      return {
        provider: "google",
        email: String(parsed.email ?? ""),
        name: String(parsed.name ?? ""),
        googleId: String(parsed.googleId ?? ""),
        emailVerified: Boolean(parsed.emailVerified),
        registrationToken: String(parsed.registrationToken),
      };
    }
    if (parsed?.provider === "apple" && parsed.registrationToken) {
      return {
        provider: "apple",
        email: String(parsed.email ?? ""),
        name: String(parsed.name ?? ""),
        appleId: String(parsed.appleId ?? ""),
        registrationToken: String(parsed.registrationToken),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearSocialPrefill() {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // noop
  }
}
