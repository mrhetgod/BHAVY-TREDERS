import { siteUrl } from "@/lib/site-url";

function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/"
    },
    sitemap: `${siteUrl}/sitemap.xml`
  };
}
export {
  robots as default
};
