import type { ReactNode } from "react";

import Footer from "@/components/playful/Footer";
import Header from "@/components/playful/Header";
import RevealObserver from "@/components/playful/RevealObserver";
import SmoothScroll from "@/components/playful/SmoothScroll";
import "./playful.css";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site-shell flex min-h-screen flex-col">
      <SmoothScroll />
      <RevealObserver />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
