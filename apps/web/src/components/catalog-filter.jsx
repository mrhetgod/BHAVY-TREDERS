"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { brandProfiles, categories, industries, products as staticProducts } from "@/lib/site-data";
import { ProductCard, ProductCardSkeleton } from "@/components/product-card";
import { apiUrl } from "@/lib/api-url";
import { normalizeApiProduct } from "@/lib/product-api-normalizer";

function CatalogFilter({
  initialSearch = "",
  initialCategory = "all",
  initialBrand = "all"
}) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [industry, setIndustry] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [brand, setBrand] = useState(initialBrand);
  const [tag, setTag] = useState("all");
  const [priceBand, setPriceBand] = useState("all");
  const [catalogProducts, setCatalogProducts] = useState(staticProducts);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [catalogError, setCatalogError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoadingProducts(true);
      try {
        const response = await fetch(apiUrl("/public/products"), {
          cache: "no-store"
        });

        if (!response.ok) {
          throw new Error("Product API request failed.");
        }

        const apiProducts = await response.json();
        if (active) {
          setCatalogProducts(Array.isArray(apiProducts) ? apiProducts.map(normalizeApiProduct) : []);
          setCatalogError("");
        }
      } catch {
        if (active) {
          setCatalogProducts(staticProducts);
          setCatalogError("Live product API is unavailable, showing saved catalog fallback.");
        }
      } finally {
        if (active) {
          setLoadingProducts(false);
        }
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, []);

  const tags = useMemo(
    () => Array.from(new Set(catalogProducts.flatMap((product) => product.tags ?? []))).slice(0, 12),
    [catalogProducts]
  );

  const categoryOptions = useMemo(() => {
    const optionMap = new Map(categories.map((item) => [item.slug, item]));
    catalogProducts.forEach((product) => {
      if (!product.categorySlug || optionMap.has(product.categorySlug)) return;
      optionMap.set(product.categorySlug, {
        slug: product.categorySlug,
        name: product.categoryName ?? product.categorySlug,
        productCount: catalogProducts.filter((item) => item.categorySlug === product.categorySlug).length
      });
    });
    return Array.from(optionMap.values());
  }, [catalogProducts]);

  const brandOptions = useMemo(() => {
    const optionMap = new Map(brandProfiles.map((item) => [item.slug, item]));
    catalogProducts.forEach((product) => {
      if (!product.brandSlug || optionMap.has(product.brandSlug)) return;
      optionMap.set(product.brandSlug, {
        slug: product.brandSlug,
        name: product.brand
      });
    });
    return Array.from(optionMap.values());
  }, [catalogProducts]);

  const filtered = useMemo(() => {
    return catalogProducts.filter((product) => {
      const bySearch =
        search.length === 0 ||
        `${product.name} ${product.brand} ${product.shortDescription} ${(product.tags ?? []).join(" ")}`
          .toLowerCase()
          .includes(search.toLowerCase());
      const byCategory = category === "all" || product.categorySlug === category;
      const byIndustry = industry === "all" || (product.industry ?? []).some((item) => item === industry);
      const byAvailability = availability === "all" || product.stockStatus === availability;
      const byBrand = brand === "all" || product.brandSlug === brand;
      const byTag = tag === "all" || (product.tags ?? []).includes(tag);
      const startingPrice = product.pricing?.variants?.find((variant) => variant.price)?.price ?? 0;
      const byPrice =
        priceBand === "all" ||
        (priceBand === "under-1000" && startingPrice > 0 && startingPrice < 1000) ||
        (priceBand === "1000-5000" && startingPrice >= 1000 && startingPrice <= 5000) ||
        (priceBand === "5000-25000" && startingPrice > 5000 && startingPrice <= 25000) ||
        (priceBand === "25000-plus" && startingPrice > 25000);
      return bySearch && byCategory && byIndustry && byAvailability && byBrand && byTag && byPrice;
    });
  }, [availability, brand, catalogProducts, category, industry, priceBand, search, tag]);

  function resetFilters() {
    setSearch("");
    setCategory("all");
    setIndustry("all");
    setAvailability("all");
    setBrand("all");
    setTag("all");
    setPriceBand("all");
  }

  return (
    <div className="mt-8 grid gap-8 xl:grid-cols-[17rem_1fr]">
      <aside className="section-frame rounded-[0.35rem] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-black">Filters</h2>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary)]"
          >
            Reset
          </button>
        </div>

        <div className="mt-6 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">
              Search
            </span>
            <div className="flex items-center gap-2 rounded-[0.25rem] border border-black/15 bg-white px-4">
              <Search className="h-4 w-4 text-[var(--muted)]" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="SKU, brand, or use case"
                className="w-full bg-transparent py-3 text-sm outline-none"
              />
            </div>
          </label>

          <div>
            <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">
              Categories
            </span>
            <div className="grid gap-2">
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={`rounded-[0.25rem] border px-4 py-3 text-left text-sm font-semibold transition ${category === "all" ? "border-black bg-[#fff7dc] text-black" : "border-black/10 bg-white text-black"}`}
              >
                All categories
              </button>
              {categoryOptions.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => setCategory(item.slug)}
                  className={`rounded-[0.25rem] border px-4 py-3 text-left text-sm font-semibold transition ${category === item.slug ? "border-black bg-[#fff7dc] text-black" : "border-black/10 bg-white text-black"}`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <span>{item.name}</span>
                    <span className="text-xs text-[var(--muted)]">{item.productCount}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">
              Industry
            </span>
            <select
              value={industry}
              onChange={(event) => setIndustry(event.target.value)}
              className="w-full rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm outline-none"
            >
              <option value="all">All industries</option>
              {industries.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">
              Brand
            </span>
            <select
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
              className="w-full rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm outline-none"
            >
              <option value="all">All brands</option>
              {brandOptions.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">
              Availability
            </span>
            <select
              value={availability}
              onChange={(event) => setAvailability(event.target.value)}
              className="w-full rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm outline-none"
            >
              <option value="all">All stock states</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Made to Order">Made to Order</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">
              Price Range
            </span>
            <select
              value={priceBand}
              onChange={(event) => setPriceBand(event.target.value)}
              className="w-full rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm outline-none"
            >
              <option value="all">All prices</option>
              <option value="under-1000">Under Rs. 1,000</option>
              <option value="1000-5000">Rs. 1,000 - Rs. 5,000</option>
              <option value="5000-25000">Rs. 5,000 - Rs. 25,000</option>
              <option value="25000-plus">Rs. 25,000+</option>
            </select>
          </label>

          <div>
            <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">
              Product Tags
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTag("all")}
                className={`rounded-[0.25rem] px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition ${tag === "all" ? "bg-black text-white" : "bg-[#f4f4f2] text-black"}`}
              >
                All
              </button>
              {tags.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTag(item)}
                  className={`rounded-[0.25rem] px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition ${tag === item ? "bg-black text-white" : "bg-[#f4f4f2] text-black"}`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <div className="flex flex-col gap-6">
        <section className="section-frame rounded-[0.35rem] p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">
                Products
              </p>
              <h2 className="mt-2 text-2xl font-black text-[var(--primary-deep)]">
                Showing {filtered.length} products
              </h2>
              <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
                {loadingProducts ? "Loading latest products from the database." : "Professional B2B product grid with MRP, GST, MOQ, category, brand, and procurement-ready actions."}
              </p>
              {catalogError ? (
                <p className="mt-2 text-xs font-semibold text-amber-700">{catalogError}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/bulk-order" className="rounded-[0.25rem] bg-[var(--accent)] px-4 py-3 text-sm font-bold text-black">
                Need Bulk Order?
              </Link>
              <Link href="/request-quotation" className="rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm font-semibold text-black">
                Request Quote
              </Link>
            </div>
          </div>
        </section>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {loadingProducts ? (
            Array.from({ length: 8 }).map((_, index) => (
              <ProductCardSkeleton key={`product-skeleton-${index}`} />
            ))
          ) : filtered.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
          {!loadingProducts && filtered.length === 0 ? (
            <div className="section-frame rounded-[0.35rem] p-8 text-sm leading-7 text-[var(--muted)]">
              No products matched the current filter set. Adjust category, industry, brand, or availability to widen the catalog view.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export {
  CatalogFilter
};
