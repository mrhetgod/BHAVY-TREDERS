"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CheckCircle2, FileText, FlaskConical, ShieldCheck, Star } from "lucide-react";

const tabLabels = [
  "Description",
  "Specifications",
  "Technical Data",
  "MSDS",
  "Documents",
  "Reviews"
];

function ProductDetailTabs({ product, brand }) {
  const [activeTab, setActiveTab] = useState("Description");

  const documentLinks = useMemo(() => {
    const links = product.documents.map((item) => ({
      label: item,
      href: null
    }));

    if (brand?.catalogLinks?.length) {
      brand.catalogLinks.forEach((item) => {
        links.push({
          label: item.label,
          href: item.href
        });
      });
    }

    return links;
  }, [brand, product.documents]);

  const hasMsds = product.documents.some((item) => item.toLowerCase().includes("msds"));

  return (
    <div className="section-frame rounded-[2rem] p-8">
      <div className="flex flex-wrap gap-3 border-b border-[var(--border)] pb-5">
        {tabLabels.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setActiveTab(item)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              activeTab === item
                ? "bg-[var(--primary)] text-white"
                : "bg-[var(--surface-soft)] text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {activeTab === "Description" ? (
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold text-[var(--primary-deep)]">Description</h2>
            <p className="mt-4 text-sm leading-7 text-[var(--muted)]">{product.shortDescription}</p>
            <div className="mt-5 grid gap-3">
              {product.features.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-3 rounded-[1.4rem] border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold text-[var(--foreground)]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold text-[var(--primary-deep)]">Use Cases</h2>
            <div className="mt-4 grid gap-3">
              {product.useCase.map((item) => (
                <div
                  key={item}
                  className="rounded-[1.4rem] border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold text-[var(--foreground)]"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "Specifications" ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {product.specifications.map((spec) => (
            <div key={spec.label} className="rounded-[1.5rem] border border-[var(--border)] bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted)]">
                {spec.label}
              </p>
              <p className="mt-2 text-sm font-semibold text-[var(--foreground)]">{spec.value}</p>
            </div>
          ))}
        </div>
      ) : null}

      {activeTab === "Technical Data" ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {[
            { label: "Product code", value: product.sku },
            { label: "MOQ", value: `${product.moq} ${product.unit}` },
            { label: "GST rate", value: `${product.gstRate}%` },
            { label: "Warehouse", value: product.warehouse },
            { label: "Availability", value: product.stockStatus },
            { label: "Billing support", value: "GST invoice and order copy available" }
          ].map((item) => (
            <div key={item.label} className="rounded-[1.5rem] border border-[var(--border)] bg-white p-4">
              <div className="flex items-center gap-2 text-[var(--primary)]">
                <FlaskConical className="h-4 w-4" />
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted)]">{item.label}</p>
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">{item.value}</p>
            </div>
          ))}
        </div>
      ) : null}

      {activeTab === "MSDS" ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_0.9fr]">
          <div className="rounded-[1.5rem] border border-[var(--border)] bg-white p-5">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-[var(--primary)]" />
              <h2 className="text-xl font-bold text-[var(--primary-deep)]">Material Safety Information</h2>
            </div>
            <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
              {hasMsds
                ? "MSDS support is mapped for this product family. Customers can request the latest batch-specific or brand-issued document during RFQ, order approval, or support follow-up."
                : "A dedicated MSDS file is not directly mapped to this product, but Bhavy Traders can provide the relevant safety note, handling guidance, or brand document during inquiry and dispatch."}
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-[var(--border)] bg-white p-5">
            <p className="text-sm font-bold text-[var(--primary-deep)]">Safety highlights</p>
            <div className="mt-4 grid gap-3 text-sm text-[var(--foreground)]">
              <div className="rounded-[1rem] bg-[var(--surface-soft)] px-4 py-3">Use only as per labeled instructions and SOP.</div>
              <div className="rounded-[1rem] bg-[var(--surface-soft)] px-4 py-3">PPE, dilution, and storage should follow site policy.</div>
              <div className="rounded-[1rem] bg-[var(--surface-soft)] px-4 py-3">For the latest brand-issued sheet, raise RFQ or support request.</div>
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "Documents" ? (
        <div className="mt-6">
          <h2 className="text-xl font-bold text-[var(--primary-deep)]">Documents & Downloads</h2>
          <div className="mt-4 grid gap-3">
            {documentLinks.map((item) =>
              item.href ? (
                <Link
                  key={`${item.label}-${item.href}`}
                  href={item.href}
                  target="_blank"
                  className="flex items-center gap-3 rounded-[1.4rem] border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold text-[var(--foreground)] transition hover:border-[var(--primary)]"
                >
                  <FileText className="h-4 w-4 text-[var(--primary)]" />
                  {item.label}
                </Link>
              ) : (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-[1.4rem] border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold text-[var(--foreground)]"
                >
                  <FileText className="h-4 w-4 text-[var(--primary)]" />
                  {item.label}
                </div>
              )
            )}
          </div>
        </div>
      ) : null}

      {activeTab === "Reviews" ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {[
            "Fast response from the Bhavy Traders team and clean product documentation for procurement approval.",
            "Useful for repeat supply planning and facility operations because the commercial details are easy to understand.",
            "Good packaging, genuine brand support, and quick help for bulk and institutional buying."
          ].map((item, index) => (
            <div key={item} className="rounded-[1.5rem] border border-[var(--border)] bg-white p-5">
              <div className="flex items-center gap-1 text-[var(--accent)]">
                {Array.from({ length: 5 }).map((_, starIndex) => (
                  <Star key={`${index}-${starIndex}`} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-7 text-[var(--muted)]">{item}</p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export {
  ProductDetailTabs
};
