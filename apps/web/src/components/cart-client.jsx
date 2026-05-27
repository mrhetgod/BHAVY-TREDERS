"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";
import { ButtonLink } from "@/components/button-link";
import { ProductVisual } from "@/components/product-visual";
import { getCartItems, removeCartItem, updateCartItemQuantity } from "@/lib/customer-store";
import { products } from "@/lib/site-data";
import { RFQ_NOTE } from "@/lib/product-variants";
import { formatCurrency } from "@/lib/utils";

function hydrateCart(items) {
  return items
    .map((item) => {
      const product = products.find((entry) => entry.slug === item.productSlug) ?? buildCartProductFallback(item);

      const isRFQ = item.unitPrice === null || item.unitPrice === undefined;
      const subtotal = isRFQ ? 0 : item.unitPrice * item.quantity;
      const gst = Math.round(subtotal * ((item.gstRate ?? product.gstRate) / 100));
      return { ...item, product, subtotal, gst, isRFQ };
    })
    .filter(Boolean);
}

function buildCartProductFallback(item) {
  return {
    slug: item.productSlug,
    id: item.productId ?? item.productSlug,
    name: item.productName ?? item.productSlug,
    brand: item.brand ?? "Bhavy Traders",
    brandSlug: item.brandSlug ?? "",
    categorySlug: item.categorySlug ?? "",
    categoryName: item.categoryName ?? "",
    imagePath: item.productImage,
    shortDescription: item.productName ?? "",
    specifications: [],
    moq: 1,
    unit: item.size ?? item.variantLabel ?? "PCS",
    gstRate: item.gstRate ?? 18,
    sku: item.sku,
    stockStatus: "In Stock"
  };
}

