import { formatCurrency, labelToSlug } from "./utils";

const RFQ_NOTE = "RFQ based buy product";

const rfqTokens = new Set(["", "-", "rfq", "rfq based", "request quote", "null"]);

function normalizeUnit(value = "") {
  const text = String(value).trim().toLowerCase();

  if (/ml|millilitre|milliliter/.test(text)) return "ml";
  if (/ltr|litre|liter|\bl\b/.test(text)) return "ltr";
  if (/gm|gram|g\b/.test(text)) return "gm";
  if (/kg|kilogram/.test(text)) return "kg";
  if (/cm|centimeter/.test(text)) return "cm";
  if (/inch|inches|\bin\b/.test(text)) return "inch";
  if (/pc|pcs|piece|unit/.test(text)) return "pc";
  if (/pack|sachet|bag|tube|bottle|can|roll|pair|set/.test(text)) return "pack";
  return "standard";
}

function parseVariantLabel(label = "Standard") {
  const cleanLabel = String(label).trim() || "Standard";
  const match = cleanLabel.match(/(\d+(?:\.\d+)?)/);
  return {
    label: cleanLabel,
    unitType: normalizeUnit(cleanLabel),
    sizeValue: match ? Number(match[1]) : null
  };
}

function parsePriceValue(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;

  const text = String(value).trim().toLowerCase();
  if (rfqTokens.has(text)) return null;

  const match = text.match(/[\d,]+(?:\.\d+)?/);
  return match ? Number(match[0].replace(/,/g, "")) : null;
}

function isRFQVariant(variant) {
  return variant?.priceType === "rfq" || variant?.price === null || variant?.price === undefined;
}

function getDisplayPrice(variant, { withLabel = false } = {}) {
  if (isRFQVariant(variant)) {
    return withLabel ? "Price: RFQ Based" : "RFQ Based";
  }

  return formatCurrency(variant.price);
}

function getGstRateByRule(product = {}, variant = null) {
  if (variant?.gstRate !== undefined && variant?.gstRate !== null) {
    return variant.gstRate;
  }

  const text = `${product.name ?? ""} ${product.categorySlug ?? ""} ${product.unit ?? ""}`.toLowerCase();
  if (/broom|kharata/.test(text)) return 0;
  if (/duster/.test(text)) return 5;
  if (/chemical|cleaner|phenyl|detergent|mop|tool|brush|wiper|scrub|squeegee|machine|vacuum/.test(text)) return 18;
  return product.gstRate ?? 18;
}

function splitOptionLabels(value) {
  const text = String(value ?? "").trim();
  if (!text || /^standard$/i.test(text)) return ["Standard"];

  return text
    .split(/\s*(?:,|\/|\|)\s*/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildVariant({
  product,
  label,
  price,
  note,
  idSuffix,
  variantImage = null,
  sku = null,
  status = null,
  flavor = null,
  fragrance = null,
  size = null,
  ltr = null,
  unit = null
}) {
  const parsed = parseVariantLabel(label);
  const normalizedPrice = parsePriceValue(price);
  const priceType = normalizedPrice === null ? "rfq" : "fixed";
  const variantId = labelToSlug(`${product.slug}-${idSuffix ?? parsed.label}`);
  const normalizedFragrance = fragrance ?? flavor ?? null;
  const normalizedSize = size ?? ltr ?? parsed.label;

  return {
    id: variantId,
    variantId,
    label: parsed.label,
    size: normalizedSize,
    sizeLabel: parsed.label,
    fragrance: normalizedFragrance,
    unitType: parsed.unitType,
    unit: unit ?? parsed.unitType,
    sizeValue: parsed.sizeValue,
    price: normalizedPrice,
    priceType,
    gstRate: getGstRateByRule(product),
    stockStatus: status ?? product.stockStatus,
    status: status ?? product.stockStatus,
    variantImage,
    sku: sku ?? `${product.sku}-${String(idSuffix ?? parsed.label).toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 10)}`,
    note: priceType === "rfq" ? RFQ_NOTE : note ?? product.dealerPrice ?? "Fixed price variant",
    flavor: normalizedFragrance
  };
}

function buildVariantsFromProduct(product, basePrice = null) {
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    return product.variants.map((variant, index) =>
      buildVariant({
        product,
        label: variant.label,
        price: variant.price,
        note: variant.note,
        idSuffix: variant.variantId ?? variant.id ?? index + 1,
        variantImage: variant.variantImage,
        sku: variant.sku,
        status: variant.stockStatus ?? variant.status,
        flavor: variant.flavor ?? variant.fragrance ?? variant.variant,
        fragrance: variant.fragrance ?? variant.flavor ?? variant.variant,
        size: variant.size,
        ltr: variant.ltr,
        unit: variant.unit
      })
    );
  }

  const packSpec = (product.specifications ?? []).find((item) =>
    /size|pack|option|variant|capacity|width|content/i.test(item.label)
  );
  const optionLabels = splitOptionLabels(packSpec?.value ?? `${product.moq ?? 1} ${product.unit ?? "unit"}`);
  const parsedBasePrice = parsePriceValue(basePrice);

  return optionLabels.map((label, index) =>
    buildVariant({
      product,
      label,
      price: parsedBasePrice === null ? null : index === 0 ? parsedBasePrice : null,
      note: parsedBasePrice === null ? RFQ_NOTE : index === 0 ? "Fixed price variant" : RFQ_NOTE,
      idSuffix: index + 1
    })
  );
}

function getSelectedVariant(product, variantIdOrLabel = null) {
  const variants = product?.pricing?.variants ?? product?.variants ?? [];
  if (variants.length === 0) return null;

  return (
    variants.find((variant) => variant.variantId === variantIdOrLabel || variant.id === variantIdOrLabel || variant.label === variantIdOrLabel) ??
    variants[0]
  );
}

export {
  RFQ_NOTE,
  buildVariant,
  buildVariantsFromProduct,
  getDisplayPrice,
  getGstRateByRule,
  getSelectedVariant,
  isRFQVariant,
  normalizeUnit,
  parsePriceValue,
  parseVariantLabel,
  splitOptionLabels
};
