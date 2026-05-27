import Link from "next/link";
function NotFound() {
  return <section className="section-frame mt-8 rounded-[2.5rem] p-10 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[var(--primary)]">
        Page not found
      </p>
      <h1 className="mt-4 text-4xl font-black text-[var(--primary-deep)]">
        The requested page does not exist.
      </h1>
      <p className="mt-4 text-[var(--muted)]">
        Head back to the Bhavy Traders home page or browse the product catalog.
      </p>
      <div className="mt-8 flex justify-center gap-4">
        <Link
    href="/"
    className="rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-bold text-white"
  >
          Go Home
        </Link>
        <Link
    href="/products"
    className="rounded-full border border-[var(--border)] bg-white px-5 py-3 text-sm font-bold text-[var(--primary)]"
  >
          Browse Catalog
        </Link>
      </div>
    </section>;
}
export {
  NotFound as default
};
