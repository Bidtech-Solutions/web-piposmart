import type { ReactNode } from "react";

import Footer from "@/components/playful/Footer";
import Header from "@/components/playful/Header";
import RevealObserver from "@/components/playful/RevealObserver";
import SmoothScroll from "@/components/playful/SmoothScroll";
import { getLocale } from "@/lib/locale";
import "./playful.css";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <div className="site-shell flex min-h-screen flex-col">
      <SmoothScroll />
      <RevealObserver />
      <Header locale={locale} />
      <main className="flex-1">{children}</main>
      <Footer locale={locale} />
    </div>
  );
}
