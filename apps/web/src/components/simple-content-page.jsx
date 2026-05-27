import { PageHero } from "@/components/page-hero";
function SimpleContentPage({
  eyebrow,
  title,
  description,
  sections
}) {
  return <div className="flex flex-col gap-6">
      <PageHero eyebrow={eyebrow} title={title} description={description} />
      <div className="grid gap-6 lg:grid-cols-3">
        {sections.map((section) => <article key={section.title} className="section-frame rounded-[2rem] p-6">
            <h2 className="text-2xl font-bold text-[var(--primary-deep)]">{section.title}</h2>
            <p className="mt-4 text-sm leading-7 text-[var(--muted)]">{section.body}</p>
          </article>)}
      </div>
    </div>;
}
export {
  SimpleContentPage
};
