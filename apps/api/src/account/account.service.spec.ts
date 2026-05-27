import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AccountService } from './account.service';
import { AccountBulkOrderDto } from './dto/account-bulk-order.dto';

describe('AccountService bulk orders', () => {
  const user = {
    id: 'user-1',
    email: 'buyer@example.com',
    fullName: 'Procurement Buyer',
    phone: '9999999999',
    companyName: 'Example Facilities',
  };
  const prisma = {
    user: {
      findUnique: jest.fn(),
    },
    product: {
      findFirst: jest.fn(),
    },
    bulkOrder: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    order: {
      count: jest.fn().mockResolvedValue(0),
      findFirst: jest.fn().mockResolvedValue(null),
    },
  };
  const transaction = jest.fn((callback: (tx: typeof prisma) => unknown) =>
    callback(prisma),
  );
  Object.assign(prisma, { $transaction: transaction });
  const notifications = {
    queueAdmin: jest.fn().mockResolvedValue(undefined),
    dispatchForEntity: jest.fn().mockResolvedValue([]),
  };
  const service = new AccountService(prisma as never, notifications as never);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue(user);
    prisma.order.count.mockResolvedValue(0);
    prisma.order.findFirst.mockResolvedValue(null);
  });

  it('creates a stock-independent bulk request linked to the account user', async () => {
    type CreatedBulkOrder = {
      productId: string;
      userId: string;
      requestedQuantity: number;
      currentStock: number;
    };
    let created: CreatedBulkOrder | undefined;

    prisma.product.findFirst.mockResolvedValue({
      id: 'product-1',
      isBulkEligible: true,
      inventoryItems: [{ onHand: 0, reserved: 0 }],
    });
    prisma.bulkOrder.create.mockImplementation((payload: unknown) => {
      created = (payload as { data: CreatedBulkOrder }).data;
      return Promise.resolve({ id: 'bulk-1', createdAt: new Date() });
    });

    await service.addBulkOrder(user.id, {
      productId: 'product-1',
      requestedQuantity: 1500,
      phone: user.phone,
      deliveryLocation: 'Ahmedabad',
    });

    expect(created?.productId).toBe('product-1');
    expect(created?.userId).toBe(user.id);
    expect(created?.requestedQuantity).toBe(1500);
    expect(created?.currentStock).toBe(0);
  });

  it('rejects account bulk requests for products not marked bulk eligible', async () => {
    prisma.product.findFirst.mockResolvedValue({
      id: 'product-1',
      isBulkEligible: false,
      inventoryItems: [{ onHand: 100, reserved: 0 }],
    });

    await expect(
      service.addBulkOrder(user.id, {
        productId: 'product-1',
        requestedQuantity: 20,
        phone: user.phone,
        deliveryLocation: 'Ahmedabad',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.bulkOrder.create).not.toHaveBeenCalled();
  });

  it('rejects blank required account bulk-order fields', async () => {
    const errors = await validate(
      plainToInstance(AccountBulkOrderDto, {
        productId: '',
        requestedQuantity: 10,
        phone: '',
        deliveryLocation: '',
      }),
    );

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['productId', 'phone', 'deliveryLocation']),
    );
  });
});
