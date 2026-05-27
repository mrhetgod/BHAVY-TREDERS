import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LeadStatus } from '@prisma/client';
import { PublicBulkOrderDto } from './dto/bulk-order.dto';
import { PublicService } from './public.service';

describe('PublicService', () => {
  const prisma = {
    user: {
      findFirst: jest.fn(),
    },
    lead: {
      create: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
    brand: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    product: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
    },
    notifyRequest: {
      create: jest.fn(),
      findFirst: jest.fn(),
    },
    category: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    leadCount: jest.fn(),
  };
  const transaction = jest.fn((callback: (tx: typeof prisma) => unknown) =>
    callback(prisma),
  );
  Object.assign(prisma, { $transaction: transaction });
  const notifications = {
    queueAdmin: jest.fn().mockResolvedValue(undefined),
    dispatchForEntity: jest.fn().mockResolvedValue([]),
  };

  const service = new PublicService(prisma as never, notifications as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('assigns leads to the earliest available sales owner', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'sales-1' });
    prisma.lead.create.mockResolvedValue({
      id: 'lead-1',
      status: LeadStatus.NEW,
      assignedToId: 'sales-1',
      createdAt: new Date(),
    });
    prisma.auditLog.create.mockResolvedValue(undefined);

    const result: Awaited<ReturnType<PublicService['createLead']>> =
      await service.createLead({
        type: 'RFQ',
        name: 'Procurement Manager',
        companyName: 'Premium Stay Hotels',
        email: 'buyer@hotel.in',
        phone: '+919999999999',
        industry: 'Hospitality',
        message:
          'Need recurring jumbo tissue rolls, garbage bags, and air freshener supply.',
        city: 'Ahmedabad',
      });

    const createCalls = prisma.lead.create.mock.calls as Array<[unknown]>;
    const createCall = createCalls[0]?.[0] as
      | {
          data: { assignedToId?: string };
        }
      | undefined;

    expect(createCall?.data.assignedToId).toBe('sales-1');
    expect(result.assignedToId).toBe('sales-1');
    expect(notifications.queueAdmin).toHaveBeenCalled();
    expect(notifications.dispatchForEntity).toHaveBeenCalledWith(
      'Lead',
      'lead-1',
    );
  });

  it('returns a dedicated brand page payload from the API', async () => {
    prisma.brand.findFirst.mockResolvedValue({
      slug: 'godrej-aer',
      products: [{ slug: 'godrej-aer-power-pocket' }],
    });

    const result: Awaited<ReturnType<PublicService['getBrandBySlug']>> =
      await service.getBrandBySlug('godrej-aer');

    expect(prisma.brand.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { slug: 'godrej-aer', deletedAt: null, isActive: true },
      }),
    );
    expect(result?.products).toHaveLength(1);
  });

  it('throws a not found error for unknown product slugs', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(service.getProductBySlug('missing-product')).rejects.toThrow(
      'Product not found.',
    );
  });

  it('throws a not found error for unknown brand slugs', async () => {
    prisma.brand.findFirst.mockResolvedValue(null);

    await expect(service.getBrandBySlug('missing-brand')).rejects.toThrow(
      'Brand not found.',
    );
  });

  it('requires contact details before saving notify requests', async () => {
    prisma.product.findFirst.mockResolvedValue({
      id: 'product-1',
      inventoryItems: [{ onHand: 0, reserved: 0 }],
    });

    await expect(
      service.createNotifyRequest({ productId: 'product-1' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.notifyRequest.create).not.toHaveBeenCalled();
  });

  it('rejects notify requests when the product is already in stock', async () => {
    prisma.product.findFirst.mockResolvedValue({
      id: 'product-1',
      inventoryItems: [{ onHand: 5, reserved: 0 }],
    });

    await expect(
      service.createNotifyRequest({
        productId: 'product-1',
        email: 'buyer@example.com',
      }),
    ).rejects.toThrow('Product is currently in stock.');
    expect(prisma.notifyRequest.create).not.toHaveBeenCalled();
  });

  it('rejects public bulk requests for products that are not bulk eligible', async () => {
    prisma.product.findFirst.mockResolvedValue({
      id: 'product-1',
      isBulkEligible: false,
      inventoryItems: [{ onHand: 3, reserved: 0 }],
    });

    await expect(
      service.createBulkOrder({
        productId: 'product-1',
        requestedQuantity: 100,
        customerName: 'Buyer',
        phone: '9999999999',
        deliveryLocation: 'Ahmedabad',
      }),
    ).rejects.toThrow('Bulk order is not available for this product.');
  });

  it('rejects blank public bulk-order contact and location fields', async () => {
    const errors = await validate(
      plainToInstance(PublicBulkOrderDto, {
        productId: '',
        requestedQuantity: 10,
        customerName: '',
        phone: '',
        deliveryLocation: '',
      }),
    );

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining([
        'productId',
        'customerName',
        'phone',
        'deliveryLocation',
      ]),
    );
  });
});
