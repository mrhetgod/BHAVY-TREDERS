function cn(...inputs) {
  return inputs
    .flatMap((input) => {
      if (!input) return [];
      if (Array.isArray(input)) return input;
      if (typeof input === "object") {
        return Object.entries(input)
          .filter(([, enabled]) => Boolean(enabled))
          .map(([className]) => className);
      }
      return [input];
    })
    .filter(Boolean)
    .join(" ");
}
function formatCurrency(value, options = {}) {
  const {
    minimumFractionDigits = 0,
    maximumFractionDigits = 2
  } = options;
  return `Rs. ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits,
    maximumFractionDigits
  }).format(value)}`;
}
function parseStartingPrice(priceRange) {
  const match = priceRange.match(/([\d,]+)/);
  if (!match) {
    return null;
  }
  return Number.parseInt(match[1].replace(/,/g, ""), 10);
}
function slugToLabel(value) {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
function labelToSlug(value) {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
export {
  cn,
  formatCurrency,
  labelToSlug,
  parseStartingPrice,
  slugToLabel
};
