import { LeadForm } from "@/components/forms/lead-form";
import { PageHero } from "@/components/page-hero";
import { faqs } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "FAQ",
  "Frequently asked questions about Bhavy Traders products, RFQs, invoices, and dealer flows."
);
function FaqPage() {
  return <div className="flex flex-col gap-6">
      <PageHero
    eyebrow="FAQ"
    title="Common questions from retail, institutional, and channel buyers."
    description="A knowledge-focused FAQ structure helps support sales, SEO, and customer self-service."
  />
      <div className="grid gap-4">
        {faqs.map((item) => <article key={item.question} className="section-frame rounded-[1.8rem] p-6">
            <h2 className="text-xl font-bold text-[var(--primary-deep)]">{item.question}</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{item.answer}</p>
          </article>)}
      </div>
      <LeadForm
    type="SUPPORT"
    title="FAQ Support Request"
    description="If the FAQ did not answer your question, submit the detail here. It will save into the admin Inquiries dashboard with FAQ as the source page."
    context="FAQ support request"
    sourcePage="FAQ"
  />
    </div>;
}
export {
  FaqPage as default,
  metadata
};
