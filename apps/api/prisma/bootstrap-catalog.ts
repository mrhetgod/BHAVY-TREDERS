import { Prisma, PrismaClient, StockStatus } from '@prisma/client';
import {
  brandProfiles,
  categories,
  products,
} from '../../web/src/lib/catalog-data';

const prisma = new PrismaClient();

const warehouseDirectory = {
  'Ahmedabad Main Warehouse': {
    code: 'AHM-MAIN',
    city: 'Ahmedabad',
    isPrimary: true,
  },
  'Food Hygiene Zone': { code: 'FOOD-HYG', city: 'Ahmedabad', isPrimary: false },
  'Washroom Systems Bay': {
    code: 'WASH-BAY',
    city: 'Ahmedabad',
    isPrimary: false,
  },
  'Consumables Aisle': { code: 'CONS-A1', city: 'Ahmedabad', isPrimary: false },
  'Janitorial Tools Rack': {
    code: 'TOOLS-R1',
    city: 'Ahmedabad',
    isPrimary: false,
  },
  'Safety Consumables Bay': {
    code: 'SAFE-B1',
    city: 'Ahmedabad',
    isPrimary: false,
  },
  'Project Dispatch Cell': {
    code: 'PROJ-D1',
    city: 'Ahmedabad',
    isPrimary: false,
  },
  'Air Care Rack': { code: 'AIR-C1', city: 'Ahmedabad', isPrimary: false },
  'Waste Consumables Rack': {
    code: 'WASTE-A1',
    city: 'Ahmedabad',
    isPrimary: false,
  },
  'Gifting and Amenities Rack': {
    code: 'GIFT-A1',
    city: 'Ahmedabad',
    isPrimary: false,
  },
  'Machine Consumables Bay': {
    code: 'MCH-C1',
    city: 'Ahmedabad',
    isPrimary: false,
  },
  'Sarkhej Service Hub': {
    code: 'SRK-S1',
    city: 'Ahmedabad',
    isPrimary: false,
  },
} as const;

function normalizeBrandSlug(slug: string) {
  return slug === 'saraya' ? 'saraya' : slug;
}

function toStockStatus(status: string): StockStatus {
  if (status === 'In Stock') {
    return StockStatus.IN_STOCK;
  }

  if (status === 'Low Stock') {
    return StockStatus.LOW_STOCK;
  }

  return StockStatus.MADE_TO_ORDER;
}

function priceRangeToDecimals(priceRange: string) {
  const numbers =
    priceRange
      .match(/\d[\d,]*/g)
      ?.map((value) => Number(value.replaceAll(',', ''))) ?? [];

  if (numbers.length === 0) {
    return { min: 0, max: 0 };
  }

  if (numbers.length === 1) {
    return { min: numbers[0], max: numbers[0] };
  }

  return {
    min: numbers[0],
    max: numbers[1],
  };
}

function inventoryDefaults(stockStatus: string) {
  if (stockStatus === 'Low Stock') {
    return { onHand: 7, reorderLevel: 12 };
  }

  if (stockStatus === 'Made to Order') {
    return { onHand: 2, reorderLevel: 1 };
  }

  return { onHand: 24, reorderLevel: 8 };
}

