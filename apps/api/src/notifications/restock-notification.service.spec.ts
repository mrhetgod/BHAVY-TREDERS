import { ConfigService } from '@nestjs/config';
import { NotificationStatus } from '@prisma/client';
import { RestockNotificationService } from './restock-notification.service';

describe('RestockNotificationService', () => {
  const prisma = {
    notifyRequest: {
      findMany: jest.fn(),
      update: jest.fn(),
    },
    notificationLog: {
      create: jest.fn(),
    },
  };
  const notifications = {
    dispatch: jest.fn(),
  };
  const config = new ConfigService({
    NEXT_PUBLIC_APP_URL: 'https://shop.example.com',
  });
  const service = new RestockNotificationService(
    prisma as never,
    config,
    notifications as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('queues no delivery when there are no pending restock subscribers', async () => {
    prisma.notifyRequest.findMany.mockResolvedValue([]);

    await expect(
      service.notifyRestockedProduct({
        id: 'product-1',
        name: 'Brush',
        slug: 'brush',
      }),
    ).resolves.toEqual({ sent: 0, queued: 0 });
    expect(prisma.notificationLog.create).not.toHaveBeenCalled();
  });

  it('uses the shared outbox delivery and marks only successful deliveries notified', async () => {
    prisma.notifyRequest.findMany.mockResolvedValue([
      {
        id: 'request-1',
        name: 'Buyer',
        email: 'buyer@example.com',
        userId: 'user-1',
      },
    ]);
    prisma.notificationLog.create.mockResolvedValue({ id: 'notification-1' });
    notifications.dispatch.mockResolvedValue({
      status: NotificationStatus.SENT,
    });
    prisma.notifyRequest.update.mockResolvedValue(undefined);

    await expect(
      service.notifyRestockedProduct({
        id: 'product-1',
        name: 'Brush',
        slug: 'brush',
      }),
    ).resolves.toEqual({ sent: 1, queued: 1 });
    expect(prisma.notificationLog.create).toHaveBeenCalled();
    expect(notifications.dispatch).toHaveBeenCalledWith('notification-1');
    expect(prisma.notifyRequest.update).toHaveBeenCalledWith({
      where: { id: 'request-1' },
      data: { isNotified: true },
    });
  });
});
