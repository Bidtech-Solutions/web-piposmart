import type { Metadata } from "next";

import LoginClient from "@/components/dashboard/LoginClient";
import { isDemoModeEnabled } from "@/lib/dashboard/demo";
import { getSocialOAuthConfig } from "@/lib/dashboard/oauth-config";

export const metadata: Metadata = {
  title: "Masuk",
};

export const dynamic = "force-dynamic";

export default async function DashboardLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; registered?: string; email?: string; reset?: string; reason?: string }>;
}) {
  const sp = await searchParams;
  const nextPath = sp.next && sp.next.startsWith("/dashboard") ? sp.next : "/dashboard";
  const oauth = getSocialOAuthConfig();

  return (
    <LoginClient
      nextPath={nextPath}
      initialEmail={sp.email ?? ""}
      justRegistered={sp.registered === "1"}
      justReset={sp.reset === "1"}
      idleExpired={sp.reason === "idle"}
      demoEnabled={isDemoModeEnabled()}
      googleClientId={oauth.googleClientId}
      appleClientId={oauth.appleClientId}
      appleRedirectUri={oauth.appleRedirectUri}
    />
  );
}
