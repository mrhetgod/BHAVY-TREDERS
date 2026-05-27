import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";
import { industryProfiles, supportChannels } from "@/lib/site-data";

const metadata = pageMetadata(
  "Business Sectors",
  "Institutional supply sectors and business inquiry channels supported by Bhavy Traders."
);

function ClientsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHero
        eyebrow="Business Sectors"
        title="Product supply pathways for operational buyers."
        description="Explore the industry requirements our catalog is organized to support, then contact the team for verified availability, pricing, documentation, and dispatch guidance."
      />
      <div className="grid gap-6 lg:grid-cols-3">
        {industryProfiles.slice(0, 6).map((industry) => (
          <article key={industry.slug} className="section-frame rounded-[1.9rem] p-6">
            <h2 className="text-lg font-bold text-[var(--primary-deep)]">{industry.name}</h2>
            <p className="mt-4 text-sm leading-7 text-[var(--muted)]">{industry.summary}</p>
            <p className="mt-4 text-sm font-semibold text-[var(--primary)]">
              {industry.productCount} mapped catalog products
            </p>
          </article>
        ))}
      </div>
      <section className="section-frame rounded-[0.35rem] p-6 sm:p-8">
        <h2 className="text-2xl font-bold text-[var(--primary-deep)]">Contact the right team</h2>
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {supportChannels.map((channel) => (
            <div key={channel.title}>
              <h3 className="font-bold text-[var(--primary-deep)]">{channel.title}</h3>
              <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{channel.description}</p>
              <p className="mt-3 text-sm font-semibold">{channel.phone}</p>
              <p className="text-sm text-[var(--muted)]">{channel.email}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export {
  ClientsPage as default,
  metadata
};
