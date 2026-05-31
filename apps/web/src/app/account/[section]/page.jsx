import { AccountSectionLive } from "@/components/account-live-panels";

const supportedSections = new Set([
  "support",
  "repeat-orders",
  "addresses",
  "cart",
  "wishlist",
  "bulk-orders",
  "inquiry",
  "security"
]);

async function AccountSectionPage({ params }) {
  const { section } = await params;

  if (!supportedSections.has(section)) {
    return null;
  }

  return <AccountSectionLive section={section} />;
}

export {
  AccountSectionPage as default
};