async function main() {
  const counts = {
    warehouses: 0,
    categories: 0,
    brands: 0,
    suppliers: 0,
    productsCreated: 0,
    productsUpdated: 0,
    inventoryCreated: 0,
  };

  const warehouseMap = new Map<string, string>();
  for (const [name, config] of Object.entries(warehouseDirectory)) {
    const warehouse = await prisma.warehouse.upsert({
      where: { code: config.code },
      create: {
        code: config.code,
        name,
        city: config.city,
        isPrimary: config.isPrimary,
      },
      update: {
        name,
        city: config.city,
        isPrimary: config.isPrimary,
      },
    });
    warehouseMap.set(name, warehouse.id);
    counts.warehouses += 1;
  }

  const categoryMap = new Map<string, string>();
  for (const category of categories) {
    const existing = await prisma.category.findFirst({
      where: { OR: [{ slug: category.slug }, { name: category.name }] },
    });
    const data = {
      name: category.name,
      slug: category.slug,
      summary: category.summary,
      description: category.description,
    };
    const record = existing
      ? await prisma.category.update({ where: { id: existing.id }, data })
      : await prisma.category.create({ data });
    categoryMap.set(category.slug, record.id);
    counts.categories += 1;
  }

  const brandMap = new Map<string, string>();
  const supplierMap = new Map<string, string>();
  for (const brand of brandProfiles) {
    const slug = normalizeBrandSlug(brand.slug);
    const existing = await prisma.brand.findFirst({
      where: { OR: [{ slug }, { name: brand.name }] },
    });
    const data = {
      name: brand.name,
      slug,
      description: brand.summary,
      logoPath: brand.logoPath ?? null,
      categorySlugs: brand.categorySlugs as unknown as Prisma.InputJsonValue,
      catalogLinks: brand.catalogLinks as unknown as Prisma.InputJsonValue,
    };
    const record = existing
      ? await prisma.brand.update({ where: { id: existing.id }, data })
      : await prisma.brand.create({ data });
    brandMap.set(slug, record.id);
    counts.brands += 1;

    const supplier = await prisma.supplier.upsert({
      where: { name: `${brand.name} Supply` },
      create: {
        name: `${brand.name} Supply`,
        companyName: brand.name,
        email: 'bhavytraders2015@gmail.com',
        phone: '+918401667272',
        address: 'Ahmedabad, Gujarat',
        notes: `Supplier profile for ${brand.name} catalog products.`,
      },
      update: {
        companyName: brand.name,
        email: 'bhavytraders2015@gmail.com',
        phone: '+918401667272',
        address: 'Ahmedabad, Gujarat',
      },
    });
    supplierMap.set(slug, supplier.id);
    counts.suppliers += 1;
  }

  for (const product of products) {
    const brandId = brandMap.get(normalizeBrandSlug(product.brandSlug));
    const categoryId = categoryMap.get(product.categorySlug);
    if (!brandId || !categoryId) {
      throw new Error(`Missing brand/category mapping for ${product.slug}`);
    }

    const warehouseId =
      warehouseMap.get(product.warehouse) ??
      warehouseMap.get('Ahmedabad Main Warehouse');
    if (!warehouseId) {
      throw new Error(`Missing warehouse mapping for ${product.slug}`);
    }

    const firstPricedVariant = product.pricing?.variants?.find(
      (variant: { price?: number | null }) => typeof variant.price === 'number',
    );
    const price = priceRangeToDecimals(product.priceRange);
    const inventory = inventoryDefaults(product.stockStatus);
    const productData = {
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      shortDescription: product.shortDescription,
      overview: product.overview,
      brandId,
      categoryId,
      supplierId: supplierMap.get(normalizeBrandSlug(product.brandSlug)),
      primaryWarehouseId: warehouseId,
      imagePath: product.imagePath,
      moq: product.moq,
      unit: product.unit,
      gstRate: product.gstRate,
      mrp:
        firstPricedVariant?.price === undefined ||
        firstPricedVariant.price === null
          ? null
          : new Prisma.Decimal(firstPricedVariant.price),
      sellingPrice:
        firstPricedVariant?.price === undefined ||
        firstPricedVariant.price === null
          ? null
          : new Prisma.Decimal(firstPricedVariant.price),
      priceMin: new Prisma.Decimal(price.min),
      priceMax: new Prisma.Decimal(price.max),
      dealerPriceNotes: product.dealerPrice,
      industries: product.industry as unknown as Prisma.InputJsonValue,
      useCases: product.useCase as unknown as Prisma.InputJsonValue,
      tags: product.tags as unknown as Prisma.InputJsonValue,
      features: product.features as unknown as Prisma.InputJsonValue,
      documents: product.documents as unknown as Prisma.InputJsonValue,
      specifications:
        product.specifications as unknown as Prisma.InputJsonValue,
      variants: product.pricing?.variants as unknown as Prisma.InputJsonValue,
    };

    const existing = await prisma.product.findFirst({
      where: { OR: [{ slug: product.slug }, { sku: product.sku }] },
    });
    const record = existing
      ? await prisma.product.update({
          where: { id: existing.id },
          data: productData,
        })
      : await prisma.product.create({
          data: {
            ...productData,
            stockStatus: toStockStatus(product.stockStatus),
          },
        });

    if (existing) {
      counts.productsUpdated += 1;
    } else {
      counts.productsCreated += 1;
    }

    const existingInventory = await prisma.inventoryItem.findUnique({
      where: {
        productId_warehouseId: {
          productId: record.id,
          warehouseId,
        },
      },
    });
    if (!existingInventory) {
      await prisma.inventoryItem.create({
        data: {
          productId: record.id,
          warehouseId,
          onHand: inventory.onHand,
          reorderLevel: inventory.reorderLevel,
        },
      });
      counts.inventoryCreated += 1;
    }
  }

  console.log(
    `Catalog bootstrap complete: ${JSON.stringify(counts, null, 2)}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
