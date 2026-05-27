import { notFound } from "next/navigation";
import Image from "next/image";
import { LeadForm } from "@/components/forms/lead-form";
import { ProductDetailTabs } from "@/components/product-detail-tabs";
import { ProductPurchasePanel } from "@/components/product-purchase-panel";
import { ButtonLink } from "@/components/button-link";
import { ProductVisual } from "@/components/product-visual";
import { StatusBadge } from "@/components/status-badge";
import { getBrand, getProduct, products } from "@/lib/site-data";
import { fetchPublicJson } from "@/lib/server-api";
import { normalizeApiProduct } from "@/lib/product-api-normalizer";

export const dynamic = "force-dynamic";

function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

async function generateMetadata({ params }) {
  const { slug } = await params;
  const { product } = await getProductForSlug(slug);

  return product
    ? {
        title: product.name,
        description: product.shortDescription
      }
    : {};
}

async function getProductForSlug(slug) {
  const response = await fetchPublicJson(`/public/products/${encodeURIComponent(slug)}`);

  if (response.available) {
    return {
      apiAvailable: true,
      product: response.data ? normalizeApiProduct(response.data) : null
    };
  }

  return {
    apiAvailable: false,
    product: getProduct(slug) ?? null
  };
}

function getProductBrand(product) {
  return getBrand(product.brandSlug) ?? {
    slug: product.brandSlug,
    name: product.brand,
    logoPath: product.brandLogoPath,
    categorySlugs: product.categorySlug ? [product.categorySlug] : [],
    catalogLinks: []
  };
}

function getRelatedProducts(product) {
  return (product.related ?? [])
    .map((relatedSlug) => getProduct(relatedSlug))
    .filter(Boolean);
}

async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const { product } = await getProductForSlug(slug);

  if (!product) {
    notFound();
  }

  const brand = getProductBrand(product);
  const related = getRelatedProducts(product);
  const defaultVariant = product.pricing?.variants?.[0] ?? null;
  const tags = Array.isArray(product.tags) ? product.tags : [];
  const specifications = Array.isArray(product.specifications) ? product.specifications : [];

  return (
    <div className="grid gap-6 py-8 xl:grid-cols-[1.15fr_0.85fr]">
      <section className="flex flex-col gap-6">
        <div className="section-frame rounded-[0.35rem] p-8">
          <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--muted)]">
            <span>Home</span>
            <span>/</span>
            <span>Products</span>
            <span>/</span>
            <span>{product.brand}</span>
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="flex flex-col gap-4">
              <ProductVisual product={product} variant={defaultVariant} className="h-[28rem] lg:h-[32rem]" />
              <div className="flex flex-wrap gap-3">
                {tags.slice(0, 4).map((tag) => (
                  <div
                    key={tag}
                    className="min-w-[7.5rem] rounded-[1rem] border border-[var(--border)] bg-white px-3 py-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[var(--primary)]"
                  >
                    {tag}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex min-h-10 items-center rounded-[0.25rem] bg-[#f4f4f2] px-4 py-2 text-sm font-semibold text-black">
                  {brand?.logoPath ? (
                    <Image
                      src={brand.logoPath}
                      alt={brand.name}
                      width={96}
                      height={32}
                      priority
                      className="mr-2 max-h-6 max-w-24 object-contain"
                    />
                  ) : null}
                  {product.brand}
                </span>
                <StatusBadge value={product.stockStatus} />
                <span className="rounded-[0.25rem] border border-black/15 bg-white px-4 py-2 text-sm font-semibold">
                  GST {product.gstRate}%
                </span>
              </div>
              <h1 className="mt-5 text-4xl font-black text-black">
                {product.name}
              </h1>
              <p className="mt-4 text-lg leading-8 text-[var(--muted)]">{product.overview}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[0.25rem] bg-[#f4f4f2] px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-black"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {specifications.map((spec) => (
                  <div key={spec.label} className="rounded-[0.25rem] border border-black/10 bg-white p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted)]">
                      {spec.label}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-[var(--foreground)]">{spec.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <ProductDetailTabs product={product} brand={brand} />

        {related.length > 0 ? (
        <div className="section-frame rounded-[0.35rem] p-8">
            <h2 className="text-2xl font-black text-black">Recommended Products</h2>
            <div className="mt-6 grid gap-6 lg:grid-cols-3">
              {related.map((item) =>
                item ? (
                  <div key={item.slug} className="rounded-[0.25rem] border border-black/10 bg-white p-4">
                    <ProductVisual product={item} compact className="min-h-[14rem]" />
                    <p className="mt-4 text-lg font-bold text-black">{item.name}</p>
                    <p className="mt-2 text-sm text-[var(--muted)]">{item.shortDescription}</p>
                    <div className="mt-4">
                      <ButtonLink href={`/products/${item.slug}`} variant="secondary" className="rounded-[1rem] px-4 py-3">
                        View Product
                      </ButtonLink>
                    </div>
                  </div>
                ) : null
              )}
            </div>
          </div>
        ) : null}
      </section>

      <div className="flex flex-col gap-6">
        <ProductPurchasePanel product={product} brand={brand} />

        <LeadForm
          type="RFQ"
          title="Product Inquiry / RFQ"
          description="Raise a product-specific quotation request with quantity expectations, GST requirements, and delivery notes."
          context={product.name}
          sourcePage={`Product Detail: ${product.slug}`}
        />
      </div>
    </div>
  );
}

export {
  ProductDetailPage as default,
  generateMetadata,
  generateStaticParams
};
