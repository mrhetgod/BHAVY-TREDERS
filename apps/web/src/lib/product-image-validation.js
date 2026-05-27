const PLACEHOLDER_IMAGE_PATTERN = /placeholder|default|coming-soon|no-image|sample/i;
const PACK_SIZE_PATTERN = /\b\d+(?:\.\d+)?\s*(ml|ltr|ltrs|litre|liter|l|kg|gm|gsm|g|cm|mm|mtr|meter|metre|inch|in|pcs|piece|ply|roll|pack|ltr\.?)\b/gi;
const GENERIC_PRODUCT_WORDS = new Set([
  "and",
  "for",
  "with",
  "the",
  "product",
  "range",
  "standard",
  "professional",
  "commercial"
]);

function normalizeProductLine(product) {
  const brand = product.brand ?? "";
  const text = `${product.name ?? ""} ${product.categorySlug ?? ""}`
    .toLowerCase()
    .replace(brand.toLowerCase(), "")
    .replace(PACK_SIZE_PATTERN, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  return text
    .split(/\s+/)
    .filter((token) => token && !GENERIC_PRODUCT_WORDS.has(token))
    .slice(0, 4)
    .join(" ");
}

export function getProductImageWarnings(products) {
  const warnings = [];
  const imageGroups = new Map();

  for (const product of products) {
    const imagePath = product.imagePath ?? product.imageUrl ?? "";

    if (!imagePath) {
      warnings.push({
        type: "missing_image",
        productSlug: product.slug,
        message: "Product image path is blank."
      });
      continue;
    }

    if (PLACEHOLDER_IMAGE_PATTERN.test(imagePath)) {
      warnings.push({
        type: "placeholder_image",
        productSlug: product.slug,
        imagePath,
        message: "Product is using a placeholder-style image path."
      });
    }

    const group = imageGroups.get(imagePath) ?? [];
    group.push(product);
    imageGroups.set(imagePath, group);
  }

  for (const [imagePath, group] of imageGroups.entries()) {
    if (group.length < 2) continue;

    const brandCount = new Set(group.map((product) => product.brandSlug ?? product.brand)).size;
    const productLineCount = new Set(group.map(normalizeProductLine)).size;
    const looksUnrelated = brandCount > 1 || productLineCount > 4 || group.length > 12;

    if (!looksUnrelated) continue;

    warnings.push({
      type: "duplicate_image_review",
      imagePath,
      count: group.length,
      sampleProductSlugs: group.slice(0, 12).map((product) => product.slug),
      message: "Same image is assigned to many products; confirm it is a valid shared product-line or variant image."
    });
  }

  return warnings;
}
