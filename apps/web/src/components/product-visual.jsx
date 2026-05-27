/* eslint-disable @next/next/no-img-element */
import {
  AirVent,
  Brush,
  Droplets,
  PackageOpen,
  ShieldPlus,
  SprayCan,
  WandSparkles
} from "lucide-react";
import { brandProfiles, getCategory } from "@/lib/site-data";
import { cn } from "@/lib/utils";

const categoryTheme = {
  "machinery-equipment": {
    accent: "bg-slate-700/90",
    icon: Brush
  },
  "chemical-products": {
    accent: "bg-blue-700/90",
    icon: SprayCan
  },
  "food-grade-chemicals": {
    accent: "bg-emerald-700/90",
    icon: Droplets
  },
  "paper-hygiene": {
    accent: "bg-amber-600/90",
    icon: PackageOpen
  },
  "cloth-wiping": {
    accent: "bg-cyan-700/90",
    icon: SprayCan
  },
  "brushware-tools": {
    accent: "bg-indigo-700/90",
    icon: Brush
  },
  "dispensers-washroom": {
    accent: "bg-violet-700/90",
    icon: WandSparkles
  },
  "ppe-safety": {
    accent: "bg-rose-700/90",
    icon: ShieldPlus
  },
  "waste-management-liners": {
    accent: "bg-zinc-700/90",
    icon: PackageOpen
  },
  "air-care-pest-control": {
    accent: "bg-teal-700/90",
    icon: AirVent
  },
  "hospitality-amenities": {
    accent: "bg-fuchsia-700/90",
    icon: PackageOpen
  }
};

function ProductVisual({ product, variant = null, className, compact = false }) {
  const theme = categoryTheme[product.categorySlug] ?? categoryTheme["chemical-products"];
  const Icon = theme.icon;
  const brand = brandProfiles.find((item) => item.slug === product.brandSlug) ?? {
    name: product.brand,
    logoPath: product.brandLogoPath
  };
  const category = getCategory(product.categorySlug);
  const specifications = Array.isArray(product.specifications) ? product.specifications : [];
  const packLabel =
    specifications.find((item) => item.label?.toLowerCase().includes("pack"))?.value ??
    `${product.moq} ${product.unit}`;
  const visualPath = variant?.variantImage ?? product.imagePath ?? category?.featureProductImagePath ?? category?.imagePath;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[0.35rem] border border-black/10 bg-white p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.55)]",
        className
      )}
    >
      <div className="relative flex h-full flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="max-w-[11rem] truncate rounded-[0.2rem] bg-[#f4f4f2] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-black">
            {product.brand}
          </div>
          <BrandLogo brand={brand} compact={compact} />
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center">
          {visualPath ? (
            <div
              className={cn(
                "relative flex w-full items-center justify-center overflow-hidden rounded-[0.25rem] bg-white",
                compact ? "h-32" : "h-72"
              )}
            >
              <img
                src={visualPath}
                alt={product.name}
                className={cn(
                  "h-full w-full object-contain",
                  compact ? "p-2" : "p-4"
                )}
              />
            </div>
          ) : (
            <div className={cn("flex items-center justify-center rounded-[1rem]", theme.accent, compact ? "h-24 w-24" : "h-44 w-44")}>
              <Icon className={cn("text-white", compact ? "h-10 w-10" : "h-20 w-20")} />
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="rounded-[0.25rem] bg-[#f4f4f2] px-3 py-2 text-xs font-semibold text-black">
            Pack: {variant?.label ?? packLabel}
          </div>
          <div className="rounded-[0.25rem] bg-[#f4f4f2] px-3 py-2 text-xs font-semibold text-black">
            SKU: {variant?.sku ?? product.sku}
          </div>
        </div>
      </div>
    </div>
  );
}

function BrandLogo({ brand, compact }) {
  if (!brand?.logoPath) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-[0.25rem] border border-black/10 bg-white",
        compact ? "h-9 w-20 px-2" : "h-11 w-28 px-3"
      )}
    >
      <img
        src={brand.logoPath}
        alt={brand.name}
        className="max-h-full max-w-full object-contain"
        loading="lazy"
      />
    </div>
  );
}

export {
  ProductVisual
};
