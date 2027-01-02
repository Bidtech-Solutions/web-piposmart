"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

const DASH_EASE = [0.16, 1, 0.3, 1] as const;

export function MotionSection({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: DASH_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MotionCard({
  children,
  index = 0,
  className = "",
}: {
  children: ReactNode;
  index?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay: Math.min(index * 0.045, 0.27),
        ease: DASH_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MotionAccordion({
  open,
  children,
  className = "",
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: DASH_EASE }}
          className={`overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export type SegmentedOption<T extends string> = {
  id: T;
  label: string;
};

export function SlidingSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  variant = "white",
  className = "",
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (id: T) => void;
  layoutId: string;
  variant?: "brand" | "white";
  className?: string;
}) {
  return (
    <div
      className={`inline-flex min-h-10 max-w-full flex-wrap items-center gap-0.5 rounded-xl max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[scrollbar-width:none] max-sm:[&>button]:shrink-0 border border-slate-200/90 bg-slate-100/95 p-[3px] shadow-[inset_0_1px_2px_rgba(15,23,42,0.05)] ${className}`}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`relative h-8 min-w-23 cursor-pointer whitespace-nowrap rounded-lg px-3 text-center text-xs font-semibold transition-colors duration-150 ${
              active
                ? variant === "brand"
                  ? "text-white"
                  : "text-brand"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 460, damping: 36 }}
                className={`absolute inset-0 rounded-lg ${
                  variant === "brand"
                    ? "bg-brand shadow-xs"
                    : "bg-white shadow-xs ring-1 ring-slate-200/80"
                }`}
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
