import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { getI18n } from "@/lib/locale";
import { site } from "@/lib/site";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    metadataBase: new URL(site.url),
    title: { default: t.meta.title, template: `%s | ${site.name}` },
    description: t.meta.description,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getI18n();
  return (
    <html lang={locale} className={`${sans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Header t={t} locale={locale} />
        <main className="flex-1">{children}</main>
        <Footer t={t} />
      </body>
    </html>
  );
}
