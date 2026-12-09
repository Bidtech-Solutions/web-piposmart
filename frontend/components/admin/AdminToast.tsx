"use client";

import { useEffect } from "react";
import { AlertCircle, ArrowUpRight, Check, X } from "lucide-react";

export type ToastMessage = {
  type: "success" | "error";
  text: string;
  linkHref?: string;
  linkLabel?: string;
} | null;

export default function AdminToast({
  toast,
  onClose,
  durationMs = 4500,
}: {
  toast: ToastMessage;
  onClose: () => void;
  durationMs?: number;
}) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, durationMs);
    return () => clearTimeout(timer);
  }, [toast, onClose, durationMs]);

  if (!toast) return null;

  const isSuccess = toast.type === "success";

  return (
    <div
      role={isSuccess ? "status" : "alert"}
      aria-live="polite"
      className="fixed right-4 top-20 z-50 w-[min(92vw,390px)]"
    >
      <div
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-lg backdrop-blur-xs ${
          isSuccess
            ? "border-emerald-200 bg-white text-gray-900"
            : "border-red-200 bg-white text-gray-900"
        }`}
      >
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
            isSuccess ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-brand"
          }`}
        >
          {isSuccess ? <Check className="h-3.5 w-3.5" strokeWidth={2.6} /> : <AlertCircle className="h-3.5 w-3.5" />}
        </span>
        <div className="min-w-0 flex-1 text-xs leading-relaxed">
          <p className="font-semibold text-gray-900">{toast.text}</p>
          {toast.linkHref && toast.linkLabel && (
            <a
              href={toast.linkHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 font-semibold text-brand hover:underline"
            >
              {toast.linkLabel}
              <ArrowUpRight className="h-3 w-3" />
            </a>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
