import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { blogPosts } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "Blog / Knowledge Center",
  "Knowledge center for procurement, hygiene systems, industrial chemicals, and institutional operations."
);
function BlogPage() {
  return <div className="flex flex-col gap-6">
      <PageHero
    eyebrow="Knowledge Center"
    title="Content that supports real buying, training, and facility decisions."
    description="The blog structure is ready for SEO, educational content, buyer enablement, and sector-specific hygiene guidance."
  />
      <div className="grid gap-6 lg:grid-cols-3">
        {blogPosts.map((post) => <Link key={post.slug} href={`/blog/${post.slug}`} className="section-frame rounded-[2rem] p-6 transition hover:-translate-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[var(--primary)]">
              Industry article
            </p>
            <h2 className="mt-4 text-2xl font-bold text-[var(--primary-deep)]">{post.title}</h2>
            <p className="mt-4 text-sm leading-7 text-[var(--muted)]">{post.excerpt}</p>
          </Link>)}
      </div>
    </div>;
}
export {
  BlogPage as default,
  metadata
};
