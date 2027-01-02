"use client";

import { useEffect } from "react";

import { IDLE_PING_SEC, idleLogoutUrl } from "@/lib/dashboard/idle";

/**
 * Selama dashboard terbuka, browser memberi kabar ke server secara berkala sehingga
 * sesi tidak berakhir. Setelah web ditutup (atau laptop tidur) kabar berhenti dan
 * server mengakhiri sesi begitu batas IDLE_TIMEOUT_SEC terlewati.
 */
export default function IdleTimeout() {
  useEffect(() => {
    let leaving = false;

    async function ping() {
      if (leaving) return;
      try {
        const res = await fetch("/dashboard/api/auth/activity", { method: "POST", cache: "no-store" });
        if (res.status === 401 && !leaving) {
          leaving = true;
          window.location.replace(idleLogoutUrl(window.location.pathname + window.location.search));
        }
      } catch {
        // Sedang offline: dicoba lagi pada giliran berikutnya.
      }
    }
    // Saat kembali ke tab atau laptop bangun, langsung cek apakah sesi masih berlaku.
    function onVisible() {
      if (document.visibilityState === "visible") void ping();
    }

    void ping();
    const timer = window.setInterval(() => void ping(), IDLE_PING_SEC * 1000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    return () => {
      leaving = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
    };
  }, []);

  return null;
}
