import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";
import { industryProfiles } from "@/lib/site-data";

const metadata = pageMetadata(
  "Industries We Serve",
  "Industry segments served by Bhavy Traders across hygiene, cleaning, paper, PPE, and washroom systems."
);

function IndustriesPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHero
        eyebrow="Industries We Serve"
        title="Operational hygiene supply for institutions, facilities, and industrial buyers."
        description="Each sector has different compliance, volume, and service expectations. Explore the industries Bhavy Traders supports and the product categories mapped to those operations."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {industryProfiles.map((industry) => (
          <Link
            key={industry.slug}
            href={`/industries/${industry.slug}`}
            className="section-frame rounded-[1.8rem] p-5 transition hover:-translate-y-1"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">
              {industry.productCount} mapped products
            </p>
            <h2 className="mt-3 text-xl font-black text-[var(--primary-deep)]">{industry.name}</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{industry.summary}</p>
            <div className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[var(--primary)]">
              View industry page
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export {
  IndustriesPage as default,
  metadata
};
