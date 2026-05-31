"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CircleHelp, Heart, PackageCheck, ShieldCheck } from "lucide-react";
import { addCartItem, getCurrentUser, toggleWishlistItem } from "@/lib/customer-store";
import { apiUrl } from "@/lib/api-url";
import { getDisplayPrice, isRFQVariant } from "@/lib/product-variants";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/components/toast-provider";
import { TurnstileField, validateTurnstileBeforeSubmit } from "@/components/turnstile-field";

function ProductPurchasePanel({ product, brand }) {
  const toast = useToast();
  const variants = useMemo(() => product.pricing?.variants ?? [], [product]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quantity, setQuantity] = useState(Math.max(1, product.moq));
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [notifyContact, setNotifyContact] = useState("");
  const [notifyName, setNotifyName] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [challengeKey, setChallengeKey] = useState(0);
  const selected = variants[selectedIndex] ?? variants[0];
  const sizeOptions = useMemo(() => uniqueValues(variants.map((variant) => getVariantSize(variant))), [variants]);
  const fragranceOptions = useMemo(() => uniqueValues(variants.map((variant) => getVariantFragrance(variant)).filter(Boolean)), [variants]);
  const showSizeSelector = sizeOptions.length > 1 || variants.length > 1;
  const showFragranceSelector = fragranceOptions.length > 0 && !(fragranceOptions.length === 1 && fragranceOptions[0] === "Standard");
  const unitPrice = selected?.price;
  const selectedIsRFQ = isRFQVariant(selected);
  const subtotal = unitPrice ? unitPrice * quantity : null;
  const gstRate = selected?.gstRate ?? product.gstRate;
  const gst = subtotal ? Math.round(subtotal * (gstRate / 100)) : null;
  const total = subtotal && gst ? subtotal + gst : null;
  const hasLiveStock = product.currentStock !== undefined || product.availableStock !== undefined;
  const availableStock = hasLiveStock ? Number(product.currentStock ?? product.availableStock ?? 0) : null;
  const outOfStock = product.stockStatus === "OUT_OF_STOCK" || product.stockStatus === "Out of Stock" || availableStock === 0;

  async function requireLogin() {
    if (await getCurrentUser()) {
      return true;
    }

    window.location.href = `/login?next=/products/${product.slug}`;
    return false;
  }

  async function handleAddToCart() {
    setError(null);
    setMessage(null);

    if (showFragranceSelector && !getVariantFragrance(selected)) {
      setError("Please select fragrance");
      return;
    }

    if (showSizeSelector && !getVariantSize(selected)) {
      setError("Please select size");
      return;
    }

    if (!quantity || quantity < 1) {
      setError("Please enter a valid quantity");
      setQuantity(1);
      return;
    }

    if (!selectedIsRFQ && outOfStock) {
      setError("This product is out of stock. Use Notify Me or Bulk Order.");
      return;
    }

    if (!selectedIsRFQ && availableStock !== null && availableStock > 0 && quantity > availableStock) {
      setError(`Only ${availableStock} stock available for normal checkout. Use Bulk Order for higher quantity.`);
      return;
    }

    if (selectedIsRFQ) {
      window.location.href = `/request-quotation?product=${product.slug}&variant=${selected?.variantId ?? selected?.id ?? ""}`;
      return;
    }

    await addCartItem({
      productSlug: product.slug,
      productId: product.id ?? product.slug,
      productName: product.name,
      productImage: selected.variantImage ?? product.imagePath,
      brand: product.brand,
      brandSlug: product.brandSlug,
      categorySlug: product.categorySlug,
      categoryName: product.categoryName,
      variantId: selected.variantId ?? selected.id,
      variantLabel: getCartVariantLabel(selected),
      size: getVariantSize(selected),
      fragrance: getVariantFragrance(selected),
      packLabel: selected.note,
      quantity,
      unitPrice,
      gstRate,
      sku: selected.sku ?? product.sku
    });
    setMessage("Added to cart. You can checkout now or keep shopping.");
    toast.show("Added to cart.", "success");
  }

  async function handleNotifyMe() {
    setError(null);
    setMessage(null);
    const currentUser = await getCurrentUser();
    const contact = notifyContact.trim();

    if (!currentUser && !contact) {
      setError("Enter a phone number or email so we can notify you when stock returns.");
      return;
    }
    const turnstileCheck = validateTurnstileBeforeSubmit(turnstileToken);
    if (!turnstileCheck.ok) {
      setError(turnstileCheck.message);
      toast.show(turnstileCheck.message, "error");
      return;
    }

    const response = await fetch(apiUrl("/public/notify-me"), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: product.id ?? product.slug,
        name: currentUser?.fullName ?? (notifyName.trim() || undefined),
        email: currentUser?.email ?? (contact.includes("@") ? contact : undefined),
        phone: currentUser?.phone ?? (!contact.includes("@") ? contact : undefined),
        message: `Notify me when ${product.name} is back in stock.`,
        turnstileToken: turnstileToken || undefined
      })
    });

    if (!response.ok) {
      setError("Notify request could not be saved right now. Please try again.");
      toast.show("Notify request could not be saved.", "error");
      setTurnstileToken("");
      setChallengeKey((value) => value + 1);
      return;
    }

    setMessage("We will notify you when this product is back in stock.");
    toast.show("We will notify you when this product is back in stock.", "success");
    setTurnstileToken("");
    setChallengeKey((value) => value + 1);
  }

  async function handleWishlist() {
    if (!(await requireLogin())) {
      return;
    }

    await toggleWishlistItem(product.slug);
    setMessage("Wishlist updated in your profile.");
  }

  return (
    <aside className="section-frame rounded-[0.35rem] p-6 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">Variant Price</p>
          <p className="mt-2 text-3xl font-black text-black">
            {getDisplayPrice(selected, { withLabel: selectedIsRFQ })}
          </p>
          {selectedIsRFQ ? <p className="mt-1 text-sm font-semibold text-[var(--muted)]">{selected?.note}</p> : null}
          <p className="mt-1 text-sm text-[var(--muted)]">
            Updates live when pack size or quantity changes.
          </p>
        </div>
        <div className="rounded-[0.25rem] border border-black/15 bg-white px-3 py-2 text-xs font-bold text-black">
          GST {gstRate}%
        </div>
      </div>

      <div className="mt-6">
        <p className="text-sm font-bold text-black">Select size / pack option</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {variants.map((variant, index) => (
            <button
              key={variant.label}
              type="button"
              onClick={() => setSelectedIndex(index)}
              className={`rounded-[0.25rem] border px-4 py-3 text-left transition ${
                selectedIndex === index
                  ? "border-black bg-[#fff7dc] text-black"
                  : "border-black/10 bg-white text-black"
              }`}
            >
              <span className="block text-sm font-black">{variant.label}</span>
              <span className="mt-1 block text-xs text-[var(--muted)]">{variant.note}</span>
            </button>
          ))}
        </div>
      </div>

      {showSizeSelector || showFragranceSelector ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {showSizeSelector ? (
            <VariantSelect
              label="Size / ML / LTR"
              value={getVariantSize(selected)}
              options={sizeOptions}
              onChange={(value) => updateVariant({ size: value })}
            />
          ) : null}
          {showFragranceSelector ? (
            <VariantSelect
              label="Fragrance"
              value={getVariantFragrance(selected)}
              options={fragranceOptions}
              onChange={(value) => updateVariant({ fragrance: value })}
            />
          ) : null}
        </div>
      ) : null}

      <label className="mt-5 block">
        <span className="text-sm font-bold text-black">Order quantity</span>
        <input
          type="number"
          min={1}
          value={quantity}
          onChange={(event) => setQuantity(Math.max(1, Number(event.target.value) || 1))}
          className="mt-2 w-full rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm font-semibold outline-none focus:border-black"
        />
      </label>

      <div className="mt-5 rounded-[0.25rem] border border-black/10 bg-white p-4 text-sm">
        <Row label="Product MRP" value={subtotal ? formatCurrency(subtotal) : "RFQ based"} />
        <Row label={`GST (${gstRate}%)`} value={gst ? formatCurrency(gst) : "Calculated in quote"} />
        <div className="mt-3 border-t border-black/10 pt-3">
          <Row label="Live Total" value={total ? formatCurrency(total) : "Request quote"} strong />
        </div>
      </div>

      <div className="mt-5 space-y-2 text-sm leading-7 text-[var(--muted)]">
        <p>MOQ: <span className="font-semibold text-[var(--foreground)]">{product.moq} {product.unit}</span></p>
        <p>Warehouse: <span className="font-semibold text-[var(--foreground)]">{product.warehouse}</span></p>
        <p>Selected size: <span className="font-semibold text-[var(--foreground)]">{getVariantSize(selected)}</span></p>
        {getVariantFragrance(selected) ? (
          <p>Fragrance: <span className="font-semibold text-[var(--foreground)]">{getVariantFragrance(selected)}</span></p>
        ) : null}
        <p>SKU: <span className="font-semibold text-[var(--foreground)]">{selected?.sku ?? product.sku}</span></p>
        <p>Availability: <span className="font-semibold text-[var(--foreground)]">{outOfStock ? "Out of Stock" : selected?.stockStatus ?? product.stockStatus}</span></p>
        {availableStock !== null ? <p>Available stock: <span className="font-semibold text-[var(--foreground)]">{availableStock}</span></p> : null}
      </div>

      <div className="mt-5 grid gap-3">
        {outOfStock && !selectedIsRFQ ? (
          <div className="grid gap-2">
            <input
              value={notifyName}
              onChange={(event) => setNotifyName(event.target.value)}
              className="rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm outline-none focus:border-black"
              placeholder="Your name"
            />
            <input
              value={notifyContact}
              onChange={(event) => setNotifyContact(event.target.value)}
              className="rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm outline-none focus:border-black"
              placeholder="Phone or email for stock alert"
            />
            <TurnstileField key={challengeKey} action="notify-me" onToken={setTurnstileToken} />
            <button type="button" onClick={handleNotifyMe} className="inline-flex items-center justify-center gap-2 rounded-[0.25rem] bg-[var(--accent)] px-4 py-3 text-sm font-bold text-black transition hover:bg-[#ffc928]">
              <PackageCheck className="h-4 w-4" />
              Notify Me
            </button>
          </div>
        ) : (
          <button type="button" onClick={handleAddToCart} className="inline-flex items-center justify-center gap-2 rounded-[0.25rem] bg-[var(--accent)] px-4 py-3 text-sm font-bold text-black transition hover:bg-[#ffc928]">
            <PackageCheck className="h-4 w-4" />
            {selectedIsRFQ ? "Request Quote" : "Add to Cart"}
          </button>
        )}
        <button type="button" onClick={handleWishlist} className="inline-flex items-center justify-center gap-2 rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm font-bold text-black transition hover:border-black">
          <Heart className="h-4 w-4" />
          Wishlist
        </button>
        <Link href="/request-quotation" className="inline-flex items-center justify-center gap-2 rounded-[0.25rem] border border-black/15 bg-black px-4 py-3 text-sm font-bold text-white transition hover:bg-black/85">
          Request a Quote
        </Link>
        <Link href={`/bulk-order?product=${product.slug}`} className="inline-flex items-center justify-center gap-2 rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm font-bold text-black transition hover:border-black">
          Bulk Order
        </Link>
        {brand ? (
          <Link href={`/brands/${brand.slug}`} className="inline-flex items-center justify-center rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm font-bold text-black transition hover:border-black">
            View Brand Page
          </Link>
        ) : null}
      </div>
      {error ? <p className="mt-4 text-sm font-semibold text-rose-700">{error}</p> : null}
      {message ? <p className="mt-4 text-sm font-semibold text-emerald-700">{message}</p> : null}

      <div className="mt-5 grid gap-3 border-t border-black/10 pt-5 text-sm">
        <div className="flex items-center gap-3 text-[var(--foreground)]">
          <ShieldCheck className="h-4 w-4 text-[var(--primary)]" />
          Original products with GST invoice support
        </div>
        <div className="flex items-center gap-3 text-[var(--foreground)]">
          <CircleHelp className="h-4 w-4 text-[var(--primary)]" />
          Pack-size pricing is visible before quote/order
        </div>
      </div>
    </aside>
  );

  function updateVariant(nextSelection) {
    const nextSize = nextSelection.size ?? getVariantSize(selected);
    const nextFragrance = nextSelection.fragrance ?? getVariantFragrance(selected);
    const nextIndex = variants.findIndex((variant) =>
      getVariantSize(variant) === nextSize &&
      (!showFragranceSelector || getVariantFragrance(variant) === nextFragrance)
    );

    if (nextIndex >= 0) {
      setSelectedIndex(nextIndex);
      setError(null);
      return;
    }

    const fallbackIndex = variants.findIndex((variant) =>
      nextSelection.size ? getVariantSize(variant) === nextSelection.size : getVariantFragrance(variant) === nextSelection.fragrance
    );

    if (fallbackIndex >= 0) {
      setSelectedIndex(fallbackIndex);
      setError(null);
    }
  }
}

function uniqueValues(values) {
  return Array.from(new Set(values.filter(Boolean)));
}

function getVariantSize(variant) {
  return variant?.sizeLabel ?? variant?.size ?? variant?.ltr ?? variant?.label ?? "";
}

function getVariantFragrance(variant) {
  return variant?.fragrance ?? variant?.flavor ?? "";
}

function getCartVariantLabel(variant) {
  const size = getVariantSize(variant);
  const fragrance = getVariantFragrance(variant);
  return fragrance ? `${size} - ${fragrance}` : size;
}

function VariantSelect({ label, value, options, onChange }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-[0.25rem] border border-black/15 bg-white px-3 py-3 text-sm font-semibold text-black outline-none focus:border-black"
      >
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

function Row({ label, value, strong = false }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={strong ? "font-bold text-black" : "text-[var(--muted)]"}>{label}</span>
      <span className={strong ? "text-lg font-black text-black" : "font-semibold text-black"}>{value}</span>
    </div>
  );
}

export {
  ProductPurchasePanel
};
