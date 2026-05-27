function SectionHeading({
  eyebrow,
  title,
  description
}) {
  return <div className="max-w-3xl">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[var(--primary)]">
        {eyebrow}
      </p>
      <h2 className="mt-4 text-3xl font-extrabold text-[var(--primary-deep)] sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-lg leading-8 text-[var(--muted)]">{description}</p>
    </div>;
}
export {
  SectionHeading
};
