import type { ReactNode } from "react";

type Props = {
  open: boolean;
  children: ReactNode;
  /** Kelas tambahan pada pembungkus (mis. `md:grid-rows-[1fr]` agar selalu terbuka di desktop). */
  className?: string;
  /** Kelas tambahan pada isi (mis. `md:visible`). */
  innerClassName?: string;
};

/**
 * Buka/tutup dengan animasi tinggi halus lewat transisi grid-template-rows (tanpa mengukur tinggi).
 * Saat tertutup isi `invisible` sehingga tautan di dalamnya tidak bisa difokus lewat keyboard.
 */
export default function Collapsible({ open, children, className = "", innerClassName = "" }: Props) {
  return (
    <div
      className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
        open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
      } ${className}`}
    >
      <div
        className={`min-h-0 overflow-hidden transition-[visibility] duration-300 motion-reduce:transition-none ${
          open ? "visible" : "invisible"
        } ${innerClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
