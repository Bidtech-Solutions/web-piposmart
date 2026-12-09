import type { ReactNode } from "react";

import FloatingActions from "@/components/layout/FloatingActions";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import { getI18n } from "@/lib/locale";
import { whatsappLink } from "@/lib/site";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const { locale, t } = await getI18n();
  return (
    <>
      <Header t={t} locale={locale} />
      <main className="flex-1">{children}</main>
      <Footer t={t} />
      <FloatingActions whatsappHref={whatsappLink("")} whatsappLabel="WhatsApp" topLabel={t.ui.top} />
    </>
  );
}
