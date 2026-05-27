import { blogPosts, brandProfiles, categories, products } from "@/lib/site-data";
import { siteUrl } from "@/lib/site-url";

function sitemap() {
  const staticRoutes = [
    "",
    "/about",
    "/products",
    "/brands",
    "/industries",
    "/clients",
    "/bulk-order",
    "/request-quotation",
    "/contact",
    "/support",
    "/careers",
    "/become-distributor",
    "/safety-training",
    "/certifications",
    "/blog",
    "/faq",
    "/terms",
    "/privacy",
    "/returns",
    "/login",
    "/register"
  ].map((url) => ({
    url: `${siteUrl}${url}`,
    lastModified: /* @__PURE__ */ new Date()
  }));
  return [
    ...staticRoutes,
    ...categories.map((category) => ({
      url: `${siteUrl}/categories/${category.slug}`,
      lastModified: /* @__PURE__ */ new Date()
    })),
    ...brandProfiles.map((brand) => ({
      url: `${siteUrl}/brands/${brand.slug}`,
      lastModified: /* @__PURE__ */ new Date()
    })),
    ...products.map((product) => ({
      url: `${siteUrl}/products/${product.slug}`,
      lastModified: /* @__PURE__ */ new Date()
    })),
    ...blogPosts.map((post) => ({
      url: `${siteUrl}/blog/${post.slug}`,
      lastModified: /* @__PURE__ */ new Date()
    }))
  ];
}
export {
  sitemap as default
};
