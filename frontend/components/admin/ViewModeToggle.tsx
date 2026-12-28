"use client";

import { useEffect, useState } from "react";
import { LayoutGrid, List } from "lucide-react";

export type ViewMode = "list" | "grid";

export const GLOBAL_DEFAULT_VIEW_KEY = "pipo_admin_default_view";

export function useAdminViewMode(storageKey: string, fallback: ViewMode = "list") {
  const [viewMode, setViewMode] = useState<ViewMode>(fallback);

  useEffect(() => {
    try {
      const perPage = window.localStorage.getItem(storageKey);
      if (perPage === "grid" || perPage === "list") {
        queueMicrotask(() => setViewMode(perPage));
        return;
      }
      const globalPref = window.localStorage.getItem(GLOBAL_DEFAULT_VIEW_KEY);
      if (globalPref === "grid" || globalPref === "list") {
        queueMicrotask(() => setViewMode(globalPref));
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  function handleViewChange(mode: ViewMode) {
    setViewMode(mode);
    try {
      window.localStorage.setItem(storageKey, mode);
    } catch {
      // ignore
    }
  }

  return [viewMode, handleViewChange] as const;
}

export default function ViewModeToggle({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Mode tampilan daftar"
      className="inline-flex items-center rounded-xl border border-gray-200 bg-gray-50 p-1"
    >
      <button
        type="button"
        onClick={() => onChange("list")}
        aria-pressed={value === "list"}
        title="Tampilan List"
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
          value === "list"
            ? "bg-white text-brand shadow-2xs"
            : "text-gray-500 hover:text-gray-800"
        }`}
      >
        <List className="h-3.5 w-3.5" strokeWidth={2} />
        List
      </button>
      <button
        type="button"
        onClick={() => onChange("grid")}
        aria-pressed={value === "grid"}
        title="Tampilan Grid"
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
          value === "grid"
            ? "bg-white text-brand shadow-2xs"
            : "text-gray-500 hover:text-gray-800"
        }`}
      >
        <LayoutGrid className="h-3.5 w-3.5" strokeWidth={2} />
        Grid
      </button>
    </div>
  );
}
