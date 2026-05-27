import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

type InventoryLike = {
  onHand: number;
  reserved?: number | null;
};

export type CatalogPriceProduct = {
  id: string;
  name: string;
  sku: string;
  unit: string;
  gstRate: number;
  imagePath?: string | null;
  mrp?: Prisma.Decimal | number | string | null;
  sellingPrice?: Prisma.Decimal | number | string | null;
  priceMin?: Prisma.Decimal | number | string | null;
  priceMax?: Prisma.Decimal | number | string | null;
  variants?: Prisma.JsonValue | null;
  inventoryItems?: InventoryLike[];
};

export type CatalogVariantSelection = {
  variantId?: string | null;
  variantLabel?: string | null;
  sku?: string | null;
  size?: string | null;
  fragrance?: string | null;
  packLabel?: string | null;
  productImage?: string | null;
};

export type ResolvedCatalogPrice = {
  productId: string;
  unitPrice: number;
  gstRate: number;
  variantId: string | null;
  variantLabel: string;
  sku: string;
  unit: string;
  size: string | null;
  fragrance: string | null;
  packLabel: string | null;
  productImage: string | null;
};

function readPositiveMoney(value: unknown) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function asVariantRecords(value: Prisma.JsonValue | null | undefined) {
  if (!Array.isArray(value)) {
    return [];
  }

  const records: Array<Record<string, unknown>> = [];
  for (const entry of value as unknown[]) {
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      records.push(entry as Record<string, unknown>);
    }
  }

  return records;
}

function stringValue(
  record: Record<string, unknown> | undefined,
  keys: string[],
) {
  for (const key of keys) {
    const value = record?.[key];
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      const text = String(value).trim();
      if (text) {
        return text;
      }
    }
  }

  return null;
}

function numberValue(
  record: Record<string, unknown> | undefined,
  keys: string[],
) {
  for (const key of keys) {
    if (record && Object.prototype.hasOwnProperty.call(record, key)) {
      return readPositiveMoney(record[key]);
    }
  }

  return null;
}

function findSelectedVariant(
  variants: Array<Record<string, unknown>>,
  selection: CatalogVariantSelection,
) {
  const wanted = [
    selection.variantId,
    selection.variantLabel,
    selection.sku,
    selection.size,
  ]
    .map((value) => String(value ?? '').trim())
    .filter(Boolean);

  if (wanted.length === 0) {
    return variants[0];
  }

  return variants.find((variant) => {
    const candidates = [
      stringValue(variant, ['variantId', 'id']),
      stringValue(variant, ['label', 'variantLabel']),
      stringValue(variant, ['sku']),
      stringValue(variant, ['size', 'sizeLabel', 'ltr']),
    ].filter((candidate): candidate is string => Boolean(candidate));

    return candidates.some((candidate) => wanted.includes(candidate));
  });
}

export function getAvailableStock(product: {
  inventoryItems?: InventoryLike[];
}) {
  return (
    product.inventoryItems?.reduce(
      (sum, item) => sum + Math.max(0, item.onHand - (item.reserved ?? 0)),
      0,
    ) ?? 0
  );
}

export function resolveCatalogPrice(
  product: CatalogPriceProduct,
  selection: CatalogVariantSelection = {},
): ResolvedCatalogPrice {
  const variants = asVariantRecords(product.variants);
  const selectedVariant = findSelectedVariant(variants, selection);
  const variantHasExplicitPrice =
    selectedVariant &&
    ['price', 'unitPrice', 'sellingPrice'].some((key) =>
      Object.prototype.hasOwnProperty.call(selectedVariant, key),
    );
  const variantPrice = numberValue(selectedVariant, [
    'price',
    'unitPrice',
    'sellingPrice',
  ]);
  const basePrice =
    readPositiveMoney(product.sellingPrice) ??
    readPositiveMoney(product.priceMin) ??
    readPositiveMoney(product.mrp) ??
    readPositiveMoney(product.priceMax);
  const unitPrice = variantHasExplicitPrice
    ? variantPrice
    : (variantPrice ?? basePrice);

  if (!unitPrice) {
    throw new BadRequestException(
      `${product.name} is RFQ based and cannot be checked out as a priced product.`,
    );
  }

  const variantLabel =
    stringValue(selectedVariant, ['label', 'variantLabel', 'sizeLabel']) ??
    selection.variantLabel ??
    product.unit ??
    'Standard';
  const gstRate =
    numberValue(selectedVariant, ['gstRate']) ?? Number(product.gstRate ?? 18);

  return {
    productId: product.id,
    unitPrice,
    gstRate,
    variantId:
      stringValue(selectedVariant, ['variantId', 'id']) ??
      selection.variantId ??
      null,
    variantLabel,
    sku: stringValue(selectedVariant, ['sku']) ?? selection.sku ?? product.sku,
    unit:
      stringValue(selectedVariant, ['unit']) ??
      product.unit ??
      selection.variantLabel ??
      'PCS',
    size:
      stringValue(selectedVariant, ['size', 'sizeLabel', 'ltr']) ??
      selection.size ??
      variantLabel,
    fragrance:
      stringValue(selectedVariant, ['fragrance', 'flavor', 'variant']) ??
      selection.fragrance ??
      null,
    packLabel:
      stringValue(selectedVariant, ['note', 'packLabel']) ??
      selection.packLabel ??
      null,
    productImage:
      stringValue(selectedVariant, ['variantImage', 'productImage']) ??
      selection.productImage ??
      product.imagePath ??
      null,
  };
}
