import type { Metadata } from "next";

import RegisterClient from "@/components/dashboard/RegisterClient";
import { getSocialOAuthConfig } from "@/lib/dashboard/oauth-config";

export const metadata: Metadata = {
  title: "Daftar Akun Owner",
};

export const dynamic = "force-dynamic";

export default async function DashboardRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ social?: string }>;
}) {
  const sp = await searchParams;
  const oauth = getSocialOAuthConfig();

  return (
    <RegisterClient
      initialSocial={sp.social === "google" || sp.social === "apple" ? sp.social : undefined}
      googleClientId={oauth.googleClientId}
      appleClientId={oauth.appleClientId}
      appleRedirectUri={oauth.appleRedirectUri}
    />
  );
}
