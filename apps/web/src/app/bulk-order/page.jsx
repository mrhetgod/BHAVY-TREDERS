import { BulkOrderForm } from "@/components/bulk-order-form";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "Bulk Orders",
  "Raise bulk order inquiries for institutional and industrial supply requirements."
);
function BulkOrderPage() {
  return <div className="flex flex-col gap-6">
      <PageHero
    eyebrow="Bulk Orders"
    title="High-volume procurement flow for operational buyers."
    description="For monthly consumption, multi-site delivery plans, housekeeping contracts, paper programs, and institutional chemical replenishment."
  />
      <BulkOrderForm />
    </div>;
}
export {
  BulkOrderPage as default,
  metadata
};
