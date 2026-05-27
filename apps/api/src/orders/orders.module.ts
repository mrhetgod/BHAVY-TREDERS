import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';
import { PublicFormProtectionModule } from '../common/security/public-form-protection.module';

@Module({
  imports: [NotificationsModule, PublicFormProtectionModule],
  controllers: [OrdersController],
  providers: [OrdersService, MutationOriginGuard],
  exports: [OrdersService],
})
export class OrdersModule {}
