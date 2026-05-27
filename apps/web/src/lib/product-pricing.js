import { parseStartingPrice } from "./utils";
import {
  RFQ_NOTE,
  buildVariant,
  buildVariantsFromProduct,
  getGstRateByRule,
  isRFQVariant,
  parsePriceValue
} from "./product-variants";

const productPriceOverrides = {
  "taski-ergodisc-floor-polisher": {
    variants: [{ label: "1 UNIT", unit: "unit", price: 42000, note: "Machine supply" }]
  },
  "schevaran-wet-dry-vacuum": {
    variants: [{ label: "1 UNIT", unit: "unit", price: 18500, note: "Commercial vacuum" }]
  },
  "dettol-hand-sanitizer-5l": {
    variants: [
      { label: "1 LTR", unit: "ltr", price: 250, note: "Trial refill", ltr: "1L", size: "Standard", flavor: "Original" },
      { label: "5 LTR", unit: "can", price: 1100, note: "Standard refill can", ltr: "5L", size: "Can", flavor: "Original" },
      { label: "20 LTR", unit: "can", price: 3900, note: "Bulk hygiene can", ltr: "20L", size: "Bulk Can", flavor: "Original" }
    ]
  },
  "bhavy-laundry-detergent-plus": {
    variants: [
      { label: "1 LTR", unit: "ltr", price: 250, note: "Trial pack", ltr: "1L", size: "Bottle", flavor: "Fresh" },
      { label: "5 LTR", unit: "can", price: 1100, note: "Small can", ltr: "5L", size: "Can", flavor: "Fresh" },
      { label: "20 LTR", unit: "can", price: 3900, note: "Institutional can", ltr: "20L", size: "Bulk Can", flavor: "Fresh" }
    ]
  },
  "dabur-sani-fresh-ultra-shine-toilet-cleaner": {
    variants: [
      { label: "500ml", price: 50, note: "Retail bottle" },
      { label: "5Ltr", price: 500, note: "Bulk can" }
    ]
  },
  "godrej-hit-spray": {
    variants: [
      { label: "200ml", price: 100, note: "Small aerosol" },
      { label: "400ml", price: 190, note: "Standard aerosol" },
      { label: "625ml", price: 280, note: "Large aerosol" }
    ]
  },
  "dettol-dettol-liquid-handwash": {
    variants: [
      { label: "175ml", price: 40, note: "Bottle" },
      { label: "650ml", price: 90, note: "Refill pack" },
      { label: "875ml", price: 120, note: "Value refill" },
      { label: "5Ltr", price: 600, note: "Bulk can" }
    ]
  },
  "roots-eze-mop-set": {
    variants: [
      { label: "50 CM", price: 900, note: "Mop set" },
      { label: "75 CM", price: 1050, note: "Mop set" },
      { label: "100 CM", price: 1150, note: "Mop set" }
    ]
  }
};

function buildProductPricing(product) {
  const override = productPriceOverrides[product.slug];
  if (override) {
    const variants = override.variants.map((variant, index) =>
      buildVariant({
        product,
        label: variant.label,
        price: variant.price,
        note: variant.note,
        idSuffix: index + 1,
        variantImage: variant.variantImage,
        sku: variant.sku,
        status: variant.status,
        flavor: variant.flavor ?? variant.fragrance ?? variant.variant,
        fragrance: variant.fragrance ?? variant.flavor ?? variant.variant,
        size: variant.size,
        ltr: variant.ltr,
        unit: variant.unit
      })
    );

    return {
      currency: "INR",
      mode: variants.some(isRFQVariant) ? "mixed" : "fixed",
      variants
    };
  }

  if (Array.isArray(product.variants) && product.variants.length > 0) {
    const variants = buildVariantsFromProduct(product);
    return {
      currency: "INR",
      mode: variants.every(isRFQVariant) ? "rfq" : variants.some(isRFQVariant) ? "mixed" : "fixed",
      variants
    };
  }

  const basePrice = parseStartingPrice(product.priceRange);
  if (!basePrice) {
    const variants = buildVariantsFromProduct(product, null);
    return {
      currency: "INR",
      mode: "rfq",
      variants
    };
  }

  const specText = (product.specifications ?? []).map((item) => `${item.label} ${item.value}`).join(" ").toLowerCase();
  const productText = `${product.name} ${product.shortDescription} ${(product.tags ?? []).join(" ")} ${specText}`.toLowerCase();

  if (productText.includes("powder") || productText.includes("kg")) {
    return {
      currency: "INR",
      mode: "fixed",
      variants: [
        buildVariant({ product, label: "1 KG", price: Math.round(basePrice * 0.24), note: "Trial pack", idSuffix: 1, flavor: "Standard" }),
        buildVariant({ product, label: "5 KG", price: basePrice, note: "Standard pack", idSuffix: 2, flavor: "Standard" }),
        buildVariant({ product, label: "25 KG", price: Math.round(basePrice * 4.45), note: "Bulk pack", idSuffix: 3, flavor: "Standard" })
      ]
    };
  }

  if (productText.includes("litre") || productText.includes("sanitizer") || product.categorySlug.includes("chemical")) {
    const isLargePack = productText.includes("20 litres");
    return {
      currency: "INR",
      mode: "fixed",
      variants: isLargePack
        ? [
            buildVariant({ product, label: "5 LTR", price: Math.round(basePrice * 0.32), note: "Small can", idSuffix: 1, flavor: "Standard" }),
            buildVariant({ product, label: "20 LTR", price: basePrice, note: "Standard can", idSuffix: 2, flavor: "Standard" })
          ]
        : [
            buildVariant({ product, label: "1 LTR", price: Math.max(250, Math.round(basePrice * 0.25)), note: "Trial bottle", idSuffix: 1, flavor: "Standard" }),
            buildVariant({ product, label: "5 LTR", price: basePrice, note: "Standard can", idSuffix: 2, flavor: "Standard" }),
            buildVariant({ product, label: "20 LTR", price: Math.round(basePrice * 3.55), note: "Bulk drum", idSuffix: 3, flavor: "Standard" })
          ]
    };
  }

  return {
    currency: "INR",
    mode: "fixed",
    variants: [
      buildVariant({
        product,
        label: `${product.moq} ${product.unit}`.toUpperCase(),
        price: basePrice,
        note: "MOQ pack",
        idSuffix: 1
      })
    ]
  };
}

function getDefaultVariant(product) {
  return product.pricing?.variants?.[0] ?? buildProductPricing(product).variants[0];
}

export {
  buildProductPricing,
  getDefaultVariant,
  getGstRateByRule,
  parsePriceValue,
  RFQ_NOTE,
  productPriceOverrides
};
