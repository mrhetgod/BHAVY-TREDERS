import Image from "next/image";
import { ButtonLink } from "@/components/button-link";
function PageHero({
  eyebrow,
  title,
  description,
  ctaLabel = "Request a Quote",
  ctaHref = "/request-quotation",
  imagePath = null,
  imageAlt = title
}) {
  return <section className="section-frame mt-8 rounded-[0.35rem] px-6 py-12 sm:px-8 lg:px-12">
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.32em] text-[var(--primary)]">
            {eyebrow}
          </p>
          <h1 className="mt-4 max-w-4xl text-4xl font-black text-black sm:text-5xl">
            {title}
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)]">
            {description}
          </p>
          <div className="mt-8">
            <ButtonLink href={ctaHref}>{ctaLabel}</ButtonLink>
          </div>
        </div>
        {imagePath ? (
          <div className="relative min-h-[22rem] overflow-hidden rounded-[0.25rem] bg-black shadow-[0_24px_55px_rgba(0,0,0,0.18)]">
            <Image
              src={imagePath}
              alt={imageAlt}
              fill
              className="object-contain p-0"
              sizes="(max-width: 1024px) 100vw, 34vw"
            />
          </div>
        ) : (
          <div className="rounded-[0.25rem] border border-black bg-black p-8 text-white shadow-[0_24px_55px_rgba(0,0,0,0.18)]">
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[var(--accent)]">
              Enterprise Highlights
            </p>
            <div className="mt-5 space-y-5 text-sm leading-7 text-white/78">
              <p>Role-based procurement for customers, dealers, sales teams, and administrators.</p>
              <p>GST-ready ordering, RFQs, quote approvals, invoice center, and delivery workflows.</p>
              <p>Catalog designed for industrial, hospitality, healthcare, and institutional operations.</p>
            </div>
          </div>
        )}
      </div>
    </section>;
}
export {
  PageHero
};
