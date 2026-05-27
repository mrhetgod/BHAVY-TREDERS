import { PaymentStatus, Prisma, QuoteStatus } from '@prisma/client';
import { AppRole } from '../common/enums/role.enum';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  const prismaCore = {
    quote: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    address: {
      findFirst: jest.fn(),
    },
    order: {
      count: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
    product: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    inventoryItem: {
      updateMany: jest.fn(),
    },
    inventoryHistory: {
      create: jest.fn(),
    },
    invoice: {
      count: jest.fn(),
      create: jest.fn(),
    },
    documentSequence: {
      upsert: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
  };
  const prisma = {
    ...prismaCore,
    $transaction: jest.fn((callback: (tx: typeof prismaCore) => unknown) =>
      callback(prismaCore),
    ),
  };

  const notifications = {
    queueAdmin: jest.fn().mockResolvedValue(undefined),
    dispatchForEntity: jest.fn().mockResolvedValue([]),
  };
  const service = new OrdersService(prisma as never, notifications as never);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.documentSequence.upsert
      .mockResolvedValueOnce({ value: 3 })
      .mockResolvedValueOnce({ value: 4 });
    notifications.queueAdmin.mockResolvedValue(undefined);
    notifications.dispatchForEntity.mockResolvedValue([]);
  });

  it('creates an order from quote line items and generates invoice numbers', async () => {
    prisma.quote.findUnique.mockResolvedValue({
      id: 'quote-1',
      customerId: 'customer-1',
      status: QuoteStatus.SENT,
      lineItems: [
        {
          description: 'Real Premium Jumbo Tissue Roll',
          quantity: 2,
          unitPrice: 1200,
        },
        { description: 'Godrej aer Power Pocket', quantity: 24, unitPrice: 60 },
      ],
    });
    prisma.user.findUnique.mockResolvedValue({
      id: 'customer-1',
      fullName: 'Procurement Manager',
      email: 'buyer@example.com',
      phone: '+919999999999',
      companyName: 'Premium Stay Hotels',
      gstNumber: '24TEST1234A1Z5',
      panNumber: 'TEST1234A',
      addressLine1: 'SG Highway',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380051',
    });
    prisma.address.findFirst.mockResolvedValue({
      id: 'address-1',
      contactName: 'Procurement Manager',
      phone: '+919999999999',
      companyName: 'Premium Stay Hotels',
      gstNumber: '24TEST1234A1Z5',
      addressLine1: 'SG Highway',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380051',
    });
    prisma.quote.update.mockResolvedValue({ status: QuoteStatus.APPROVED });
    prisma.order.create.mockResolvedValue({
      id: 'order-1',
      orderNumber: 'ORD-2026-00003',
      createdAt: new Date(),
      totalAmount: new Prisma.Decimal(4531),
    });
    prisma.invoice.create.mockResolvedValue({
      id: 'invoice-1',
      invoiceNumber: '2026-27/SB0004',
    });
    prisma.auditLog.create.mockResolvedValue(undefined);

    const result: Awaited<ReturnType<OrdersService['createOrder']>> =
      await service.createOrder(
        {
          userId: 'customer-1',
          role: AppRole.PERMANENT_CUSTOMER,
        },
        {
          quoteId: 'quote-1',
          billingAddressId: 'address-1',
          shippingAddressId: 'address-1',
          companyName: 'Premium Stay Hotels',
          addressLine1: 'SG Highway',
          city: 'Ahmedabad',
          state: 'Gujarat',
          postalCode: '380051',
          lineItems: [],
        },
      );

    expect(prisma.quote.update).toHaveBeenCalledWith({
      where: { id: 'quote-1' },
      data: { status: QuoteStatus.APPROVED },
    });
    const orderCalls = prisma.order.create.mock.calls as Array<[unknown]>;
    const orderCall = orderCalls[0]?.[0] as
      | {
          data: {
            subtotal: Prisma.Decimal;
            gstAmount: Prisma.Decimal;
            totalAmount: Prisma.Decimal;
          };
        }
      | undefined;

    expect(orderCall?.data.subtotal.toString()).toBe('3840');
    expect(orderCall?.data.gstAmount.toString()).toBe('691.2');
    expect(orderCall?.data.totalAmount.toString()).toBe('4531');
    expect(result.invoice.invoiceNumber).toMatch(/^\d{4}-\d{2}\/SB0004$/);
    expect(notifications.queueAdmin).toHaveBeenCalled();
    expect(notifications.dispatchForEntity).toHaveBeenCalledWith(
      'Order',
      'order-1',
    );
  });

  it('requires owned saved addresses for authenticated checkout', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'customer-1' });

    await expect(
      service.createOrder(
        { userId: 'customer-1', role: AppRole.PERMANENT_CUSTOMER },
        { lineItems: [] },
      ),
    ).rejects.toThrow('Select saved billing and shipping addresses');
  });

  it('returns all orders for admin-facing roles', async () => {
    prisma.order.findMany.mockResolvedValue([{ id: 'order-1' }]);

    const result: Awaited<ReturnType<OrdersService['getOrdersForUser']>> =
      await service.getOrdersForUser({
        userId: 'admin-1',
        role: AppRole.ADMIN,
      });

    const findManyCalls = prisma.order.findMany.mock.calls as Array<[unknown]>;
    const findManyCall = findManyCalls[0]?.[0] as
      | { include: Record<string, unknown> }
      | undefined;

    expect(findManyCall?.include).toBeDefined();
    expect(result).toHaveLength(1);
  });

  it('does not permit guest checkout from a staff-priced quote', async () => {
    await expect(
      service.createOrder(null, {
        quoteId: 'quote-1',
        companyName: 'Guest',
        addressLine1: 'Road',
        city: 'Ahmedabad',
        state: 'Gujarat',
        postalCode: '380001',
        lineItems: [],
      }),
    ).rejects.toThrow('Login is required to order from a quote');
  });

  it('uses server-side product pricing and keeps checkout payment pending', async () => {
    prisma.documentSequence.upsert
      .mockReset()
      .mockResolvedValueOnce({ value: 1 })
      .mockResolvedValueOnce({ value: 1 });
    prisma.product.findFirst.mockResolvedValue({
      id: 'product-1',
      name: '3M Red Floor Maintenance Pad 17 inch',
      slug: '3m-floor-pad-red-17',
      sku: 'PAD-17',
      unit: 'PCS',
      gstRate: 18,
      mrp: null,
      sellingPrice: null,
      priceMin: new Prisma.Decimal(280),
      priceMax: new Prisma.Decimal(390),
      variants: null,
      inventoryItems: [
        {
          id: 'inventory-1',
          warehouseId: 'warehouse-1',
          onHand: 10,
          reserved: 0,
          reorderLevel: 2,
        },
      ],
    });
    prisma.inventoryItem.updateMany.mockResolvedValue({ count: 1 });
    prisma.product.update.mockResolvedValue({});
    prisma.inventoryHistory.create.mockResolvedValue({});
    prisma.order.create.mockResolvedValue({
      id: 'order-1',
      orderNumber: 'ORD-2026-00001',
      createdAt: new Date(),
      totalAmount: new Prisma.Decimal(661),
    });
    prisma.invoice.create.mockResolvedValue({
      id: 'invoice-1',
      invoiceNumber: '2026-27/SB0001',
    });

    await service.createOrder(null, {
      companyName: 'Guest Buyer',
      addressLine1: 'Sarkhej',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380001',
      paymentMethod: 'COD',
      paymentStatus: PaymentStatus.PAID,
      lineItems: [
        {
          productId: '3m-floor-pad-red-17',
          description: 'Tampered price item',
          quantity: 2,
          unitPrice: 1,
          gstRate: 0,
        },
      ],
    });

    const orderCalls = prisma.order.create.mock.calls as Array<
      [
        {
          data: {
            paymentStatus: string;
            subtotal: Prisma.Decimal;
            gstAmount: Prisma.Decimal;
            totalAmount: Prisma.Decimal;
            lineItems: Array<{ unitPrice: number; gstRate: number }>;
          };
        },
      ]
    >;
    const orderCall = orderCalls[0]?.[0];

    expect(orderCall.data.paymentStatus).toBe('PENDING');
    expect(orderCall.data.lineItems[0]?.unitPrice).toBe(280);
    expect(orderCall.data.lineItems[0]?.gstRate).toBe(18);
    expect(orderCall.data.subtotal.toString()).toBe('560');
    expect(orderCall.data.gstAmount.toString()).toBe('100.8');
    expect(orderCall.data.totalAmount.toString()).toBe('661');
    expect(prisma.inventoryItem.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'inventory-1',
        onHand: { gte: 2 },
      },
      data: { onHand: { decrement: 2 } },
    });
  });

  it('rejects RFQ products during normal checkout', async () => {
    prisma.documentSequence.upsert
      .mockReset()
      .mockResolvedValueOnce({ value: 1 })
      .mockResolvedValueOnce({ value: 1 });
    prisma.product.findFirst.mockResolvedValue({
      id: 'product-1',
      name: 'RFQ Product',
      slug: 'rfq-product',
      sku: 'RFQ-1',
      unit: 'PCS',
      gstRate: 18,
      mrp: null,
      sellingPrice: null,
      priceMin: new Prisma.Decimal(0),
      priceMax: new Prisma.Decimal(0),
      variants: null,
      inventoryItems: [
        {
          id: 'inventory-1',
          warehouseId: 'warehouse-1',
          onHand: 10,
          reserved: 0,
          reorderLevel: 2,
        },
      ],
    });

    await expect(
      service.createOrder(null, {
        companyName: 'Guest Buyer',
        addressLine1: 'Sarkhej',
        city: 'Ahmedabad',
        state: 'Gujarat',
        postalCode: '380001',
        lineItems: [
          {
            productId: 'rfq-product',
            description: 'RFQ Product',
            quantity: 1,
            unitPrice: 1,
          },
        ],
      }),
    ).rejects.toThrow(/RFQ based/);

    expect(prisma.order.create).not.toHaveBeenCalled();
  });
});
