import { LeadForm } from "@/components/forms/lead-form";
import { SimpleContentPage } from "@/components/simple-content-page";
import { contentPages } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "Become Distributor",
  "Distributor and dealer partnership program for Bhavy Traders."
);
function BecomeDistributorPage() {
  const page = contentPages.distributor;
  return <div className="flex flex-col gap-6">
      <SimpleContentPage
    eyebrow="Become Distributor"
    title={page.title}
    description={page.lead}
    sections={page.sections}
  />
      <LeadForm
    type="DISTRIBUTOR"
    title="Distributor Application"
    description="Apply for dealer onboarding, territory mapping, and brand-program participation."
    sourcePage="Become Distributor"
  />
    </div>;
}
export {
  BecomeDistributorPage as default,
  metadata
};
