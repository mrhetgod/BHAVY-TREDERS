import { getCategory } from "@/lib/site-data";
import { buildVariant, RFQ_NOTE } from "@/lib/product-variants";

function normalizeStockStatus(status) {
  const value = String(status ?? "").replace(/_/g, " ").toLowerCase();
  if (value.includes("out")) return "Out of Stock";
  if (value.includes("low")) return "Low Stock";
  if (value.includes("made")) return "Made to Order";
  return "In Stock";
}

function normalizeArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeSpecifications(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (typeof item === "string") {
      return { label: "Detail", value: item };
    }
    return {
      label: item.label ?? item.name ?? "Detail",
      value: item.value ?? item.text ?? ""
    };
  });
}

function normalizeApiProduct(product) {
  const category = product.category ?? getCategory(product.categorySlug);
  const brand = product.brand;
  const brandSlug = brand?.slug ?? product.brandSlug ?? "";
  const categorySlug = category?.slug ?? product.categorySlug ?? "";
  const specifications = normalizeSpecifications(product.specifications);
  const stockStatus = normalizeStockStatus(product.stockStatus);
  const unitPrice = product.sellingPrice ?? product.priceMin ?? null;
  const rawVariants = Array.isArray(product.variants) ? product.variants : [];
  const variants = rawVariants.length > 0
    ? rawVariants.map((variant, index) => ({
        ...variant,
        id: variant.id ?? variant.variantId ?? `${product.slug}-${index}`,
        variantId: variant.variantId ?? variant.id ?? `${product.slug}-${index}`,
        label: variant.label ?? variant.size ?? variant.ltr ?? product.unit,
        price: variant.price === undefined ? unitPrice : variant.price,
        priceType: variant.price === null || variant.price === undefined ? "rfq" : variant.priceType,
        gstRate: variant.gstRate ?? product.gstRate,
        sku: variant.sku ?? product.sku
      }))
    : [
        unitPrice === null || Number(unitPrice) === 0
          ? buildVariant({
              product,
              label: product.unit ?? "Standard",
              price: null,
              note: product.dealerPriceNotes ?? RFQ_NOTE,
              unit: product.unit ?? "PCS",
              sku: product.sku
            })
          : buildVariant({
              product,
              label: product.unit ?? "Standard",
              price: Number(unitPrice),
              gstRate: product.gstRate ?? 18,
              unit: product.unit ?? "PCS",
              sku: product.sku
            })
      ];

  return {
    ...product,
    brand: brand?.name ?? product.brand ?? "Bhavy Traders",
    brandSlug,
    brandLogoPath: brand?.logoPath,
    categorySlug,
    categoryName: category?.name ?? product.categoryName ?? categorySlug,
    imagePath: product.imagePath,
    stockStatus,
    currentStock: product.currentStock ?? product.availableStock,
    availableStock: product.availableStock ?? product.currentStock,
    shortDescription: product.shortDescription ?? "",
    overview: product.overview ?? product.shortDescription ?? "",
    warehouse: product.primaryWarehouse?.name ?? product.warehouse ?? "Ahmedabad Main Warehouse",
    tags: normalizeArray(product.tags),
    features: normalizeArray(product.features),
    documents: normalizeArray(product.documents),
    industry: normalizeArray(product.industries ?? product.industry),
    useCase: normalizeArray(product.useCases ?? product.useCase),
    specifications,
    related: normalizeArray(product.related),
    moq: product.moq ?? 1,
    unit: product.unit ?? "PCS",
    gstRate: product.gstRate ?? 18,
    priceRange:
      unitPrice === null || Number(unitPrice) === 0
        ? "RFQ Based"
        : `Rs. ${Number(unitPrice).toLocaleString("en-IN")}`,
    pricing: {
      mode: unitPrice === null || Number(unitPrice) === 0 ? "rfq" : "priced",
      variants
    }
  };
}

export {
  normalizeApiProduct
};
