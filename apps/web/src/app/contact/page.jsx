import { LeadForm } from "@/components/forms/lead-form";
import { PageHero } from "@/components/page-hero";
import { company, supportChannels } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "Contact Us",
  "Contact Bhavy Traders for product inquiries, support, quotations, and distributor conversations."
);
function ContactPage() {
  return <div className="grid gap-6 py-8 xl:grid-cols-[0.9fr_1.1fr]">
      <section className="section-frame rounded-[2.4rem] p-8">
        <PageHero
    eyebrow="Contact Us"
    title="Talk to a commercial cleaning and hygiene supply team that understands operations."
    description="Use the enterprise inquiry form or reach out directly for quotations, repeat-order support, distributor onboarding, and account servicing."
    ctaLabel="Browse Products"
    ctaHref="/products"
  />
        <div className="mt-6 grid gap-4">
          <div className="rounded-[1.8rem] border border-[var(--border)] bg-white p-6 text-sm leading-7 text-[var(--muted)]">
            <p className="font-semibold text-[var(--primary-deep)]">{company.location}</p>
            <p className="mt-2">{company.email}</p>
            <p>{company.phone}</p>
            <p>{company.supportHours}</p>
          </div>
          {supportChannels.map((channel) => <div key={channel.title} className="rounded-[1.8rem] border border-[var(--border)] bg-white p-5">
              <p className="text-sm font-bold text-[var(--primary-deep)]">{channel.title}</p>
              <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{channel.description}</p>
              <p className="mt-2 text-sm font-semibold text-[var(--foreground)]">{channel.phone}</p>
              <p className="text-sm text-[var(--foreground)]">{channel.email}</p>
            </div>)}
        </div>
      </section>
      <LeadForm
    type="CONTACT"
    title="Sales & Support Inquiry"
    description="Share your product requirement, support issue, or account setup need. Leads can be routed to sales, support, or distributor operations."
    sourcePage="Contact Us"
  />
    </div>;
}
export {
  ContactPage as default,
  metadata
};
