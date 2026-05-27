import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { ProductCard } from "@/components/product-card";
import { categories, getIndustry, getProductsByIndustry, industryProfiles } from "@/lib/site-data";

function generateStaticParams() {
  return industryProfiles.map((industry) => ({ slug: industry.slug }));
}

function generateMetadata({ params }) {
  return params.then(({ slug }) => {
    const industry = getIndustry(slug);
    return industry
      ? {
          title: industry.name,
          description: industry.summary
        }
      : {};
  });
}

async function IndustryDetailPage({ params }) {
  const { slug } = await params;
  const industry = getIndustry(slug);

  if (!industry) {
    notFound();
  }

  const industryProducts = getProductsByIndustry(slug);
  const mappedCategories = categories.filter((category) => industry.categorySlugs.includes(category.slug));

  return (
    <div className="flex flex-col gap-6 pb-10">
      <PageHero
        eyebrow="Industry Page"
        title={industry.name}
        description={industry.summary}
        ctaLabel="Request Industry Quote"
        ctaHref="/request-quotation"
        imagePath={mappedCategories[0]?.imagePath ?? "/hero/product-ecosystem.png"}
      />

      <section className="section-frame rounded-[2rem] p-6">
        <div className="grid gap-4 lg:grid-cols-[0.7fr_1.3fr]">
          <div className="rounded-[1.5rem] border border-[var(--border)] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--primary)]">
              Industry overview
            </p>
            <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
              {industry.productCount} mapped products and {mappedCategories.length} core categories currently aligned to this operating environment.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {mappedCategories.map((category) => (
              <div
                key={category.slug}
                className="rounded-[1.4rem] border border-[var(--border)] bg-white px-4 py-4 text-sm font-semibold text-[var(--foreground)]"
              >
                {category.name}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">
              Recommended Products
            </p>
            <h2 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">
              Products for {industry.name}
            </h2>
          </div>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
          {industryProducts.length > 0 ? (
            industryProducts.map((product) => <ProductCard key={product.slug} product={product} />)
          ) : (
            <div className="section-frame rounded-[1.6rem] p-6 text-sm leading-7 text-[var(--muted)]">
              Industry-specific products will appear here as the Bhavy Traders catalog is expanded further.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export {
  IndustryDetailPage as default,
  generateMetadata,
  generateStaticParams
};