function CartClient({ recommendedProducts }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    queueMicrotask(async () => {
      setItems(hydrateCart(await getCartItems()));
    });
  }, []);

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const gst = items.reduce((sum, item) => sum + item.gst, 0);
    const shipping = subtotal > 0 ? 0 : 0;
    return { subtotal, gst, shipping, total: subtotal + gst + shipping };
  }, [items]);
  const hasRFQItem = items.some((item) => item.isRFQ);

  async function removeItem(id) {
    const nextItems = await removeCartItem(id);
    setItems(hydrateCart(nextItems));
  }

  async function changeQuantity(id, quantity) {
    const nextItems = await updateCartItemQuantity(id, quantity);
    setItems(hydrateCart(nextItems));
  }

  if (items.length === 0) {
    return (
      <div className="grid gap-6 py-8">
        <section className="section-frame rounded-[2.4rem] p-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--primary)]">Shopping Cart</p>
          <h1 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">Your cart is currently empty</h1>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/products">Browse Products</ButtonLink>
            <ButtonLink href="/request-quotation" variant="secondary">Request a Quote</ButtonLink>
          </div>
        </section>
        <Recommended products={recommendedProducts} />
      </div>
    );
  }

  return (
    <div className="grid gap-6 py-8 xl:grid-cols-[1.2fr_0.8fr]">
      <section className="section-frame rounded-[2.4rem] p-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--primary)]">Shopping Cart</p>
            <h1 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">Cart Review</h1>
          </div>
          <Link href="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
            <ArrowLeft className="h-4 w-4" />
            Continue shopping
          </Link>
        </div>
        <div className="mt-8 grid gap-5">
          {items.map((item) => (
            <article key={item.id ?? `${item.product.slug}-${item.variantLabel}-${item.fragrance ?? ""}`} className="rounded-[2rem] border border-[var(--border)] bg-white p-5 shadow-[0_12px_30px_rgba(11,61,145,0.06)]">
              <div className="grid gap-5 lg:grid-cols-[14rem_1fr_auto] lg:items-center">
                <ProductVisual product={item.product} compact className="min-h-[11rem]" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">{item.product.brand}</p>
                  <h2 className="mt-2 text-xl font-bold text-[var(--primary-deep)]">{item.productName ?? item.product.name}</h2>
                  <div className="mt-2 grid gap-1 text-sm leading-7 text-[var(--muted)]">
                    {item.fragrance ? <p>Fragrance: <span className="font-semibold text-[var(--foreground)]">{item.fragrance}</span></p> : null}
                    <p>Size: <span className="font-semibold text-[var(--foreground)]">{item.size ?? item.variantLabel}</span></p>
                    {item.packLabel ? <p>Pack: <span className="font-semibold text-[var(--foreground)]">{item.packLabel}</span></p> : null}
                    {item.sku ? <p>SKU: <span className="font-semibold text-[var(--foreground)]">{item.sku}</span></p> : null}
                  </div>
                  <p className="mt-3 text-sm text-[var(--foreground)]">Unit price: <span className="font-semibold">{item.isRFQ ? "RFQ Based" : formatCurrency(item.unitPrice)}</span></p>
                  {item.isRFQ ? <p className="mt-2 text-sm font-semibold text-[var(--muted)]">{RFQ_NOTE}</p> : null}
                </div>
                <div className="grid gap-3 text-right">
                  <div className="inline-flex items-center justify-end gap-2">
                    <button type="button" onClick={() => changeQuantity(item.id, item.quantity - 1)} className="h-9 w-9 rounded-[0.5rem] border border-[var(--border)] text-sm font-bold" aria-label="Decrease quantity">-</button>
                    <div className="min-w-14 rounded-[0.5rem] border border-[var(--border)] px-3 py-2 text-center text-sm font-semibold text-[var(--foreground)]">{item.quantity}</div>
                    <button type="button" onClick={() => changeQuantity(item.id, item.quantity + 1)} className="h-9 w-9 rounded-[0.5rem] border border-[var(--border)] text-sm font-bold" aria-label="Increase quantity">+</button>
                  </div>
                  <p className="text-xl font-black text-[var(--primary-deep)]">{item.isRFQ ? "RFQ Based" : formatCurrency(item.subtotal)}</p>
                  <button type="button" onClick={() => removeItem(item.id)} className="inline-flex items-center justify-end gap-2 text-sm font-bold text-rose-600">
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <aside className="section-frame rounded-[2.4rem] p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--primary)]">Order Summary</p>
        <div className="mt-6 grid gap-4 text-sm">
          <SummaryRow label="Subtotal" value={formatCurrency(totals.subtotal)} />
          <SummaryRow label="GST" value={formatCurrency(totals.gst)} />
          <SummaryRow label="Shipping" value={formatCurrency(totals.shipping)} />
          <div className="border-t border-[var(--border)] pt-4">
            <SummaryRow label="Total" value={formatCurrency(totals.total)} highlight />
          </div>
        </div>
        <div className="mt-8 grid gap-3">
          {hasRFQItem ? (
            <p className="rounded-[0.35rem] border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
              RFQ Based products must use Request Quote and cannot go through normal checkout.
            </p>
          ) : null}
          {!hasRFQItem ? <ButtonLink href="/checkout" className="justify-center rounded-[1rem] px-4 py-3">Proceed to Checkout</ButtonLink> : null}
          <ButtonLink href="/request-quotation" variant="secondary" className="justify-center rounded-[1rem] px-4 py-3">Convert to RFQ</ButtonLink>
        </div>
      </aside>
    </div>
  );
}

function Recommended({ products: recommendedProducts }) {
  return (
    <section className="table-panel rounded-[2rem] p-6">
      <h2 className="text-2xl font-black text-[var(--primary-deep)]">Recommended products</h2>
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {recommendedProducts.map((product) => (
          <article key={product.slug} className="rounded-[1.8rem] border border-[var(--border)] bg-white p-4">
            <ProductVisual product={product} compact className="min-h-[14rem]" />
            <h3 className="mt-4 text-lg font-bold text-[var(--primary-deep)]">{product.name}</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">{product.shortDescription}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function SummaryRow({ label, value, highlight = false }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={highlight ? "font-bold text-[var(--primary-deep)]" : "text-[var(--muted)]"}>{label}</span>
      <span className={highlight ? "text-xl font-black text-[var(--primary-deep)]" : "font-semibold text-[var(--foreground)]"}>{value}</span>
    </div>
  );
}

export {
  CartClient
};
