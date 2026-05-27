const catalogAssetBaseUrl = (
  process.env.NEXT_PUBLIC_CATALOG_ASSET_BASE_URL ??
  process.env.CATALOG_ASSET_BASE_URL
)?.replace(/\/+$/, "");

function resolveCatalogHref(href) {
  if (!href || !catalogAssetBaseUrl || !href.startsWith("/catalogs/")) {
    return href;
  }

  const objectPath = href
    .replace(/^\/catalogs\//, "")
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${catalogAssetBaseUrl}/${objectPath}`;
}

function resolveCatalogLinks(links = []) {
  return links.map((link) => ({
    ...link,
    href: resolveCatalogHref(link.href)
  }));
}

export {
  resolveCatalogHref,
  resolveCatalogLinks
};
