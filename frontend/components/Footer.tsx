import type { Dictionary } from "@/i18n";

export default function Footer({ t }: { t: Dictionary }) {
  return (
    <footer className="mt-auto border-t border-gray-100 bg-gray-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-8 text-sm text-gray-600">
        <p className="font-semibold text-gray-800">{t.footer.company}</p>
        <p>{t.footer.address}</p>
        <p>
          © {new Date().getFullYear()} {t.footer.company}. {t.footer.rights}
        </p>
      </div>
    </footer>
  );
}
