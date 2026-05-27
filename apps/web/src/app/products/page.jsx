import { CatalogFilter } from "@/components/catalog-filter";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";

const metadata = pageMetadata(
  "Our Products",
  "Industrial chemicals, cleaning machinery, janitorial tools, washroom systems, PPE, and hygiene consumables from Bhavy Traders."
);

async function ProductsPage({ searchParams }) {
  const params = await searchParams;

  return (
    <div className="pb-10">
      <PageHero
        eyebrow="Our Products"
        title="Industrial cleaning and hygiene catalog with enterprise-grade product detail."
        description="Browse categories, compare stock states, filter by brand and industry, and move faster from discovery to procurement with RFQ and cart-ready product cards."
        ctaLabel="Raise Product RFQ"
        ctaHref="/request-quotation"
        imagePath="/hero/product-ecosystem.png"
      />
      <CatalogFilter initialSearch={params?.search ?? ""} initialBrand={params?.brand ?? "all"} />
    </div>
  );
}

export {
  ProductsPage as default,
  metadata
};
