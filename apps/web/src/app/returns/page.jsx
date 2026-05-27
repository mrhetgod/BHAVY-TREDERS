import { PageHero } from "@/components/page-hero";
import { legalPages } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata("Return & Refund Policy", "Returns and refunds policy for Bhavy Traders products, chemicals, and machinery.");
function ReturnsPage() {
  const page = legalPages.returns;
  return <div className="flex flex-col gap-6">
      <PageHero eyebrow="Legal" title={page.title} description="Return handling expectations for chemicals, equipment, and institutional supply orders." />
      <div className="grid gap-4">
        {page.items.map((item) => <div key={item} className="section-frame rounded-[1.8rem] p-5 text-sm leading-7 text-[var(--muted)]">
            {item}
          </div>)}
      </div>
    </div>;
}
export {
  ReturnsPage as default,
  metadata
};
