import { LeadForm } from "@/components/forms/lead-form";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "Request Quotation",
  "Raise RFQs for industrial chemicals, institutional hygiene products, machinery, and recurring supply programs."
);
function RequestQuotationPage() {
  return <div className="flex flex-col gap-6">
  <PageHero
    eyebrow="Request Quotation"
    title="RFQ workflows for institutions, industries, hotels, hospitals, and channel buyers."
    description="Capture quantity bands, GST details, project notes, and delivery expectations so the sales team can turn requirements into structured quotations."
    imagePath="/people/request-a-quote-main-image.png"
    imageAlt="Request a Quote Bhavy Traders"
  />
      <LeadForm
    type="RFQ"
    title="Quotation Request Form"
    description="Use this for product RFQs, contract pricing requests, tender supply support, and commercial discussions."
    sourcePage="Request Quotation"
  />
    </div>;
}
export {
  RequestQuotationPage as default,
  metadata
};
