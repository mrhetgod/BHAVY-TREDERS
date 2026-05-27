import { PageHero } from "@/components/page-hero";
import { legalPages } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata("Privacy Policy", "Privacy policy for Bhavy Traders platform, account data, and procurement workflows.");
function PrivacyPage() {
  const page = legalPages.privacy;
  return <div className="flex flex-col gap-6">
      <PageHero eyebrow="Legal" title={page.title} description="How business and user information is handled inside the Bhavy Traders platform." />
      <div className="grid gap-4">
        {page.items.map((item) => <div key={item} className="section-frame rounded-[1.8rem] p-5 text-sm leading-7 text-[var(--muted)]">
            {item}
          </div>)}
      </div>
    </div>;
}
export {
  PrivacyPage as default,
  metadata
};
