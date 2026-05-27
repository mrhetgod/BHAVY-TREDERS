"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { RFQ_NOTE, normalizeUnit, parsePriceValue, parseVariantLabel } from "@/lib/product-variants";

function AdminProductVariants() {
  const [productName, setProductName] = useState("New RFQ product");
  const [sizeText, setSizeText] = useState("500ml (price - 50), 5Ltr (price - 500)");
  const [variants, setVariants] = useState(() => parseVariantInput("500ml (price - 50), 5Ltr (price - 500)"));

  const rfqCount = useMemo(() => variants.filter((variant) => variant.priceType === "rfq").length, [variants]);

  function parseCurrentInput() {
    setVariants(parseVariantInput(sizeText));
  }

  function updateVariant(index, field, value) {
    setVariants((current) =>
      current.map((variant, variantIndex) => {
        if (variantIndex !== index) return variant;
        const next = { ...variant, [field]: value };

        if (field === "label") {
          const parsed = parseVariantLabel(value);
          next.unitType = parsed.unitType;
          next.sizeValue = parsed.sizeValue;
          next.variantId = parsed.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        }

        if (field === "price") {
          const price = parsePriceValue(value);
          next.price = price;
          next.priceType = price === null ? "rfq" : "fixed";
          next.note = price === null ? RFQ_NOTE : "Fixed price variant";
        }

        return next;
      })
    );
  }

  function addVariant() {
    setVariants((current) => [
      ...current,
      {
        variantId: `variant-${current.length + 1}`,
        label: "Standard",
        unitType: "standard",
        sizeValue: null,
        price: null,
        priceType: "rfq",
        gstRate: 18,
        note: RFQ_NOTE
      }
    ]);
  }

  function removeVariant(index) {
    setVariants((current) => current.filter((_, variantIndex) => variantIndex !== index));
  }

  return (
    <section className="mt-8 rounded-[0.35rem] border border-black/10 bg-white p-5">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--muted)]">Variant import helper</p>
          <h2 className="mt-2 text-2xl font-black text-black">Add / edit product variants</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Blank, “-”, or RFQ prices become RFQ Based with the note “{RFQ_NOTE}”.
          </p>
        </div>
        <div className="text-sm font-semibold text-[var(--muted)]">{variants.length} variants · {rfqCount} RFQ</div>
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-[0.8fr_1.2fr_auto]">
        <input
          value={productName}
          onChange={(event) => setProductName(event.target.value)}
          className={inputClass}
          placeholder="Product name"
        />
        <input
          value={sizeText}
          onChange={(event) => setSizeText(event.target.value)}
          className={inputClass}
          placeholder="Example: 500ml (price - 50), 5Ltr (price - 500)"
        />
        <button type="button" onClick={parseCurrentInput} className="rounded-[0.25rem] bg-black px-4 py-3 text-sm font-bold text-white">
          Parse variants
        </button>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-y-2">
          <thead>
            <tr>
              {["Label", "Unit", "Size", "Price", "Type", "GST", "Note", ""].map((column) => (
                <th key={column} className="px-2 text-left text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variants.map((variant, index) => (
              <tr key={`${variant.variantId}-${index}`} className="bg-[#fafafa]">
                <td className={cellClass}>
                  <input value={variant.label} onChange={(event) => updateVariant(index, "label", event.target.value)} className={miniInputClass} />
                </td>
                <td className={cellClass}>{variant.unitType}</td>
                <td className={cellClass}>{variant.sizeValue ?? "-"}</td>
                <td className={cellClass}>
                  <input value={variant.price ?? ""} onChange={(event) => updateVariant(index, "price", event.target.value)} className={miniInputClass} placeholder="RFQ" />
                </td>
                <td className={cellClass}>{variant.priceType}</td>
                <td className={cellClass}>
                  <input value={variant.gstRate} onChange={(event) => updateVariant(index, "gstRate", Number(event.target.value) || 0)} className={miniInputClass} />
                </td>
                <td className={cellClass}>{variant.note}</td>
                <td className={cellClass}>
                  <button type="button" onClick={() => removeVariant(index)} className="inline-flex h-9 w-9 items-center justify-center rounded-[0.25rem] border border-black/10 text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button type="button" onClick={addVariant} className="mt-4 inline-flex items-center gap-2 rounded-[0.25rem] border border-black/15 px-4 py-3 text-sm font-bold text-black">
        <Plus className="h-4 w-4" />
        Add variant
      </button>
    </section>
  );
}

function parseVariantInput(value) {
  return String(value)
    .split(/\s*,\s*/)
    .map((entry, index) => {
      const priceMatch = entry.match(/\((?:price|mrp)\s*-\s*([^)]+)\)/i);
      const label = entry.replace(/\((?:price|mrp)\s*-\s*[^)]+\)/i, "").trim() || "Standard";
      const parsed = parseVariantLabel(label);
      const price = parsePriceValue(priceMatch?.[1] ?? null);

      return {
        variantId: `${parsed.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "variant"}-${index + 1}`,
        label: parsed.label,
        unitType: normalizeUnit(parsed.label),
        sizeValue: parsed.sizeValue,
        price,
        priceType: price === null ? "rfq" : "fixed",
        gstRate: 18,
        note: price === null ? RFQ_NOTE : "Fixed price variant"
      };
    });
}

const inputClass = "rounded-[0.25rem] border border-black/15 px-4 py-3 text-sm outline-none focus:border-black";
const miniInputClass = "w-full min-w-24 rounded-[0.2rem] border border-black/10 bg-white px-2 py-2 text-sm outline-none focus:border-black";
const cellClass = "border-y border-black/10 px-2 py-2 text-sm first:rounded-l-[0.25rem] first:border-l last:rounded-r-[0.25rem] last:border-r";

export {
  AdminProductVariants
};
