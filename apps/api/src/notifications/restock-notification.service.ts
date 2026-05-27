import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  NotificationChannel,
  NotificationEventType,
  NotificationStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from './notification.service';

type RestockedProduct = {
  id: string;
  name: string;
  slug: string;
};

@Injectable()
export class RestockNotificationService {
  private readonly logger = new Logger(RestockNotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly notifications: NotificationService,
  ) {}

  async notifyRestockedProduct(product: RestockedProduct) {
    const requests = await this.prisma.notifyRequest.findMany({
      where: {
        productId: product.id,
        isNotified: false,
        email: { not: null },
      },
    });
    let sent = 0;

    for (const request of requests) {
      if (!request.email) {
        continue;
      }

      const productUrl = `${this.config.get<string>('NEXT_PUBLIC_APP_URL') ?? 'http://localhost:3000'}/products/${product.slug}`;
      const log = await this.prisma.notificationLog.create({
        data: {
          eventType: NotificationEventType.RESTOCK,
          entityType: 'NotifyRequest',
          entityId: request.id,
          userId: request.userId,
          channel: NotificationChannel.EMAIL,
          recipient: request.email,
          payload: {
            name: request.name,
            email: request.email,
            product: product.name,
            productUrl,
          },
        },
      });

      try {
        const delivery = await this.notifications.dispatch(log.id);
        if (delivery?.status === NotificationStatus.SENT) {
          await this.prisma.notifyRequest.update({
            where: { id: request.id },
            data: { isNotified: true },
          });
          sent += 1;
        }
      } catch {
        this.logger.warn(
          `Could not send restock email for notify request ${request.id}.`,
        );
      }
    }

    return { sent, queued: requests.length };
  }
}
