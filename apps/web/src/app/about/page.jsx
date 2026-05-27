import { PageHero } from "@/components/page-hero";
import { AnimatedSection } from "@/components/motion/animated-section";
import { company } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "About Us",
  "Bhavy Traders company profile, service model, supply footprint, and industrial hygiene expertise."
);
function AboutPage() {
  return <div className="flex flex-col gap-6">
      <PageHero
    eyebrow="About Bhavy Traders"
    title="A decade of commercial and industrial hygiene supply."
    description="Founded on 1 April 2014, Bhavy Traders grew into a practical procurement partner for commercial cleaning, hygiene products, food and beverage hygiene, floor care, housekeeping, laundry, hand hygiene, industrial cleaning, and general material support."
  />

      <AnimatedSection className="grid gap-6 lg:grid-cols-2">
        {company.differentiators.map((item) => <article key={item} className="section-frame rounded-[2rem] p-6 text-sm leading-7 text-[var(--muted)]">
            {item}
          </article>)}
      </AnimatedSection>

      <AnimatedSection className="section-frame rounded-[2.2rem] p-8">
        <h2 className="text-3xl font-bold text-[var(--primary-deep)]">What the platform is built to support</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {[
    "Retail browsing with business-grade product detail",
    "Bulk order and institutional RFQ workflows",
    "Role-based portals for recurring accounts, dealers, and sales teams",
    "Inventory-aware ordering and documentation-driven procurement"
  ].map((item) => <div key={item} className="rounded-[1.4rem] border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold">
              {item}
            </div>)}
        </div>
      </AnimatedSection>

      <AnimatedSection className="section-frame rounded-[2.2rem] p-8">
        <h2 className="text-3xl font-bold text-[var(--primary-deep)]">Real Bhavy Traders business contact</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-[1.5rem] border border-[var(--border)] bg-white p-5">
            <p className="text-sm font-bold text-[var(--primary-deep)]">Office address</p>
            <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{company.location}</p>
          </div>
          <div className="rounded-[1.5rem] border border-[var(--border)] bg-white p-5">
            <p className="text-sm font-bold text-[var(--primary-deep)]">Phone and email</p>
            <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{company.phone}</p>
            <p className="text-sm leading-7 text-[var(--muted)]">{company.email}</p>
            <p className="text-sm leading-7 text-[var(--muted)]">{company.supportHours}</p>
          </div>
        </div>
      </AnimatedSection>
    </div>;
}
export {
  AboutPage as default,
  metadata
};
