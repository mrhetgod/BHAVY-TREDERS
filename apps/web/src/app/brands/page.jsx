import { BrandLogoCard } from "@/components/brand-logo-card";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";
import { brandProfiles } from "@/lib/site-data";

const metadata = pageMetadata(
  "Distributor Brands",
  "Distributor and brand partnerships represented in the Bhavy Traders company profile."
);

function BrandsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHero
        eyebrow="Distributor Brands"
        title="Logo-first brand directory with dedicated pages and catalog downloads."
        description="Each brand card opens a dedicated page showing only that brand, its categories, mapped products, and downloadable catalogs supplied for this project."
        imagePath="/hero/product-ecosystem.png"
      />
      <section className="section-frame rounded-[2rem] p-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {brandProfiles.map((brand) => (
            <BrandLogoCard key={brand.slug} brand={brand} />
          ))}
        </div>
      </section>
    </div>
  );
}

export {
  BrandsPage as default,
  metadata
};
