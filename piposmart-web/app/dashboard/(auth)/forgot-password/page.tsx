import type { Metadata } from "next";

import ForgotPasswordClient from "@/components/dashboard/ForgotPasswordClient";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi",
};

export default function DashboardForgotPasswordPage() {
  return <ForgotPasswordClient />;
}
