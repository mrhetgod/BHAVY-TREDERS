import { SimpleContentPage } from "@/components/simple-content-page";
import { contentPages } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "Certifications & Compliance",
  "Documentation, GST alignment, and compliance support for industrial and institutional procurement."
);
function CertificationsPage() {
  const page = contentPages.certifications;
  return <SimpleContentPage
    eyebrow="Compliance"
    title={page.title}
    description={page.lead}
    sections={page.sections}
  />;
}
export {
  CertificationsPage as default,
  metadata
};
