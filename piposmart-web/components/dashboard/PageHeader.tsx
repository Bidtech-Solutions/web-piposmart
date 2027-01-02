import type { ReactNode } from "react";

/**
 * Judul halaman dashboard. Dipakai semua halaman supaya ukuran, tinggi, dan posisi
 * judul serta tombol di kanan tidak berubah saat berpindah menu.
 */
export default function PageHeader({
  title,
  subtitle,
  badge,
  children,
}: {
  title: ReactNode;
  subtitle: ReactNode;
  /** Elemen kecil tepat di samping judul, misalnya tombol info atau jumlah data. */
  badge?: ReactNode;
  /** Tombol di sisi kanan. */
  children?: ReactNode;
}) {
  return (
    <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="min-w-0 max-w-full flex-1 basis-72">
        <div className="flex items-center gap-2.5">
          <h1 className="truncate font-heading text-2xl leading-8 font-extrabold tracking-tight text-slate-900">
            {title}
          </h1>
          {badge}
        </div>
        <p className="text-xs leading-4 font-medium text-slate-500">{subtitle}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}
