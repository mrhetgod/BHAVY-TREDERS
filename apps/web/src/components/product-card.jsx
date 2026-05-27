"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ShoppingCart } from "lucide-react";
import { ProductVisual, ProductVisualSkeleton } from "@/components/product-visual";
import { StatusBadge } from "@/components/status-badge";
import { getCategory } from "@/lib/site-data";
import { getDisplayPrice, isRFQVariant } from "@/lib/product-variants";

function ProductCard({ product }) {
  const category = getCategory(product.categorySlug);
  const categoryName = category?.name ?? product.categoryName;
  const variants = useMemo(() => product.pricing?.variants ?? [], [product]);
  const [selectedVariantId, setSelectedVariantId] = useState(variants[0]?.variantId ?? variants[0]?.id ?? "");
  const selectedVariant =
    variants.find((variant) => variant.variantId === selectedVariantId || variant.id === selectedVariantId) ??
    variants[0];
  const rfq = isRFQVariant(selectedVariant);
  const outOfStock = product.stockStatus === "OUT_OF_STOCK" || product.stockStatus === "Out of Stock" || product.currentStock === 0;
  const actionHref = rfq
    ? `/request-quotation?product=${product.slug}&variant=${selectedVariant?.variantId ?? ""}`
    : `/products/${product.slug}`;
  const actionLabel = outOfStock && !rfq ? "Notify Me" : rfq ? "Request Quote" : "Add to Cart";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[0.35rem] border border-black/10 bg-white p-3 shadow-[0_10px_24px_rgba(0,0,0,0.06)] transition duration-300 hover:-translate-y-1 hover:border-black/25 hover:shadow-[0_18px_34px_rgba(0,0,0,0.12)]">
      <ProductVisual product={product} variant={selectedVariant} compact className="h-[15.5rem] rounded-[0.25rem]" />

      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
            {product.brand}
          </p>
          <Link href={`/products/${product.slug}`} className="mt-2 line-clamp-2 block min-h-11 text-sm font-bold leading-5 text-black transition hover:text-[var(--accent-strong)]">
            {product.name}
          </Link>
          {categoryName ? <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">{categoryName}</p> : null}
        </div>
        <StatusBadge value={product.stockStatus} />
      </div>

      <p className="mt-3 line-clamp-2 min-h-10 text-xs leading-5 text-[var(--muted)]">
        {product.shortDescription}
      </p>

      {variants.length > 1 ? (
        <label className="mt-3 block">
          <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">Size / Option</span>
          <select
            value={selectedVariant?.variantId ?? selectedVariant?.id}
            onChange={(event) => setSelectedVariantId(event.target.value)}
            className="w-full rounded-[0.25rem] border border-black/15 bg-white px-3 py-2 text-xs font-semibold text-black outline-none focus:border-black"
          >
            {variants.map((variant) => (
              <option key={variant.variantId ?? variant.id} value={variant.variantId ?? variant.id}>
                {variant.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="mt-4 grid grid-cols-3 gap-2 rounded-[0.25rem] border border-black/10 bg-[#fafafa] p-2 text-[11px]">
        <div>
          <p className="text-[var(--muted)]">Price</p>
          <p className="font-bold text-black">{getDisplayPrice(selectedVariant, { withLabel: rfq })}</p>
        </div>
        <div>
          <p className="text-[var(--muted)]">GST</p>
          <p className="font-bold text-black">{selectedVariant?.gstRate ?? product.gstRate}%</p>
        </div>
        <div>
          <p className="text-[var(--muted)]">Selected</p>
          <p className="font-bold text-black">{selectedVariant?.label ?? `${product.moq} ${product.unit}`}</p>
        </div>
      </div>
      {rfq ? <p className="mt-2 text-xs font-semibold text-[var(--muted)]">{selectedVariant?.note}</p> : null}

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <Link href={`/products/${product.slug}`} className="text-xs font-bold text-black underline-offset-4 hover:underline">
          View details
        </Link>
        <Link href={actionHref} className="inline-flex items-center justify-center gap-2 rounded-[0.25rem] bg-black px-3 py-2.5 text-xs font-bold text-white transition hover:bg-black/85">
          <ShoppingCart className="h-3.5 w-3.5" />
          {actionLabel}
        </Link>
      </div>
      <Link href={`/bulk-order?product=${product.slug}`} className="mt-2 inline-flex items-center justify-center rounded-[0.25rem] border border-black/15 bg-white px-3 py-2.5 text-xs font-bold text-black transition hover:border-black">
        Bulk Order
      </Link>
    </article>
  );
}

function ProductCardSkeleton() {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[0.35rem] border border-black/10 bg-white p-3 shadow-[0_10px_24px_rgba(0,0,0,0.06)]">
      <ProductVisualSkeleton compact className="h-[15.5rem] rounded-[0.25rem]" />
      <div className="mt-3 animate-pulse">
        <div className="h-3 w-24 rounded bg-slate-200" />
        <div className="mt-3 h-5 w-4/5 rounded bg-slate-200" />
        <div className="mt-2 h-4 w-2/3 rounded bg-slate-100" />
        <div className="mt-4 h-10 rounded bg-slate-100" />
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-[0.25rem] border border-black/10 bg-[#fafafa] p-2">
          <div className="h-9 rounded bg-slate-200" />
          <div className="h-9 rounded bg-slate-200" />
          <div className="h-9 rounded bg-slate-200" />
        </div>
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="h-4 w-20 rounded bg-slate-200" />
          <div className="h-9 w-28 rounded-[0.25rem] bg-slate-200" />
        </div>
        <div className="mt-2 h-9 rounded-[0.25rem] bg-slate-100" />
      </div>
    </article>
  );
}

export {
  ProductCard,
  ProductCardSkeleton
};
