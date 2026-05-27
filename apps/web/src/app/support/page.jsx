import { LeadForm } from "@/components/forms/lead-form";
import { PageHero } from "@/components/page-hero";
import { company, supportChannels } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "Support & Help",
  "Support, help, inquiry routing, and real Bhavy Traders contact details."
);
function SupportPage() {
  return <div className="flex flex-col gap-6 py-8">
      <PageHero
    eyebrow="Support & Help"
    title="Real contact channels for support, inquiries, quotations, and repeat orders."
    description="Use the same real Bhavy Traders business contact details across support, inquiry, and quotation assistance. The platform routes inquiries into the enterprise lead and account workflow."
  />
      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="section-frame rounded-[2rem] p-6">
          <div className="rounded-[1.6rem] border border-[var(--border)] bg-white p-5">
            <p className="text-sm font-bold text-[var(--primary-deep)]">Head office and dispatch contact</p>
            <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{company.location}</p>
            <p className="text-sm font-semibold text-[var(--foreground)]">{company.phone}</p>
            <p className="text-sm text-[var(--foreground)]">{company.email}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">{company.supportHours}</p>
          </div>
          <div className="mt-5 grid gap-4">
            {supportChannels.map((channel) => <article key={channel.title} className="rounded-[1.6rem] border border-[var(--border)] bg-white p-5">
                <h2 className="text-lg font-bold text-[var(--primary-deep)]">{channel.title}</h2>
                <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{channel.description}</p>
                <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">{channel.phone}</p>
                <p className="text-sm text-[var(--foreground)]">{channel.email}</p>
              </article>)}
          </div>
        </section>
        <LeadForm
    type="SUPPORT"
    title="Support / Help Desk Form"
    description="Use this for complaints, invoice help, repeat-order assistance, delivery follow-up, and general product or account support."
    sourcePage="Support & Help"
  />
      </div>
    </div>;
}
export {
  SupportPage as default,
  metadata
};
