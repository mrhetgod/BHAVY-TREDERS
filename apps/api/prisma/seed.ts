import { hash } from 'bcrypt';
import {
  InvoiceType,
  LeadStatus,
  LeadType,
  OrderStatus,
  PaymentStatus,
  Prisma,
  PrismaClient,
  QuoteStatus,
  Role,
  StockStatus,
} from '@prisma/client';
import {
  brandProfiles,
  categories,
  products,
} from '../../web/src/lib/catalog-data';

const prisma = new PrismaClient();

if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEMO_SEED !== 'true') {
  throw new Error(
    'Demo seed is disabled. Set ALLOW_DEMO_SEED=true only for an expendable local development database.',
  );
}

const warehouseDirectory = {
  'Ahmedabad Main Warehouse': { code: 'AHM-MAIN', city: 'Ahmedabad', isPrimary: true },
  'Food Hygiene Zone': { code: 'FOOD-HYG', city: 'Ahmedabad', isPrimary: false },
  'Washroom Systems Bay': { code: 'WASH-BAY', city: 'Ahmedabad', isPrimary: false },
  'Consumables Aisle': { code: 'CONS-A1', city: 'Ahmedabad', isPrimary: false },
  'Janitorial Tools Rack': { code: 'TOOLS-R1', city: 'Ahmedabad', isPrimary: false },
  'Safety Consumables Bay': { code: 'SAFE-B1', city: 'Ahmedabad', isPrimary: false },
  'Project Dispatch Cell': { code: 'PROJ-D1', city: 'Ahmedabad', isPrimary: false },
  'Air Care Rack': { code: 'AIR-C1', city: 'Ahmedabad', isPrimary: false },
  'Waste Consumables Rack': { code: 'WASTE-A1', city: 'Ahmedabad', isPrimary: false },
  'Gifting and Amenities Rack': { code: 'GIFT-A1', city: 'Ahmedabad', isPrimary: false },
  'Machine Consumables Bay': { code: 'MCH-C1', city: 'Ahmedabad', isPrimary: false },
  'Sarkhej Service Hub': { code: 'SRK-S1', city: 'Ahmedabad', isPrimary: false },
} as const;

