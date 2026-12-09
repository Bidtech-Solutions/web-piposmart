"use client";

import { useSyncExternalStore } from "react";

import { WhatsAppIcon } from "@/components/ui/icons";

function subscribeScroll(cb: () => void) {
  window.addEventListener("scroll", cb, { passive: true });
  return () => window.removeEventListener("scroll", cb);
}

/** Tombol WhatsApp tetap di kanan bawah; tombol "ke atas" muncul setelah halaman di-scroll. */
export default function FloatingActions({
  whatsappHref,
  whatsappLabel,
  topLabel,
}: {
  whatsappHref: string;
  whatsappLabel: string;
  topLabel: string;
}) {
  const showTop = useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > 400,
    () => false,
  );

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-center gap-3">
      <button
        type="button"
        aria-label={topLabel}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={`flex h-10 w-10 items-center justify-center rounded-full bg-[#1f1f1f] text-white shadow-lg transition duration-200 hover:bg-black ${
          showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
        }`}
        tabIndex={showTop ? 0 : -1}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 15l6-6 6 6" />
        </svg>
      </button>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={whatsappLabel}
        className="flex h-[50px] w-[50px] items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg transition hover:scale-105"
      >
        <WhatsAppIcon className="h-7 w-7" />
      </a>
    </div>
  );
}
