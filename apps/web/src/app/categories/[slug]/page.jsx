import { notFound } from "next/navigation";
import { CatalogFilter } from "@/components/catalog-filter";
import { PageHero } from "@/components/page-hero";
import { getCategory, getProductsByCategory, categories } from "@/lib/site-data";
import { fetchPublicJson } from "@/lib/server-api";

export const dynamic = "force-dynamic";

function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

function generateMetadata({ params }) {
  return params.then(({ slug }) => {
    const category = getCategory(slug);
    if (!category) {
      return {};
    }
    return {
      title: category.name,
      description: category.description
    };
  });
}

async function CategoryPage({ params }) {
  const { slug } = await params;
  const { category, productCount } = await getCategoryForSlug(slug);

  if (!category) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHero
        eyebrow="Category Page"
        title={category.name}
        description={category.description}
        ctaLabel="Request Category Quote"
        ctaHref="/request-quotation"
        imagePath={category.heroImagePath ?? category.imagePath}
      />
      <section className="section-frame rounded-[2rem] p-6">
        <div className="flex flex-wrap items-center gap-3">
          {(category.industries ?? []).map((industry) => (
            <span
              key={industry}
              className="rounded-full bg-[var(--surface-soft)] px-4 py-2 text-sm font-semibold text-[var(--primary)]"
            >
              {industry}
            </span>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {(category.highlights ?? []).map((highlight) => (
            <span
              key={highlight}
              className="rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--foreground)]"
            >
              {highlight}
            </span>
          ))}
        </div>
        <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
          {productCount} mapped products currently available in this category for commercial purchase, RFQ, or repeat-order workflows.
        </p>
      </section>
      <CatalogFilter initialCategory={slug} />
    </div>
  );
}

async function getCategoryForSlug(slug) {
  const [categoryResponse, productsResponse] = await Promise.all([
    fetchPublicJson("/public/categories"),
    fetchPublicJson(`/public/products?category=${encodeURIComponent(slug)}`)
  ]);

  if (categoryResponse.available) {
    const category = Array.isArray(categoryResponse.data)
      ? categoryResponse.data.find((item) => item.slug === slug)
      : null;

    return {
      category: category
        ? {
            ...category,
            industries: [],
            highlights: [],
            imagePath: category.imagePath,
            heroImagePath: category.heroImagePath
          }
        : null,
      productCount: productsResponse.available && Array.isArray(productsResponse.data)
        ? productsResponse.data.length
        : 0
    };
  }

  return {
    category: getCategory(slug) ?? null,
    productCount: getProductsByCategory(slug).length
  };
}

export {
  CategoryPage as default,
  generateMetadata,
  generateStaticParams
};
