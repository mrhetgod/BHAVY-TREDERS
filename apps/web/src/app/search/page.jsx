import { SearchExperience } from "@/components/search-experience";
import { pageMetadata } from "@/lib/seo";

const metadata = pageMetadata(
  "Search Products",
  "Live search for products, brands, and use cases across the Bhavy Traders catalog."
);

function SearchPage() {
  return <SearchExperience />;
}

export {
  SearchPage as default,
  metadata
};
