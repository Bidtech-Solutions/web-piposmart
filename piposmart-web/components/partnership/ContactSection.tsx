import type { copy } from "@/lib/copy";
import ContactForm from "./ContactForm";

export default function ContactSection({ t }: { t: (typeof copy) }) {
  const c = t.partnershipPage.contact;

  return (
    <section className="py-16 lg:py-24">
      <div className="mx-auto grid max-w-site gap-12 px-4 lg:grid-cols-2 lg:items-center lg:gap-14">
        <div>
          <h2 className="font-heading text-[33px] font-bold leading-[1.1] text-[#222222] sm:text-[40px] lg:text-[50px]">
            {c.title}
          </h2>
          <div className="mt-4 h-[3px] w-14 bg-[#FF224D]" aria-hidden="true" />
          <p className="mt-6 text-sm leading-relaxed text-[#444444]">{c.description}</p>

          <div className="mt-8">
            <h3 className="font-heading text-[19px] font-medium tracking-[0.2px] text-[#FF224D]">{c.country}</h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#444444]">{c.address}</p>
          </div>
        </div>

        <ContactForm copy={c.form} />
      </div>
    </section>
  );
}
