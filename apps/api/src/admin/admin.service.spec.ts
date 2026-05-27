import { Prisma } from '@prisma/client';
import { AdminService, buildProductData } from './admin.service';

describe('AdminService', () => {
  it('does not overwrite omitted fields during partial product updates', () => {
    const data = buildProductData(
      { name: 'Updated product name' },
      {
        priceMin: new Prisma.Decimal(250),
        priceMax: new Prisma.Decimal(300),
      },
    );

    expect(data).toEqual({ name: 'Updated product name' });
  });

  it('preserves the existing selling price when only MRP changes', () => {
    const data = buildProductData(
      { mrp: 325 },
      {
        priceMin: new Prisma.Decimal(250),
        priceMax: new Prisma.Decimal(300),
      },
    );

    expect(data.sellingPrice).toBeUndefined();
    expect(Number(data.priceMin)).toBe(250);
    expect(Number(data.priceMax)).toBe(325);
  });

  it('creates RFQ defaults for products without a price', () => {
    const data = buildProductData({
      name: 'RFQ product',
      sku: 'RFQ-1',
      brandId: 'brand-id',
      categoryId: 'category-id',
      shortDescription: 'RFQ product',
      overview: 'RFQ product overview',
      unit: 'PCS',
    });

    expect(Number(data.priceMin)).toBe(0);
    expect(Number(data.priceMax)).toBe(0);
    expect(data.dealerPriceNotes).toBe('RFQ based buy product');
    expect(data.tags).toEqual([]);
  });

  it('sends pending alerts when admin restores stock from zero', async () => {
    const product = {
      id: 'product-1',
      name: 'Institutional Brush',
      slug: 'institutional-brush',
      sku: 'BRUSH-1',
      mrp: null,
      sellingPrice: null,
      priceMin: new Prisma.Decimal(0),
      priceMax: new Prisma.Decimal(0),
      primaryWarehouse: { id: 'warehouse-1' },
      inventoryItems: [
        {
          onHand: 0,
          reserved: 0,
          reorderLevel: 2,
        },
      ],
    };
    const prisma = {
      product: {
        findFirst: jest.fn().mockResolvedValue(product),
        update: jest.fn().mockResolvedValue(product),
      },
      inventoryItem: {
        upsert: jest.fn().mockResolvedValue(undefined),
      },
      inventoryHistory: {
        create: jest.fn().mockResolvedValue(undefined),
      },
      auditLog: {
        create: jest.fn().mockResolvedValue(undefined),
      },
    };
    Object.assign(prisma, {
      $transaction: jest.fn((callback: (tx: typeof prisma) => unknown) =>
        callback(prisma),
      ),
    });
    const restockNotifications = {
      notifyRestockedProduct: jest.fn().mockResolvedValue({ sent: 1 }),
    };
    const service = new AdminService(
      prisma as never,
      restockNotifications as never,
    );

    await service.setStock({ userId: 'admin-1' }, product.id, {
      quantity: 12,
    });

    expect(restockNotifications.notifyRestockedProduct).toHaveBeenCalledWith({
      id: product.id,
      name: product.name,
      slug: product.slug,
    });
  });
});
