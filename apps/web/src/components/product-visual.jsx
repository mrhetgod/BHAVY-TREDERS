"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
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
  const [imageState, setImageState] = useState({
    src: visualPath,
    ready: false,
    failed: false
  });
  const currentImageState = imageState.src === visualPath
    ? imageState
    : { src: visualPath, ready: false, failed: false };
  const imageReady = currentImageState.ready;
  const imageFailed = currentImageState.failed;
  const markImageReady = (failed = false) => {
    setImageState({ src: visualPath, ready: true, failed });
  };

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
        <div
          className={cn(
            "relative min-h-[7.5rem] flex-1",
            compact ? "" : "min-h-[18rem]"
          )}
        >
          {visualPath && !imageFailed ? (
            <div
              className={cn(
                "absolute inset-0 flex items-center justify-center overflow-hidden rounded-[0.25rem] border border-black/5 bg-[linear-gradient(180deg,#ffffff,#f8fafc)]"
              )}
            >
              {!imageReady ? <ImageSkeleton compact={compact} /> : null}
              <img
                key={visualPath}
                src={visualPath}
                alt={product.name}
                ref={(node) => {
                  if (node?.complete && !imageReady) {
                    queueMicrotask(() => markImageReady(node.naturalWidth === 0));
                  }
                }}
                className={cn(
                  "h-full max-h-full w-full max-w-full object-contain transition duration-300",
                  imageReady ? "opacity-100" : "opacity-0",
                  compact ? "p-1.5" : "p-4"
                )}
                loading={compact ? "lazy" : "eager"}
                decoding="async"
                onLoad={() => markImageReady(false)}
                onError={() => markImageReady(true)}
              />
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className={cn("flex items-center justify-center rounded-[1rem]", theme.accent, compact ? "h-24 w-24" : "h-44 w-44")}>
                <Icon className={cn("text-white", compact ? "h-10 w-10" : "h-20 w-20")} />
              </div>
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

function ImageSkeleton({ compact }) {
  return (
    <div className="absolute inset-2 flex animate-pulse items-center justify-center rounded-[0.25rem] bg-[linear-gradient(110deg,#f1f5f9_8%,#ffffff_18%,#e2e8f0_33%)] bg-[length:200%_100%]">
      <div className={cn("rounded-full bg-slate-200", compact ? "h-16 w-16" : "h-28 w-28")} />
    </div>
  );
}

function ProductVisualSkeleton({ className, compact = false }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[0.35rem] border border-black/10 bg-white p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.55)]",
        className
      )}
    >
      <div className="flex h-full animate-pulse flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="h-6 w-28 rounded-[0.2rem] bg-slate-200" />
          <div className={cn("rounded-[0.25rem] bg-slate-200", compact ? "h-9 w-20" : "h-11 w-28")} />
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center rounded-[0.25rem] border border-black/5 bg-slate-100">
          <div className={cn("rounded-full bg-slate-200", compact ? "h-16 w-16" : "h-28 w-28")} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="h-8 w-28 rounded-[0.25rem] bg-slate-200" />
          <div className="h-8 w-24 rounded-[0.25rem] bg-slate-200" />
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
  ProductVisual,
  ProductVisualSkeleton
};