function normalizeBrandSlug(slug: string) {
  if (slug === 'saraya') {
    return 'saraya';
  }

  return slug;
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
  const numbers = priceRange.match(/\d[\d,]*/g)?.map((value) => Number(value.replaceAll(',', ''))) ?? [];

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
  await prisma.auditLog.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.order.deleteMany();
  await prisma.quote.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.bulkOrder.deleteMany();
  await prisma.notifyRequest.deleteMany();
  await prisma.inventoryHistory.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.product.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.category.deleteMany();
  await prisma.warehouse.deleteMany();
  await prisma.user.deleteMany();

  const warehouseMap = new Map<string, string>();
  for (const [name, config] of Object.entries(warehouseDirectory)) {
    const created = await prisma.warehouse.create({
      data: {
        code: config.code,
        name,
        city: config.city,
        isPrimary: config.isPrimary,
      },
    });
    warehouseMap.set(name, created.id);
  }

  const categoryMap = new Map<string, string>();
  for (const category of categories) {
    const created = await prisma.category.create({
      data: {
        name: category.name,
        slug: category.slug,
        summary: category.summary,
        description: category.description,
      },
    });
    categoryMap.set(category.slug, created.id);
  }

  const brandMap = new Map<string, string>();
  const supplierMap = new Map<string, string>();
  for (const brand of brandProfiles) {
    const created = await prisma.brand.create({
      data: {
        name: brand.name,
        slug: normalizeBrandSlug(brand.slug),
        description: brand.summary,
        logoPath: brand.logoPath,
        categorySlugs: brand.categorySlugs as unknown as Prisma.InputJsonValue,
        catalogLinks: brand.catalogLinks as unknown as Prisma.InputJsonValue,
      },
    });
    brandMap.set(normalizeBrandSlug(brand.slug), created.id);
    const supplier = await prisma.supplier.create({
      data: {
        name: `${brand.name} Supply`,
        companyName: brand.name,
        email: 'bhavytraders2015@gmail.com',
        phone: '+918401667272',
        address: 'Ahmedabad, Gujarat',
        notes: `Supplier profile seeded for ${brand.name} catalog products.`,
      },
    });
    supplierMap.set(normalizeBrandSlug(brand.slug), supplier.id);
  }

  if (!brandMap.has('bhavy-traders')) {
    const created = await prisma.brand.create({
      data: {
        name: 'Bhavy Traders',
        slug: 'bhavy-traders',
        description: 'House brand and direct-supply procurement line managed by Bhavy Traders.',
        categorySlugs: ['chemical-products'] as unknown as Prisma.InputJsonValue,
        catalogLinks: [] as unknown as Prisma.InputJsonValue,
      },
    });
    brandMap.set('bhavy-traders', created.id);
    const supplier = await prisma.supplier.create({
      data: {
        name: 'Bhavy Traders Direct Supply',
        companyName: 'Bhavy Traders',
        email: 'bhavytraders2015@gmail.com',
        phone: '+918401667272',
        address: 'Ahmedabad, Gujarat',
      },
    });
    supplierMap.set('bhavy-traders', supplier.id);
  }

  for (const product of products) {
    const price = priceRangeToDecimals(product.priceRange);
    const inventory = inventoryDefaults(product.stockStatus);
    const warehouseId = warehouseMap.get(product.warehouse) ?? warehouseMap.get('Ahmedabad Main Warehouse')!;
    const firstPricedVariant = product.pricing?.variants?.find(
      (variant: { price?: number | null }) => typeof variant.price === 'number',
    );

    const created = await prisma.product.create({
      data: {
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        shortDescription: product.shortDescription,
        overview: product.overview,
        brandId: brandMap.get(normalizeBrandSlug(product.brandSlug))!,
        categoryId: categoryMap.get(product.categorySlug)!,
        supplierId: supplierMap.get(normalizeBrandSlug(product.brandSlug)),
        primaryWarehouseId: warehouseId,
        imagePath: product.imagePath,
        moq: product.moq,
        unit: product.unit,
        gstRate: product.gstRate,
        stockStatus: toStockStatus(product.stockStatus),
        mrp:
          firstPricedVariant?.price === undefined || firstPricedVariant.price === null
            ? null
            : new Prisma.Decimal(firstPricedVariant.price),
        sellingPrice:
          firstPricedVariant?.price === undefined || firstPricedVariant.price === null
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
        specifications: product.specifications as unknown as Prisma.InputJsonValue,
        variants: product.pricing?.variants as unknown as Prisma.InputJsonValue,
      },
    });

    await prisma.inventoryItem.create({
      data: {
        productId: created.id,
        warehouseId,
        onHand: inventory.onHand,
        reorderLevel: inventory.reorderLevel,
      },
    });
  }

  const passwordHash = await hash('Admin@123', 10);
  const salesPasswordHash = await hash('Sales@123', 10);
  const customerPasswordHash = await hash('Buyer@123', 10);
  const dealerPasswordHash = await hash('Dealer@123', 10);

  const superAdmin = await prisma.user.create({
    data: {
      email: 'superadmin@bhavytraders.in',
      passwordHash,
      fullName: 'Super Admin',
      phone: '+918401667272',
      role: Role.SUPER_ADMIN,
      emailVerifiedAt: new Date(),
      companyName: 'Bhavy Traders',
      gstNumber: '24ABCDE1234F1Z5',
    },
  });

  const admin = await prisma.user.create({
    data: {
      email: 'admin@bhavytraders.in',
      passwordHash,
      fullName: 'Operations Admin',
      role: Role.ADMIN,
      emailVerifiedAt: new Date(),
      companyName: 'Bhavy Traders',
    },
  });

  const salesExec = await prisma.user.create({
    data: {
      email: 'sales@bhavytraders.in',
      passwordHash: salesPasswordHash,
      fullName: 'Sales Executive',
      role: Role.SALES_EXECUTIVE,
      emailVerifiedAt: new Date(),
      territory: 'Ahmedabad and South Gujarat',
    },
  });

  const permanentCustomer = await prisma.user.create({
    data: {
      email: 'procurement@hospitalgroup.in',
      passwordHash: customerPasswordHash,
      fullName: 'Healthcare Procurement Lead',
      role: Role.PERMANENT_CUSTOMER,
      emailVerifiedAt: new Date(),
      companyName: 'Ahmedabad Hospital Group',
      gstNumber: '24HOSP1234L1Z1',
      panNumber: 'HOSP1234L',
      addressLine1: 'Healthcare Campus, SG Highway',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380051',
      billingAddress: {
        companyName: 'Ahmedabad Hospital Group',
        contactName: 'Healthcare Procurement Lead',
        gstNumber: '24HOSP1234L1Z1',
        panNumber: 'HOSP1234L',
        addressLine1: 'Healthcare Campus, SG Highway',
        city: 'Ahmedabad',
        state: 'Gujarat',
        postalCode: '380051',
        stateCode: '24',
      } as Prisma.InputJsonValue,
      shippingAddress: {
        companyName: 'Ahmedabad Hospital Group',
        contactName: 'Healthcare Procurement Lead',
        gstNumber: '24HOSP1234L1Z1',
        addressLine1: 'Healthcare Campus, SG Highway',
        city: 'Ahmedabad',
        state: 'Gujarat',
        postalCode: '380051',
        stateCode: '24',
      } as Prisma.InputJsonValue,
    },
  });

  const dealer = await prisma.user.create({
    data: {
      email: 'dealer@cleanchannel.in',
      passwordHash: dealerPasswordHash,
      fullName: 'Distributor Partner',
      role: Role.DEALER_DISTRIBUTOR,
      emailVerifiedAt: new Date(),
      companyName: 'Clean Channel Supplies',
      territory: 'Vadodara',
    },
  });

  const lead = await prisma.lead.create({
    data: {
      type: LeadType.RFQ,
      status: LeadStatus.IN_PROGRESS,
      name: 'Hotel Procurement Desk',
      companyName: 'Premium Stay Hotels',
      email: 'purchase@premiumstay.in',
      phone: '+919876543210',
      industry: 'Hospitality',
      message:
        'Need recurring supply for paper rolls, floor chemicals, air fresheners, garbage bags, and janitorial trolley sets for two properties.',
      gstNumber: '24HOTL5678A1Z3',
      quantityHint: 'Monthly, multi-site',
      city: 'Ahmedabad',
      context: 'Hospitality recurring program',
      assignedToId: salesExec.id,
    },
  });

  const quote = await prisma.quote.create({
    data: {
      quoteNumber: 'QT-2026-00001',
      leadId: lead.id,
      customerId: permanentCustomer.id,
      createdById: salesExec.id,
      approvedById: admin.id,
      status: QuoteStatus.SENT,
      notes: 'Initial commercial proposal for recurring hygiene, paper, and air-care supplies.',
      totalAmount: new Prisma.Decimal(28450),
      gstAmount: new Prisma.Decimal(5121),
      lineItems: [
        { description: 'Real Premium Jumbo Tissue Roll', quantity: 20, unitPrice: 1200 },
        { description: 'Bhavy Laundry Detergent Plus', quantity: 6, unitPrice: 1450 },
        { description: 'Godrej aer Power Pocket', quantity: 48, unitPrice: 60 },
      ] as unknown as Prisma.InputJsonValue,
    },
  });

  const seededLineItems = [
    {
      description: 'Real Premium Jumbo Tissue Roll',
      hsnCode: '48181000',
      quantity: 20,
      unit: 'PCS',
      unitPrice: 1200,
      gstRate: 18,
      discountPercent: 0,
      taxableValue: 24000,
      gstAmount: 4320,
      totalAmount: 28320,
    },
    {
      description: 'Bhavy Laundry Detergent Plus',
      hsnCode: '34022090',
      quantity: 6,
      unit: 'CAN',
      unitPrice: 1450,
      gstRate: 18,
      discountPercent: 0,
      taxableValue: 8700,
      gstAmount: 1566,
      totalAmount: 10266,
    },
    {
      description: 'Godrej aer Power Pocket',
      hsnCode: '33074900',
      quantity: 48,
      unit: 'PCS',
      unitPrice: 60,
      gstRate: 18,
      discountPercent: 0,
      taxableValue: 2880,
      gstAmount: 518.4,
      totalAmount: 3398.4,
    },
  ];

  const order = await prisma.order.create({
    data: {
      orderNumber: 'ORD-2026-00001',
      userId: permanentCustomer.id,
      quoteId: quote.id,
      status: OrderStatus.PACKAGING_COMPLETE,
      paymentStatus: PaymentStatus.PARTIAL,
      subtotal: new Prisma.Decimal(35580),
      gstAmount: new Prisma.Decimal(6404.4),
      totalAmount: new Prisma.Decimal(41984),
      lineItems: seededLineItems as unknown as Prisma.InputJsonValue,
      billingAddress: {
        companyName: 'Ahmedabad Hospital Group',
        contactName: 'Healthcare Procurement Lead',
        addressLine1: 'Healthcare Campus, SG Highway',
        city: 'Ahmedabad',
        state: 'Gujarat',
        postalCode: '380051',
        gstNumber: '24HOSP1234L1Z1',
        panNumber: 'HOSP1234L',
        stateCode: '24',
      } as Prisma.InputJsonValue,
      deliveryAddress: {
        companyName: 'Ahmedabad Hospital Group',
        contactName: 'Healthcare Procurement Lead',
        addressLine1: 'Healthcare Campus, SG Highway',
        city: 'Ahmedabad',
        state: 'Gujarat',
        postalCode: '380051',
        gstNumber: '24HOSP1234L1Z1',
        stateCode: '24',
      } as Prisma.InputJsonValue,
      notes: 'Deliver in two lots.',
    },
  });

  await prisma.invoice.create({
    data: {
      invoiceNumber: 'INV-2026-00001',
      invoiceType: InvoiceType.TAX,
      orderId: order.id,
      subtotal: new Prisma.Decimal(35580),
      gstAmount: new Prisma.Decimal(6404.4),
      totalAmount: new Prisma.Decimal(41984),
      roundOff: new Prisma.Decimal(-0.4),
      financialYear: '2026-27',
      invoiceMonth: 5,
      invoiceYear: 2026,
      orderDate: order.createdAt,
      lineItems: seededLineItems as unknown as Prisma.InputJsonValue,
      sellerDetails: {
        name: 'BHAVY TRADERS',
        addressLines: ['MOTA HARIPURA', 'TA:- VIRAMGAM', 'DIST:- AHMEDABAD.'],
        phones: ['8401667272', '9624913457'],
        msmeNumber: 'UDYAM-GJ-01-0165559',
        udyam: 'UDYAM-GJ-01-0165559 (Small)',
        gstin: '24BLNPP3727L1ZM',
        stateName: 'Gujarat',
        stateCode: '24',
        email: 'bhavytraders2015@gmail.com',
        pan: 'BLNPP3727L',
      } as Prisma.InputJsonValue,
      consigneeDetails: order.deliveryAddress as Prisma.InputJsonValue,
      buyerDetails: order.billingAddress as Prisma.InputJsonValue,
      dispatchDetails: {
        dispatchDocNumber: 'INV-2026-00001',
        dispatchedThrough: 'Bhavy Logistics',
        destination: 'Ahmedabad',
        modeTermsOfPayment: 'As agreed',
        termsOfDelivery: 'Deliver in two lots.',
      } as Prisma.InputJsonValue,
      bankDetails: {
        accountHolderName: 'BHAVY TRADERS',
        bankName: 'HDFC BANK',
        accountNumber: '50200007530020',
        branchIfsc: 'MAKARBA BRANCH & HDFC0003920',
      } as Prisma.InputJsonValue,
      gstBreakdown: {
        taxableValue: 35580,
        cgstRate: 9,
        cgstAmount: 3202.2,
        sgstRate: 9,
        sgstAmount: 3202.2,
        totalTaxAmount: 6404.4,
      } as Prisma.InputJsonValue,
    },
  });

  await prisma.auditLog.createMany({
    data: [
      {
        actorId: superAdmin.id,
        action: 'SYSTEM_SEEDED',
        entityType: 'Platform',
        entityId: 'seed',
        payload: { seededBy: 'prisma/seed.ts', productsSeeded: products.length },
      },
      {
        actorId: dealer.id,
        action: 'DEALER_PROFILE_CREATED',
        entityType: 'User',
        entityId: dealer.id,
        payload: { territory: dealer.territory },
      },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
