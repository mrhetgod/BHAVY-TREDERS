import { notFound } from "next/navigation";
import { blogPosts } from "@/lib/site-data";
function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}
async function BlogPostPage({
  params
}) {
  const { slug } = await params;
  const post = blogPosts.find((item) => item.slug === slug);
  if (!post) {
    notFound();
  }
  return <article className="section-frame mt-8 rounded-[2.5rem] px-6 py-12 sm:px-8 lg:px-12">
      <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[var(--primary)]">
        Knowledge Center
      </p>
      <h1 className="mt-4 max-w-4xl text-4xl font-black text-[var(--primary-deep)] sm:text-5xl">
        {post.title}
      </h1>
      <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)]">{post.excerpt}</p>
      <div className="mt-10 space-y-6 text-base leading-8 text-[var(--foreground)]">
        {post.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>
    </article>;
}
export {
  BlogPostPage as default,
  generateStaticParams
};
