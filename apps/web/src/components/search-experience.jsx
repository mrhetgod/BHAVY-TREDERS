"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { products as staticProducts } from "@/lib/site-data";
import { apiUrl } from "@/lib/api-url";
import { normalizeApiProduct } from "@/lib/product-api-normalizer";

function SearchExperience() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [catalogProducts, setCatalogProducts] = useState(staticProducts);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const response = await fetch(apiUrl("/public/products"), {
          cache: "no-store"
        });
        if (!response.ok) return;

        const apiProducts = await response.json();
        if (active && Array.isArray(apiProducts)) {
          setCatalogProducts(apiProducts.map(normalizeApiProduct));
        }
      } catch {
        if (active) {
          setCatalogProducts(staticProducts);
        }
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) {
      return catalogProducts.slice(0, 8);
    }

    return catalogProducts.filter((product) =>
      [
        product.name,
        product.brand,
        product.shortDescription,
        product.overview,
        product.categorySlug,
        (product.tags ?? []).join(" "),
        (product.useCase ?? []).join(" ")
      ]
        .join(" ")
        .toLowerCase()
        .includes(value)
    );
  }, [catalogProducts, query]);

  return (
    <div className="py-8">
      <section className="section-frame rounded-[2rem] p-5 sm:p-7">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex h-12 w-12 items-center justify-center rounded-[0.95rem] border border-[var(--border)] bg-white text-[var(--primary-deep)] transition hover:border-[var(--primary)]"
              aria-label="Go back"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex flex-1 items-center rounded-[0.95rem] border border-[#dde5f1] bg-white px-4 shadow-[0_10px_24px_rgba(11,61,145,0.04)]">
              <Search className="h-4 w-4 text-[var(--muted)]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Type product name, brand, category, or use case"
                className="w-full bg-transparent px-3 py-4 text-sm outline-none"
                autoFocus
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">
                Live Search
              </p>
              <h1 className="mt-2 text-2xl font-black text-[var(--primary-deep)]">
                {query.trim() ? `Results for "${query}"` : "Search the Bhavy Traders catalog"}
              </h1>
            </div>
            <p className="text-sm text-[var(--muted)]">
              {filteredProducts.length} product{filteredProducts.length === 1 ? "" : "s"} found
            </p>
          </div>
        </div>
      </section>

      <section className="mt-6">
        {filteredProducts.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => (
              <Link
                key={product.slug}
                href={`/products/${product.slug}`}
                className="section-frame rounded-[1.6rem] p-4 transition hover:-translate-y-1"
              >
                <div className="flex gap-4">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[1rem] border border-[var(--border)] bg-white">
                    <img
                      src={product.imagePath}
                      alt={product.name}
                      className="h-full w-full object-contain p-2"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--primary)]">
                      {product.brand}
                    </p>
                    <h2 className="mt-1 line-clamp-2 text-lg font-black text-[var(--primary-deep)]">
                      {product.name}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--muted)]">
                      {product.shortDescription}
                    </p>
                    <p className="mt-3 text-sm font-bold text-[var(--primary)]">{product.priceRange}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="section-frame rounded-[1.6rem] p-8 text-center">
            <h2 className="text-xl font-black text-[var(--primary-deep)]">No matching products found</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
              Try a brand name like Godrej, Diversey, TASKI, Gebi, or search by use case such as sanitizer, garbage bag, floor machine, or tissue roll.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export {
  SearchExperience
};
