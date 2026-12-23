import type { Metadata } from "next";

import FaqList from "@/components/playful/FaqList";
import { PlayfulPageCta, PlayfulPageHero } from "@/components/playful/PageChrome";
import SpotlightCard from "@/components/playful/react-bits/SpotlightCard";
import { LINKS } from "@/components/playful/siteData";
import { getLocale } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "Support & Guide" : "Bantuan Piposmart",
    description:
      locale === "en"
        ? "Quick start guide, frequently asked questions, official guidebook & tutorials, and Piposmart support contacts."
        : "Panduan mulai singkat, jawaban pertanyaan yang sering muncul, buku panduan resmi, dan kontak tim Piposmart.",
  };
}

export default async function BantuanPage() {
  const locale = await getLocale();
  const isEn = locale === "en";

  const steps = isEn
    ? [
        { no: "1", title: "Download app", desc: "Piposmart is available on Google Play. Install it and set up your outlet account." },
        { no: "2", title: "Configure services", desc: "Set kilo & per-item pricing, fragrance choices, and storage racks for your outlet." },
        { no: "3", title: "Accept orders", desc: "Log cashier transactions smoothly and send digital receipts straight to WhatsApp." },
        { no: "4", title: "Track reports", desc: "Revenue and seven automatic reports build themselves without manual recaps." },
      ]
    : [
        { no: "1", title: "Unduh aplikasi", desc: "Piposmart tersedia di Google Play. Unduh, lalu buat akun outlet juragan." },
        { no: "2", title: "Atur layanan", desc: "Isi layanan kiloan, satuan, parfum, dan rak penyimpanan sesuai outlet juragan." },
        { no: "3", title: "Terima orderan", desc: "Transaksi kasir tercatat, struk digital terkirim ke WhatsApp pelanggan." },
        { no: "4", title: "Lihat laporan", desc: "Omset dan tujuh laporan otomatis tersusun sendiri, tanpa rekap manual." },
      ];

  const faqs = isEn
    ? [
        {
          q: "How do I start using Piposmart?",
          a: (
            <>
              Download the app on{" "}
              <a href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
                Google Play
              </a>{" "}
              and start your 14-day free trial. Want a guided walkthrough? Schedule a demo on WhatsApp 0811-773-036.
            </>
          ),
        },
        {
          q: "How long is the free trial?",
          a: "14 days. Try the cashier, customer deposits, WhatsApp receipts, and automatic reports right in your outlet.",
        },
        {
          q: "What plans are available?",
          a: "Basic Rp858,000/year, Business Rp1,298,000/year, and Pro Rp1,688,000/year. Full comparison is on the Pricing page.",
        },
        {
          q: "Can receipts be sent to customer WhatsApp?",
          a: "Yes. Digital receipts integrate with WhatsApp for instant sharing or printing, available on Business and Pro plans.",
        },
        {
          q: "How does customer deposit work?",
          a: "Customers top up balance in advance and each wash deducts automatically. Included in Business and Pro plans (with receivables reporting in Pro).",
        },
        {
          q: "What automatic reports are included?",
          a: "Seven reports: profit, expenses, sales, customers, customer receivables, service transactions, and customer loyalty.",
        },
        {
          q: "Can I monitor my outlet remotely?",
          a: "Yes. Orders, order status from queue to completion, and revenue are visible remotely wherever you are.",
        },
        {
          q: "Need direct support—who do I contact?",
          a: (
            <>
              Message us on WhatsApp{" "}
              <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">
                0811-773-036
              </a>{" "}
              or email <a href={LINKS.email}>support@piposmartlaundry.com</a>.
            </>
          ),
        },
      ]
    : [
        {
          q: "Bagaimana cara mulai memakai Piposmart?",
          a: (
            <>
              Unduh aplikasinya di{" "}
              <a href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
                Google Play
              </a>
              , lalu mulai coba gratis 14 hari. Kalau mau dipandu, jadwalkan demo lewat WhatsApp 0811-773-036.
            </>
          ),
        },
        {
          q: "Coba gratisnya berapa lama?",
          a: "14 hari. Selama masa coba, juragan bisa merasakan kasir, deposit, struk WhatsApp, dan laporannya langsung di outlet.",
        },
        {
          q: "Paketnya ada apa saja?",
          a: "Basic Rp858.000 per tahun, Business Rp1.298.000 per tahun, dan Pro Rp1.688.000 per tahun. Rincian isi tiap paket ada di halaman Harga.",
        },
        {
          q: "Struk bisa dikirim ke WhatsApp pelanggan?",
          a: "Bisa. Struk digital Piposmart terintegrasi ke WhatsApp, siap cetak atau kirim ke pelanggan. Fitur kirim struk fisik dan digital via WhatsApp ada di paket Business ke atas.",
        },
        {
          q: "Deposit pelanggan itu bagaimana?",
          a: "Pelanggan menitipkan saldo di muka, lalu tiap laundry tinggal potong saldo. Deposit dan membership ada di paket Business ke atas, laporan piutangnya di paket Pro.",
        },
        {
          q: "Laporan apa saja yang tersedia?",
          a: "Tujuh laporan otomatis: keuntungan, pengeluaran, penjualan, pelanggan, piutang pelanggan, transaksi layanan, dan loyalitas pelanggan. Ketersediaannya mengikuti paket yang dipilih.",
        },
        {
          q: "Bisa pantau outlet dari jauh?",
          a: "Bisa. Orderan dan omset terpantau dari jarak jauh, status cucian jelas dari antrian hingga selesai di mana pun juragan berada.",
        },
        {
          q: "Butuh bantuan langsung, hubungi ke mana?",
          a: (
            <>
              WhatsApp{" "}
              <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">
                0811-773-036
              </a>{" "}
              atau email <a href={LINKS.email}>support@piposmartlaundry.com</a>.
            </>
          ),
        },
      ];

  return (
    <div>
      <PlayfulPageHero
        locale={locale}
        title={isEn ? "How can we help?" : "Ada yang bisa kami bantu"}
        subtitle={
          isEn
            ? "Quick onboarding guide, common answers, official tutorials, and Piposmart support contacts."
            : "Panduan mulai singkat, jawaban pertanyaan yang sering muncul, tutorial resmi, dan kontak tim Piposmart."
        }
      />

      <main className="page-main">
        <section className="page-sec" data-reveal>
          <h2>{isEn ? "Start in four steps" : "Mulai dalam empat langkah"}</h2>

          <div className="langkah">
            {steps.map((st) => (
              <article key={st.no} className="page-card has-spot">
                <SpotlightCard
                  className="page-spot"
                  theme="light"
                  spotlightColor="#ff7d88"
                  intensity={0.85}
                  spotlightSize={320}
                  softness={0.85}
                  borderGlow={0.55}
                  proximity={70}
                  smoothing={0.35}
                >
                  <div>
                    <div className="no">{st.no}</div>
                    <h3>{st.title}</h3>
                    <p>{st.desc}</p>
                  </div>
                </SpotlightCard>
              </article>
            ))}
          </div>
        </section>

        <section className="page-sec" data-reveal>
          <h2>{isEn ? "Frequently asked questions" : "Sering ditanyakan"}</h2>
          <FaqList>
            {faqs.map((item) => (
              <details key={item.q}>
                <summary>
                  {item.q}
                  <span className="tanda" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </FaqList>
        </section>

        <section className="page-sec" data-reveal>
          <h2>{isEn ? "Guides & Tutorials" : "Panduan & Tutorial"}</h2>
          <p className="sub">
            {isEn
              ? "Official manual book and step-by-step video tutorials for your laundry team."
              : "Buku panduan resmi dan video tutorial langkah demi langkah untuk tim outlet juragan."}
          </p>

          <div className="page-grid">
            <article className="page-card has-spot">
              <SpotlightCard className="page-spot" theme="light" spotlightColor="#ff7d88" intensity={0.85} spotlightSize={320}>
                <div>
                  <span className="page-ic">
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                      <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 8h22l8 8v24a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3Z" />
                        <path d="M31 8v8h8M15 24h18M15 32h12" />
                      </g>
                    </svg>
                  </span>
                  <h3>{isEn ? "Manual Book" : "Buku Panduan"}</h3>
                  <p>
                    {isEn ? "Read the complete PDF manual on " : "Baca buku panduan lengkap Piposmart di "}
                    <a href={LINKS.guideBook} target="_blank" rel="noopener noreferrer">
                      <b>Google Drive</b>
                    </a>
                    .
                  </p>
                </div>
              </SpotlightCard>
            </article>

            <article className="page-card has-spot">
              <SpotlightCard className="page-spot" theme="light" spotlightColor="#ff7d88" intensity={0.85} spotlightSize={320}>
                <div>
                  <span className="page-ic">
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                      <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="6" y="10" width="36" height="28" rx="6" />
                        <path d="m20 18 11 6-11 6V18Z" />
                      </g>
                    </svg>
                  </span>
                  <h3>{isEn ? "YouTube Tutorials" : "Tutorial YouTube"}</h3>
                  <p>
                    {isEn ? "Watch full video walkthroughs on " : "Tonton panduan video lengkap fitur kasir di "}
                    <a href={LINKS.youtubeTutorial} target="_blank" rel="noopener noreferrer">
                      <b>YouTube Playlist</b>
                    </a>
                    .
                  </p>
                </div>
              </SpotlightCard>
            </article>

            <article className="page-card has-spot">
              <SpotlightCard className="page-spot" theme="light" spotlightColor="#ff7d88" intensity={0.85} spotlightSize={320}>
                <div>
                  <span className="page-ic">
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                      <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 5h22v34l-3.7-2.7L23.7 39 20 36.3 16.3 39 12.7 36.3 9 39V5Z" />
                        <path d="M15 15h10M15 21h10M15 27h6" />
                        <path d="M31 30h6a4 4 0 0 1 4 4v3l-4-2.4h-6a4 4 0 0 1-4-4v-.6a4 4 0 0 1 4-4Z" />
                      </g>
                    </svg>
                  </span>
                  <h3>{isEn ? "WhatsApp Channel" : "Saluran Tutorial WhatsApp"}</h3>
                  <p>
                    {isEn ? "Get quick operational tips via our " : "Ikuti update & panduan singkat langsung lewat "}
                    <a href={LINKS.whatsappTutorial} target="_blank" rel="noopener noreferrer">
                      <b>WhatsApp Channel</b>
                    </a>
                    .
                  </p>
                </div>
              </SpotlightCard>
            </article>
          </div>
        </section>

        <section className="page-sec" data-reveal>
          <h2>{isEn ? "Official Contacts" : "Kontak resmi"}</h2>
          <p className="sub">{isEn ? "The Piposmart team is ready to help your outlet." : "Tim Piposmart siap membantu juragan."}</p>

          <div className="page-grid">
            <article className="page-card has-spot">
              <SpotlightCard className="page-spot" theme="light" spotlightColor="#ff7d88" intensity={0.85} spotlightSize={320}>
                <div>
                  <span className="page-ic">
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                      <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 5h22v34l-3.7-2.7L23.7 39 20 36.3 16.3 39 12.7 36.3 9 39V5Z" />
                        <path d="M15 15h10M15 21h10M15 27h6" />
                        <path d="M31 30h6a4 4 0 0 1 4 4v3l-4-2.4h-6a4 4 0 0 1-4-4v-.6a4 4 0 0 1 4-4Z" />
                      </g>
                    </svg>
                  </span>
                  <h3>WhatsApp</h3>
                  <p>
                    {isEn ? "Chat Piposmart on " : "Chat tim Piposmart di "}
                    <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">
                      <b>0811-773-036</b>
                    </a>{" "}
                    {isEn ? "for demos, pricing, and support." : "untuk demo, harga, dan bantuan."}
                  </p>
                </div>
              </SpotlightCard>
            </article>

            <article className="page-card has-spot">
              <SpotlightCard className="page-spot" theme="light" spotlightColor="#ff7d88" intensity={0.85} spotlightSize={320}>
                <div>
                  <span className="page-ic">
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                      <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="6" y="11" width="36" height="26" rx="5" />
                        <path d="m8 14 16 13L40 14" />
                      </g>
                    </svg>
                  </span>
                  <h3>Email</h3>
                  <p>
                    {isEn ? "Send inquiries to " : "Kirim pertanyaan ke "}
                    <a href={LINKS.email}>
                      <b>support@piposmartlaundry.com</b>
                    </a>
                    .
                  </p>
                </div>
              </SpotlightCard>
            </article>

            <article className="page-card has-spot">
              <SpotlightCard className="page-spot" theme="light" spotlightColor="#ff7d88" intensity={0.85} spotlightSize={320}>
                <div>
                  <span className="page-ic">
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                      <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 6v36l20-18L14 6Z" />
                      </g>
                    </svg>
                  </span>
                  <h3>Google Play</h3>
                  <p>
                    {isEn ? "Download the app on " : "Unduh aplikasinya di "}
                    <a href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
                      <b>Google Play</b>
                    </a>
                    {isEn ? ", and start a 14-day free trial." : ", mulai coba gratis 14 hari."}
                  </p>
                </div>
              </SpotlightCard>
            </article>
          </div>
        </section>
      </main>

      <PlayfulPageCta locale={locale} />
    </div>
  );
}
