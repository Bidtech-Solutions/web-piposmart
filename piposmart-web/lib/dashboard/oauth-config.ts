import "server-only";

export type SocialOAuthConfig = {
  googleClientId: string;
  appleClientId: string;
  appleRedirectUri: string;
};

/**
 * Membaca konfigurasi OAuth Web secara runtime di server (bukan NEXT_PUBLIC_*),
 * sehingga di production nilainya diambil langsung dari `.env` yang digenerate
 * oleh GitHub Actions workflow (`vars.GOOGLE_CLIENT_ID`, `vars.APPLE_CLIENT_ID`,
 * `vars.APPLE_REDIRECT_URI`) tanpa perlu rebuild Docker image.
 */
export function getSocialOAuthConfig(): SocialOAuthConfig {
  const siteUrl = (process.env.SITE_URL ?? "https://piposmart.com").trim().replace(/\/+$/, "");
  const googleClientId = (
    process.env.GOOGLE_CLIENT_ID ??
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ??
    ""
  ).trim();
  const appleClientId = (
    process.env.APPLE_CLIENT_ID ??
    process.env.NEXT_PUBLIC_APPLE_CLIENT_ID ??
    ""
  ).trim();
  const appleRedirectUri = (
    process.env.APPLE_REDIRECT_URI ??
    process.env.NEXT_PUBLIC_APPLE_REDIRECT_URI ??
    `${siteUrl}/dashboard/login`
  ).trim();

  return {
    googleClientId,
    appleClientId,
    appleRedirectUri,
  };
}
