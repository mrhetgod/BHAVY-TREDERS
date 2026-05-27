"use client";

import Link from "next/link";

function ErrorPage({ reset }) {
  return (
    <section className="section-frame mt-8 rounded-[0.35rem] p-10 text-center">
      <h1 className="text-3xl font-black">Something went wrong.</h1>
      <p className="mt-4 text-sm text-[var(--muted)]">We could not load this page. Please try again.</p>
      <div className="mt-7 flex justify-center gap-3">
        <button type="button" onClick={() => reset()} className="rounded-[0.35rem] bg-black px-5 py-3 text-sm font-bold text-white">Try Again</button>
        <Link href="/" className="rounded-[0.35rem] border border-black/15 px-5 py-3 text-sm font-bold">Go Home</Link>
      </div>
    </section>
  );
}

export default ErrorPage;
