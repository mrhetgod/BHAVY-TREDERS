import { SimpleContentPage } from "@/components/simple-content-page";
import { contentPages } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "Safety & Training Services",
  "Safety and application training services aligned to hygiene and chemical supply operations."
);
function SafetyTrainingPage() {
  const page = contentPages.safety;
  return <SimpleContentPage
    eyebrow="Safety & Training"
    title={page.title}
    description={page.lead}
    sections={page.sections}
  />;
}
export {
  SafetyTrainingPage as default,
  metadata
};
