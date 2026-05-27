const configuredSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";

const siteUrl = configuredSiteUrl.replace(/\/+$/, "");

export {
  siteUrl
};
