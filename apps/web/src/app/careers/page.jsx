import { SimpleContentPage } from "@/components/simple-content-page";
import { contentPages } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "Careers",
  "Careers and hiring philosophy at Bhavy Traders."
);
function CareersPage() {
  const page = contentPages.careers;
  return <SimpleContentPage
    eyebrow="Careers"
    title={page.title}
    description={page.lead}
    sections={page.sections}
  />;
}
export {
  CareersPage as default,
  metadata
};
