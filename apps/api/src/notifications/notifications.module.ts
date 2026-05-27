import { Module } from '@nestjs/common';
import { RestockNotificationService } from './restock-notification.service';
import { NotificationService } from './notification.service';

@Module({
  providers: [NotificationService, RestockNotificationService],
  exports: [NotificationService, RestockNotificationService],
})
export class NotificationsModule {}
