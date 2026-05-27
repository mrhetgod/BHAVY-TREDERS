import Image from "next/image";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import { ButtonLink } from "@/components/button-link";
import { getBrand, getCategory, getProductsByBrand, brandProfiles } from "@/lib/site-data";
import { fetchPublicJson } from "@/lib/server-api";
import { normalizeApiProduct } from "@/lib/product-api-normalizer";

export const dynamic = "force-dynamic";

function generateStaticParams() {
  return brandProfiles.map((brand) => ({ slug: brand.slug }));
}

function generateMetadata({ params }) {
  return params.then(({ slug }) => {
    const brand = getBrand(slug);
    return brand
      ? {
          title: `${brand.name} Brand Page`,
          description: brand.summary
        }
      : {};
  });
}

async function BrandDetailPage({ params }) {
  const { slug } = await params;
  const { brand, products } = await getBrandForSlug(slug);

  if (!brand) {
    notFound();
  }

  const brandProducts = products;
  const categorySlugs = Array.isArray(brand.categorySlugs) ? brand.categorySlugs : [];
  const catalogLinks = Array.isArray(brand.catalogLinks) ? brand.catalogLinks : [];
  const productCountLabel = `${brandProducts.length} ${brandProducts.length === 1 ? "product" : "products"}`;

  return (
    <div className="flex flex-col gap-6 py-8">
      <section className="section-frame rounded-[0.6rem] px-5 py-8 sm:px-8 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div className="flex justify-center rounded-[0.5rem] border border-[var(--border)] bg-white p-6">
            <div className="grid w-full gap-6">
              {brand.logoPath ? (
                <Image
                  src={brand.logoPath}
                  alt={brand.name}
                  width={260}
                  height={120}
                  priority
                  className="mx-auto max-h-28 w-auto object-contain"
                />
              ) : (
                <h1 className="text-center text-4xl font-black text-[var(--primary-deep)]">{brand.name}</h1>
              )}
              {brand.spotlightImagePath ? (
                <div className="relative mx-auto min-h-[12rem] w-full max-w-[18rem] overflow-hidden rounded-[0.5rem] border border-[var(--border)] bg-[var(--surface-soft)]">
                  <Image
                    src={brand.spotlightImagePath}
                    alt={`${brand.name} spotlight`}
                    fill
                    priority
                    className="object-contain p-4"
                    sizes="288px"
                  />
                </div>
              ) : null}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[var(--primary)]">
              Brand Page
            </p>
            <h1 className="mt-4 text-4xl font-black text-[var(--primary-deep)] sm:text-5xl">
              {brand.name}
            </h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)]">
              {brand.summary}
            </p>
            <p className="mt-5 inline-flex rounded-[0.35rem] bg-[var(--accent)] px-4 py-2 text-sm font-black text-black">
              {productCountLabel} available
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {categorySlugs.map((categorySlug) => {
                const category = getCategory(categorySlug);
                return category ? (
                  <span
                    key={category.slug}
                    className="rounded-[0.35rem] bg-[var(--surface-soft)] px-4 py-2 text-sm font-semibold text-[var(--primary)]"
                  >
                    {category.name}
                  </span>
                ) : null;
              })}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="#brand-products">
                View Brand Products
              </ButtonLink>
              {catalogLinks.map((link) => (
                <ButtonLink key={link.href} href={link.href} variant="secondary">
                  {link.label}
                </ButtonLink>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="brand-products" className="section-frame scroll-mt-24 rounded-[0.6rem] p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[var(--primary)]">Brand Products</p>
            <h2 className="mt-2 text-2xl font-black text-[var(--primary-deep)]">
              {brand.name} Products
            </h2>
          </div>
          <span className="rounded-[0.35rem] border border-black/10 bg-white px-4 py-2 text-sm font-bold text-black">
            {productCountLabel}
          </span>
        </div>
        {brandProducts.length > 0 ? (
          <div className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
            {brandProducts.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-[0.45rem] border border-dashed border-black/20 bg-white p-6">
            <p className="text-sm font-semibold text-[var(--muted)]">
              No products are mapped under this brand yet.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

async function getBrandForSlug(slug) {
  const response = await fetchPublicJson(`/public/brands/${encodeURIComponent(slug)}`);

  if (response.available) {
    if (!response.data) {
      return { brand: null, products: [] };
    }

    const brand = {
      ...response.data,
      summary: response.data.summary ?? response.data.description ?? "",
      categorySlugs: Array.isArray(response.data.categorySlugs) ? response.data.categorySlugs : [],
      catalogLinks: Array.isArray(response.data.catalogLinks) ? response.data.catalogLinks : []
    };

    return {
      brand,
      products: Array.isArray(response.data.products)
        ? response.data.products.map((product) => normalizeApiProduct({ ...product, brand: response.data }))
        : []
    };
  }

  return {
    brand: getBrand(slug) ?? null,
    products: getProductsByBrand(slug)
  };
}

export {
  BrandDetailPage as default,
  generateMetadata,
  generateStaticParams
};
