import { PageHero } from "@/components/page-hero";
import { legalPages } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata("Terms & Conditions", "Terms and conditions for Bhavy Traders platform usage and supply transactions.");
function TermsPage() {
  const page = legalPages.terms;
  return <div className="flex flex-col gap-6">
      <PageHero eyebrow="Legal" title={page.title} description="Commercial terms relevant to supply, pricing, and transaction handling." />
      <div className="grid gap-4">
        {page.items.map((item) => <div key={item} className="section-frame rounded-[1.8rem] p-5 text-sm leading-7 text-[var(--muted)]">
            {item}
          </div>)}
      </div>
    </div>;
}
export {
  TermsPage as default,
  metadata
};
